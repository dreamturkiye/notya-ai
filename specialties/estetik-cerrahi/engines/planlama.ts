/**
 * ESTETIK-CERRAHI-PLANLAMA-01 — Cerrahi planlama / çizim katmanı modeli. SAF fonksiyon.
 *
 * Estetik cerrah ameliyat öncesi fotoğraf üzerine çizer: kesi hatları, bölge işaretleri,
 * serbest çizim, ölçüm ve metin notları. Bu dosya o çizim katmanının VERİ MODELİDİR —
 * DOM / canvas burada yok (UI: ui/CerrahiPlanlamaTuvali.tsx). Tanı, doz, greft, dB, PASI
 * gibi başka branş çıktıları bu katmanda YAZILMAZ; katmanDogrula bunu zorlar.
 *
 * Çizim KARAR DESTEĞİDİR. Kesi, implant ve teknik kararı hekimindir (HEKIM_KILIT).
 * KVKK: fotoğraf ayrı yazılı rıza ister; planlama katmanı hekimin kendi hasta dosyasında kalır.
 */

export type CizimTuru = 'serbest' | 'cizgi' | 'ok' | 'dikdortgen' | 'elips' | 'olcum' | 'metin'

export const CIZIM_TURLERI: ReadonlyArray<{ tur: CizimTuru; ad: string }> = [
  { tur: 'serbest', ad: 'Serbest çizim' },
  { tur: 'cizgi', ad: 'Kesi / çizgi' },
  { tur: 'ok', ad: 'Ok / yön' },
  { tur: 'dikdortgen', ad: 'Bölge (dikdörtgen)' },
  { tur: 'elips', ad: 'Bölge (elips)' },
  { tur: 'olcum', ad: 'Ölçüm' },
  { tur: 'metin', ad: 'Metin notu' },
]

/** Fotoğrafa göreli nokta (0–1 aralığı; fotoğraf boyutundan bağımsız saklanır). */
export type Nokta = { x: number; y: number }

export type CizimSekli = {
  id: string
  tur: CizimTuru
  noktalar: Nokta[]
  renk: string
  kalinlik: number
  /** 'metin' için yazı, 'olcum' için serbest etiket (ör. "7 mm skar"). */
  metin?: string
}

export type PlanlamaKatmani = {
  surum: 1
  /** Fotoğrafın en/boy oranı (noktalar göreli olduğundan çizimi doğru oranda geri çizmek için). */
  enBoyOrani?: number
  /** mm/piksel ölçek kalibrasyonu (opsiyonel); yoksa ölçüm göreli yüzde verir. */
  olcek?: { mmBasinaBirim: number } | null
  sekiller: CizimSekli[]
  /** İşlem / taraf etiketi — serbest; tanı değil. */
  islem?: string
  not?: string
  ornekMi?: boolean
}

export const BOS_KATMAN: PlanlamaKatmani = { surum: 1, olcek: null, sekiller: [] }

/** Katmanda asla yer almayacak başka-branş / otomatik-çıktı kelimeleri (sızma + uydurma kilidi). */
const YASAK = /\b(PASI|SCORAD|greft|dB|HbA1c|kcal|mg\/kg|ICD-?10|tanı:|doz:|ünite)\b/i

export function sekilEkle(katman: PlanlamaKatmani, sekil: CizimSekli): PlanlamaKatmani {
  return { ...katman, sekiller: [...katman.sekiller, sekil] }
}

export function sonSekliGeriAl(katman: PlanlamaKatmani): PlanlamaKatmani {
  if (!katman.sekiller.length) return katman
  return { ...katman, sekiller: katman.sekiller.slice(0, -1) }
}

export function katmanTemizle(katman: PlanlamaKatmani): PlanlamaKatmani {
  return { ...katman, sekiller: [] }
}

/**
 * İki göreli nokta arası uzaklık. olcek verilirse mm; verilmezse fotoğraf genişliğinin
 * yüzdesi (göreli). enBoyOrani ölçeği dikey eksende doğru tutmak için kullanılır.
 */
export function olcumHesapla(
  a: Nokta,
  b: Nokta,
  olcek?: { mmBasinaBirim: number } | null,
  enBoyOrani = 1,
): { deger: number; birim: 'mm' | '%' } {
  const dx = (b.x - a.x)
  const dy = (b.y - a.y) * (enBoyOrani > 0 ? 1 / enBoyOrani : 1)
  const goreli = Math.sqrt(dx * dx + dy * dy)
  if (olcek && olcek.mmBasinaBirim > 0) {
    return { deger: Math.round(goreli / olcek.mmBasinaBirim * 10) / 10, birim: 'mm' }
  }
  return { deger: Math.round(goreli * 1000) / 10, birim: '%' }
}

/**
 * Ölçek kalibrasyonu: ekranda bilinen gerçek uzunluğu (mm) işaretleyip iki nokta vererek
 * göreli→mm dönüşümünü üretir. Gerçek uzunluk hekim tarafından girilir (karar desteği).
 */
export function olcekKalibreEt(a: Nokta, b: Nokta, gercekMm: number, enBoyOrani = 1): { mmBasinaBirim: number } | { hata: string } {
  if (!(gercekMm > 0)) return { hata: 'Referans uzunluğu (mm) pozitif olmalı.' }
  const { deger, birim } = olcumHesapla(a, b, null, enBoyOrani)
  const goreli = birim === '%' ? deger / 100 : deger
  if (!(goreli > 0)) return { hata: 'Referans için iki ayrı nokta işaretleyin.' }
  return { mmBasinaBirim: goreli / gercekMm }
}

export function katmanOzet(katman: PlanlamaKatmani): string {
  if (!katman.sekiller.length) return 'Çizim yok — ameliyat öncesi fotoğraf üzerinde plan çizilmedi.'
  const say: Partial<Record<CizimTuru, number>> = {}
  for (const s of katman.sekiller) say[s.tur] = (say[s.tur] || 0) + 1
  const parcalar = CIZIM_TURLERI
    .filter((t) => say[t.tur])
    .map((t) => `${say[t.tur]} ${t.ad.toLocaleLowerCase('tr-TR')}`)
  const olcekli = katman.olcek ? ' · mm kalibreli' : ''
  return `${katman.sekiller.length} işaret (${parcalar.join(', ')})${olcekli}. Kesi ve teknik hekim kararıdır.`
}

export type KatmanDogrulama = { gecerli: boolean; hata?: string }

/** Katmanı kaydetmeden önce doğrula: yapı + yasak kelime (tanı/doz/başka branş çıktısı). */
export function katmanDogrula(katman: PlanlamaKatmani): KatmanDogrulama {
  if (!katman || katman.surum !== 1 || !Array.isArray(katman.sekiller)) {
    return { gecerli: false, hata: 'Geçersiz planlama katmanı.' }
  }
  for (const s of katman.sekiller) {
    if (!Array.isArray(s.noktalar) || s.noktalar.length === 0) {
      return { gecerli: false, hata: 'Her şeklin en az bir noktası olmalı.' }
    }
    for (const n of s.noktalar) {
      if (!(n.x >= 0 && n.x <= 1 && n.y >= 0 && n.y <= 1)) {
        return { gecerli: false, hata: 'Nokta koordinatları 0–1 aralığında olmalı.' }
      }
    }
    if (s.metin && YASAK.test(s.metin)) {
      return { gecerli: false, hata: 'Çizim notuna tanı / doz / skor yazılamaz — teknik hekim kilidindedir.' }
    }
  }
  if ((katman.islem && YASAK.test(katman.islem)) || (katman.not && YASAK.test(katman.not))) {
    return { gecerli: false, hata: 'Plan notuna tanı / doz / skor yazılamaz.' }
  }
  return { gecerli: true }
}

/** localStorage / JSON serileştirme (hasta kimliği değil; yalnız katman verisi). */
export function katmanaYaz(katman: PlanlamaKatmani): string {
  return JSON.stringify(katman)
}

export function katmandanOku(ham: string | null | undefined): PlanlamaKatmani | null {
  if (!ham) return null
  try {
    const j = JSON.parse(ham) as PlanlamaKatmani
    return katmanDogrula(j).gecerli ? j : null
  } catch {
    return null
  }
}
