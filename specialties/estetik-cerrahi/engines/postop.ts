/**
 * ESTETIK-CERRAHI-POSTOP-01 — İşleme özel ameliyat sonrası izlem takvimi. SAF fonksiyon.
 *
 * Pediatri'deki aşı/izlem takvimi derinliğinin cerrahi muadili: her işlemin kendi kontrol
 * ritmi (rinoplasti ≠ abdominoplasti ≠ liposuction). Gün sayıları ürün KARAR DESTEĞİDİR —
 * resmî takvim değildir; hekim doğrular. Tanı/doz/teknik yazılmaz. estetik-cerrahi +
 * plastik-cerrahi ortak (iki cerrahi branş). TPRECD / ASPS pratiği; en güncel baskı.
 */
import type { OnamIslem } from './onam'

export type IzlemKalemi = { gun: number; ad: string }

/** İşleme özel kontrol kilometre taşları (gün). Son şekil/ödem notları gerçekçi tutulur. */
export const POSTOP_TAKVIM: Record<OnamIslem, IzlemKalemi[]> = {
  rinoplasti: [
    { gun: 1, ad: 'Erken kontrol — tampon/splint, kanama izlemi' },
    { gun: 7, ad: 'Splint / dikiş alınması (hekim)' },
    { gun: 14, ad: 'Erken ödem kontrolü' },
    { gun: 42, ad: '6. hafta izlem — spor/gözlük serbestliği hekimde' },
    { gun: 180, ad: '6. ay — şekil oturması değerlendirmesi' },
    { gun: 365, ad: '1. yıl — son sonuç fotoğrafı' },
  ],
  'meme-buyutme': [
    { gun: 1, ad: 'Erken kontrol — dren/pansuman' },
    { gun: 7, ad: 'Dikiş / yara kontrolü' },
    { gun: 30, ad: 'Sutyen ve aktivite planı kontrolü (hekim)' },
    { gun: 90, ad: '3. ay — implant oturması / kapsül izlemi' },
    { gun: 180, ad: '6. ay — sonuç fotoğrafı' },
  ],
  'meme-kucultme': [
    { gun: 1, ad: 'Erken kontrol — dren/dolaşım izlemi' },
    { gun: 7, ad: 'Yara / meme başı dolaşımı kontrolü' },
    { gun: 21, ad: 'Skar bakımı başlangıcı' },
    { gun: 90, ad: '3. ay — skar ve simetri izlemi' },
    { gun: 180, ad: '6. ay — sonuç fotoğrafı' },
  ],
  'meme-diklestirme': [
    { gun: 1, ad: 'Erken kontrol — pansuman' },
    { gun: 7, ad: 'Dikiş / yara kontrolü' },
    { gun: 30, ad: 'Aktivite ve skar bakımı kontrolü' },
    { gun: 180, ad: '6. ay — sarkma/simetri izlemi, sonuç fotoğrafı' },
  ],
  liposuction: [
    { gun: 1, ad: 'Erken kontrol — korse, sızıntı izlemi' },
    { gun: 7, ad: 'Dikiş / giriş yeri kontrolü' },
    { gun: 21, ad: 'Korse ve lenf drenajı planı (hekim)' },
    { gun: 90, ad: '3. ay — kontur/ödem izlemi' },
    { gun: 180, ad: '6. ay — sonuç fotoğrafı' },
  ],
  abdominoplasti: [
    { gun: 1, ad: 'Erken kontrol — dren, DVT profilaksi planı (hekim)' },
    { gun: 7, ad: 'Dren çıkışı / yara kontrolü' },
    { gun: 21, ad: 'Göbek ve skar kontrolü' },
    { gun: 42, ad: '6. hafta — aktivite serbestliği (hekim)' },
    { gun: 180, ad: '6. ay — skar ve kontur, sonuç fotoğrafı' },
  ],
  blefaroplasti: [
    { gun: 1, ad: 'Erken kontrol — soğuk uygulama, görme izlemi' },
    { gun: 7, ad: 'Dikiş alınması (hekim)' },
    { gun: 21, ad: 'Erken ödem/skar kontrolü' },
    { gun: 90, ad: '3. ay — kapak pozisyonu / sonuç' },
  ],
  'yuz-germe': [
    { gun: 1, ad: 'Erken kontrol — dren, cilt dolaşımı izlemi' },
    { gun: 7, ad: 'Dikiş alınması / yara kontrolü' },
    { gun: 21, ad: 'Erken ödem ve his kontrolü' },
    { gun: 90, ad: '3. ay — sinir fonksiyonu / sonuç izlemi' },
    { gun: 180, ad: '6. ay — sonuç fotoğrafı' },
  ],
  otoplasti: [
    { gun: 1, ad: 'Erken kontrol — bandaj' },
    { gun: 7, ad: 'Bandaj / dikiş kontrolü (hekim)' },
    { gun: 42, ad: '6. hafta — şekil ve bant planı' },
    { gun: 180, ad: '6. ay — sonuç ve revizyon değerlendirmesi' },
  ],
  jinekomasti: [
    { gun: 1, ad: 'Erken kontrol — korse/pansuman' },
    { gun: 7, ad: 'Dikiş / yara kontrolü' },
    { gun: 30, ad: 'Korse ve aktivite kontrolü' },
    { gun: 90, ad: '3. ay — kontur izlemi, sonuç fotoğrafı' },
  ],
}

function isoEkle(iso: string, gun: number): string {
  const d = new Date(iso + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + gun)
  return d.toISOString().slice(0, 10)
}

export type IzlemSatiri = IzlemKalemi & {
  iso?: string
  durum: 'gecikti' | 'bugun' | 'yaklasiyor' | 'planli' | 'tarihsiz'
}

/**
 * İşlemin postop takvimi. ameliyatIso verilirse her kaleme tarih + durum atanır
 * (bugün'e göre), yoksa yalnız gün ofsetleri (tarihsiz) döner.
 */
export function postopTakvim(islem: OnamIslem, ameliyatIso?: string, bugun?: string): IzlemSatiri[] {
  const kalemler = POSTOP_TAKVIM[islem] || []
  const iso = /^\d{4}-\d{2}-\d{2}$/
  if (!ameliyatIso || !iso.test(ameliyatIso)) {
    return kalemler.map((k) => ({ ...k, durum: 'tarihsiz' as const }))
  }
  const bug = bugun && iso.test(bugun) ? bugun : new Date().toISOString().slice(0, 10)
  return kalemler.map((k) => {
    const hedef = isoEkle(ameliyatIso, k.gun)
    const fark = Math.round((Date.parse(hedef + 'T12:00:00Z') - Date.parse(bug + 'T12:00:00Z')) / 86400000)
    const durum: IzlemSatiri['durum'] = fark < 0 ? 'gecikti' : fark === 0 ? 'bugun' : fark <= 7 ? 'yaklasiyor' : 'planli'
    return { ...k, iso: hedef, durum }
  })
}

export function postopOzet(islem: OnamIslem): string {
  const n = (POSTOP_TAKVIM[islem] || []).length
  return n ? `${n} kontrol kilometre taşı (karar desteği; hekim doğrular).` : 'İşlem seçin.'
}
