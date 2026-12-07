/**
 * ESTETIK-CERRAHI-GALERI-01 — Önce/sonra fotoğraf kütüphanesi modeli. SAF fonksiyon.
 *
 * Estetik cerrah standart açılardan (ön, yan, oblik…) önce/sonra fotoğraf çiftleri tutar.
 * Bu dosya o kütüphanenin VERİ MODELİDİR — depolama / DOM burada yok (UI:
 * ui/OnceSonraGaleri.tsx). Fotoğraflar hekimin kendi hasta dosyasında kalır; her yükleme
 * ayrı KVKK rızası ister (kvkkGecerli). Performans bütçesi: fotoğraflar ağırdır —
 * FOTO_BOYUT_TAVANI_BYTE ve ONIZLEME_KENAR ile sınırlanır, lazy yüklenir.
 *
 * Başka branş alanı (greft, dB, PASI, Baş Çevresi) bu kütüphaneye yazılmaz.
 */

export type Aci =
  | 'on'
  | 'sol-yan'
  | 'sag-yan'
  | 'sol-oblik'
  | 'sag-oblik'
  | 'arka'
  | 'ust'
  | 'alt'
  | 'yakin'

export const ACILAR: ReadonlyArray<{ aci: Aci; ad: string }> = [
  { aci: 'on', ad: 'Ön' },
  { aci: 'sol-yan', ad: 'Sol yan' },
  { aci: 'sag-yan', ad: 'Sağ yan' },
  { aci: 'sol-oblik', ad: 'Sol oblik' },
  { aci: 'sag-oblik', ad: 'Sağ oblik' },
  { aci: 'arka', ad: 'Arka' },
  { aci: 'ust', ad: 'Üst' },
  { aci: 'alt', ad: 'Alt' },
  { aci: 'yakin', ad: 'Yakın plan' },
]

export type FazTuru = 'once' | 'sonra'

export const FAZLAR: ReadonlyArray<{ faz: FazTuru; ad: string }> = [
  { faz: 'once', ad: 'Önce (ameliyat öncesi)' },
  { faz: 'sonra', ad: 'Sonra (ameliyat sonrası)' },
]

/** Estetik cerrahi işlem başlıkları — serbest etiket; tanı değil. */
export const GALERI_ISLEMLERI = [
  'Rinoplasti',
  'Meme estetiği',
  'Liposuction',
  'Abdominoplasti',
  'Blefaroplasti',
  'Yüz germe',
  'Otoplasti',
  'Diğer',
] as const

export type GaleriFoto = {
  id: string
  islem: string
  faz: FazTuru
  aci: Aci
  /** Çekim günü ISO (YYYY-MM-DD) — hekim girer. */
  cekim?: string
  /** data: URL ya da imzalı URL (model bununla ilgilenmez, UI çözer). */
  kaynak: string
  /** Yaklaşık byte (performans bütçesi kontrolü için). */
  boyut?: number
  ornekMi?: boolean
}

export type OnceSonraCifti = {
  islem: string
  aci: Aci
  once: GaleriFoto | null
  sonra: GaleriFoto | null
}

/** Performans bütçesi — fotoğraflar ağır; PERF-SAGLAMLIK ceilings. */
export const FOTO_BOYUT_TAVANI_BYTE = 6 * 1024 * 1024 // tek fotoğraf ≤ 6 MB
export const ONIZLEME_KENAR = 480 // ızgara önizlemesi uzun kenar ≤ 480 px
export const KARSILASTIRMA_KENAR = 1280 // karşılaştırma görünümü uzun kenar ≤ 1280 px
export const LAZY_ESIK = 6 // 6'dan fazla fotoğraf → lazy / sanallaştır

const YASAK = /\b(PASI|SCORAD|greft|dB|HbA1c|Baş Çevresi|Neyzi)\b/i

export function aciAdi(aci: Aci): string {
  return ACILAR.find((a) => a.aci === aci)?.ad || aci
}

export function fotoGecerli(f: Partial<GaleriFoto>): { gecerli: boolean; hata?: string } {
  if (!f.kaynak) return { gecerli: false, hata: 'Fotoğraf kaynağı yok.' }
  if (!f.faz || !FAZLAR.some((x) => x.faz === f.faz)) return { gecerli: false, hata: 'Faz seçin (önce / sonra).' }
  if (!f.aci || !ACILAR.some((x) => x.aci === f.aci)) return { gecerli: false, hata: 'Açı seçin (ön, yan, oblik…).' }
  if (typeof f.boyut === 'number' && f.boyut > FOTO_BOYUT_TAVANI_BYTE) {
    return { gecerli: false, hata: 'Fotoğraf 6 MB sınırını aşıyor — küçültülmeli.' }
  }
  if (f.islem && YASAK.test(f.islem)) return { gecerli: false, hata: 'İşlem etiketine başka branş alanı yazılamaz.' }
  return { gecerli: true }
}

/** Fotoğrafları işlem + açıya göre önce/sonra çiftlerine eşler (karşılaştırma görünümü). */
export function ciftleriEsle(fotolar: GaleriFoto[]): OnceSonraCifti[] {
  const anahtar = (islem: string, aci: Aci) => `${islem}::${aci}`
  const harita = new Map<string, OnceSonraCifti>()
  for (const f of fotolar) {
    const k = anahtar(f.islem, f.aci)
    if (!harita.has(k)) harita.set(k, { islem: f.islem, aci: f.aci, once: null, sonra: null })
    const cift = harita.get(k)!
    // En yeni "sonra", en eski "önce" tercih edilir (aynı fazda birden çok varsa).
    if (f.faz === 'once') {
      if (!cift.once || (f.cekim || '') < (cift.once.cekim || '')) cift.once = f
    } else {
      if (!cift.sonra || (f.cekim || '') > (cift.sonra.cekim || '')) cift.sonra = f
    }
  }
  return [...harita.values()].sort((a, b) => a.islem.localeCompare(b.islem, 'tr') || a.aci.localeCompare(b.aci, 'tr'))
}

/** Hem önce hem sonra fotoğrafı olan çiftler — karşılaştırmaya hazır. */
export function tamCiftler(fotolar: GaleriFoto[]): OnceSonraCifti[] {
  return ciftleriEsle(fotolar).filter((c) => c.once && c.sonra)
}

export function galeriOzet(fotolar: GaleriFoto[]): string {
  if (!fotolar.length) return 'Henüz fotoğraf yok.'
  const tam = tamCiftler(fotolar).length
  const once = fotolar.filter((f) => f.faz === 'once').length
  const sonra = fotolar.filter((f) => f.faz === 'sonra').length
  return `${fotolar.length} fotoğraf (${once} önce / ${sonra} sonra), ${tam} karşılaştırmaya hazır çift.`
}

export function lazyGerekli(fotolar: Pick<GaleriFoto, 'id'>[]): boolean {
  return fotolar.length > LAZY_ESIK
}

/** KVKK: fotoğraf yüklemeden önce ayrı yazılı rıza işaretli olmalı. */
export function kvkkGecerli(rizaIsaretli: boolean): { gecerli: boolean; hata?: string } {
  return rizaIsaretli ? { gecerli: true } : { gecerli: false, hata: 'Fotoğraf için ayrı KVKK rızası zorunlu (yazılı, iki nüsha).' }
}
