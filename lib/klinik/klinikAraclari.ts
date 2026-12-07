/**
 * Klinik Araçlar — Doktor Araçlar'dan ayrı katalog.
 * Klinik kendi kategorisidir; /doktor-tools gridine girmez.
 */
import type { KlinikYeniSlug } from '@/lib/specialties/klinikDikey'
import { klinikSlugCoz, muttefikAracGizliMi, muttefikMeslekMi } from '@/lib/specialties/klinikDikey'
import { OZEL_ARACLAR } from '@/lib/klinik/ozelAracCalistir'
import { DOZ_KLINIK_DALLARI } from '@/lib/doktor/dozHesap'

export type KlinikArac = {
  circleColor: string
  icon: string
  title: string
  desc: string
  route: string
  dallar: KlinikYeniSlug[]
}

const ON_DAL: KlinikYeniSlug[] = ['sac-ekimi', 'estetik-cerrahi', 'medikal-estetik', 'klinik-dermatoloji', 'longevity', 'fizyoterapi', 'klinik-psikolog', 'diyetisyen', 'ergoterapi', 'odyoloji']

export const KLINIK_ARACLARI: readonly KlinikArac[] = [
  { circleColor: '#0F172A', icon: 'HP', title: 'Hasta Portalı', desc: 'Sağlığım linki + PIN — 10 dal, aynı kabuk', route: '/ozel-branslar/hasta-portali', dallar: ON_DAL },
  // BRANS-PAKETI (Kaan, 2026-11-27) — core for the 10 Özel Branşlar: each professional accepts / edits his own branş's
  // portal modules and runs them per patient. Content is gated to the doctor's own dal on the server (modulBransaAitMi).
  { circleColor: '#2F4334', icon: 'PA', title: 'Hasta alanı paketi', desc: 'Hastanızın Sağlığım sayfasında dalınıza özel bölümler — şablonu kabul edin, hastaya açın', route: '/ozel-branslar/hasta-alani-paketi', dallar: ON_DAL },
  { circleColor: '#0F172A', icon: 'KK', title: 'Kayıt · rıza · KVKK', desc: 'SB / Hasta Hakları / KVKK kayıt checklist — 10 dal', route: '/ozel-branslar/kayit-kvkk', dallar: ON_DAL },
  { circleColor: '#0F9B8E', icon: 'EN', title: 'e-Nabız', desc: 'e-Nabız’a siz girersiniz; Notya alanları kopyalamaya hazırlar', route: '/ozel-branslar/enabiz', dallar: ON_DAL },
  // TR-PARITE-01 (2026-11-09) — dalın kendi istem listesi (müttefik meslekte yalnız hekime yönlendirme — md.16) ve
  // reçete yazan hekim dallarının doz hesaplayıcısı (Doktor Araçları'ndakiyle aynı ekran; hekim her sayıyı girer).
  { circleColor: '#EA580C', icon: 'IL', title: 'İstem · yönlendirme listesi', desc: 'Dalınızın sık istem ve yönlendirmeleri — müttefik meslekte yalnız hekime yönlendirme', route: '/ozel-branslar/istem-listesi', dallar: ON_DAL },
  { circleColor: '#F97316', icon: 'DZ', title: 'Doz hesaplayıcı', desc: 'Kilo · vücut yüzey alanı · sabit doz — miktar ve tavan sizde', route: '/ozel-branslar/doz-hesap', dallar: [...DOZ_KLINIK_DALLARI] },
  { circleColor: '#2563EB', icon: 'GR', title: 'Donör greft bandı', desc: 'cm² × yoğunluk → greft bandı (karar desteği) — nihai greft uzmanında', route: '/ozel-branslar/sac-greft', dallar: ['sac-ekimi'] },
  { circleColor: '#1D4ED8', icon: 'YT', title: 'Yıkama takvimi', desc: 'Ameliyat günü → 1/3/10/14. gün bakım vadeleri', route: '/ozel-branslar/sac-takvim', dallar: ['sac-ekimi'] },
  { circleColor: '#1E40AF', icon: 'SK', title: 'Saç ekimi kohort', desc: 'Geciken yıkama · 10/14. gün kontrol · tek dokunuşla hatırlatma', route: '/ozel-branslar/sac-kohort', dallar: ['sac-ekimi'] },
  // KD-OPERATOR-01: the core surgical-safety tool for the two surgical Özel Branşlar (same screen as /doktor-tools/cerrahi-guvenlik).
  { circleColor: '#B91C1C', icon: 'CG', title: 'Cerrahi güvenlik & risk', desc: 'WHO kontrol listesi · Caprini VTE · ASA', route: '/ozel-branslar/cerrahi-guvenlik', dallar: ['sac-ekimi', 'estetik-cerrahi'] },
  { circleColor: '#E91E8C', icon: 'ON', title: 'Elektif onam / soğuma', desc: 'Ameliyat öncesi soğuma kaydı — kesi/implant yok', route: '/ozel-branslar/cerrahi-onam', dallar: ['estetik-cerrahi'] },
  { circleColor: '#DB2777', icon: 'PO', title: 'Ameliyat sonrası takvim', desc: '1 / 7 / 14 / 42. gün pansuman ve izlem', route: '/ozel-branslar/cerrahi-takvim', dallar: ['estetik-cerrahi'] },
  { circleColor: '#BE185D', icon: 'CK', title: 'Estetik cerrahi kohort', desc: 'Soğuma · geç izlem · emboli 112', route: '/ozel-branslar/cerrahi-kohort', dallar: ['estetik-cerrahi'] },
  // ESTETIK-CERRAHI-EXCEPTIONAL-02 — branş-gated: cerrahi planlama çizimi, önce/sonra galeri, işleme özel onam.
  // Yalnız estetik-cerrahi görür (foto/çizim/estetik alanı başka branşa sızmaz — brans-alan-sizmasi).
  { circleColor: '#9F1239', icon: 'CP', title: 'Cerrahi planlama · çizim', desc: 'Ameliyat öncesi fotoğraf üzerine kesi, bölge, ölçüm, not', route: '/ozel-branslar/cerrahi-planlama', dallar: ['estetik-cerrahi'] },
  { circleColor: '#DB2777', icon: 'OS', title: 'Önce · sonra galeri', desc: 'Açıya göre önce/sonra çiftleri · yan yana ve sürgülü karşılaştırma', route: '/ozel-branslar/once-sonra', dallar: ['estetik-cerrahi'] },
  { circleColor: '#BE185D', icon: 'EO', title: 'Estetik onam · plan', desc: 'İşleme özel onam listesi + ameliyat planı notu (TPRECD / SB)', route: '/ozel-branslar/estetik-onam', dallar: ['estetik-cerrahi'] },
  { circleColor: '#9333EA', icon: 'SG', title: 'Onam / soğuma', desc: 'Ayakta Teşhis soğuma kaydı · vasküler acil 112', route: '/ozel-branslar/estetik-soguma', dallar: ['medikal-estetik'] },
  { circleColor: '#7E22CE', icon: 'BK', title: 'İşlem bakım takvimi', desc: '1 / 14 / 28. gün kontrol vadeleri', route: '/ozel-branslar/estetik-takvim', dallar: ['medikal-estetik'] },
  { circleColor: '#6B21A8', icon: 'EK', title: 'Estetik kohort', desc: 'Soğuma · 14/28. gün kontrol · vasküler bayrak', route: '/ozel-branslar/estetik-kohort', dallar: ['medikal-estetik'] },
  { circleColor: '#F59E0B', icon: 'LZ', title: 'Lazer seans vadesi', desc: '14–90 gün aralık — fluence ve tanı yok', route: '/ozel-branslar/derm-lazer', dallar: ['klinik-dermatoloji'] },
  { circleColor: '#D97706', icon: 'AK', title: 'Akne bakım takvimi', desc: '2 / 6 / 12. hafta — skor yok', route: '/ozel-branslar/derm-takvim', dallar: ['klinik-dermatoloji'] },
  { circleColor: '#B45309', icon: 'DK', title: 'Klinik dermatoloji kohort', desc: 'Geciken seans · lazer 112', route: '/ozel-branslar/derm-kohort', dallar: ['klinik-dermatoloji'] },
  { circleColor: '#059669', icon: 'IV', title: 'Sonraki seans vadesi', desc: 'IV / izlem aralığı — karışım ve doz yazılmaz', route: '/ozel-branslar/long-vade', dallar: ['longevity'] },
  { circleColor: '#10B981', icon: 'GV', title: 'IV güvenlik kaydı', desc: 'Lot / alerji / 112 yolu — karışım yok', route: '/ozel-branslar/long-guvenlik', dallar: ['longevity'] },
  { circleColor: '#047857', icon: 'LK', title: 'Longevity kohort', desc: 'Geciken seans · IV izlem · 112 bayrağı', route: '/ozel-branslar/long-kohort', dallar: ['longevity'] },
  { circleColor: '#0EA5E9', icon: 'IC', title: 'ICF seans özeti', desc: 'Hekim tanı referansı zorunlu · ICF — tanı yok', route: '/ozel-branslar/fizyo-icf', dallar: ['fizyoterapi'] },
  { circleColor: '#0284C7', icon: 'SS', title: 'Seans vadesi', desc: 'Sonraki seans hatırlatma — SGK hak iddiası yok', route: '/ozel-branslar/fizyo-seans', dallar: ['fizyoterapi'] },
  { circleColor: '#0369A1', icon: 'FK', title: 'Fizyoterapi kohort', desc: 'Geciken seans · tanı referansı', route: '/ozel-branslar/fizyo-kohort', dallar: ['fizyoterapi'] },
  { circleColor: '#6366F1', icon: 'SN', title: 'Seans çerçevesi', desc: 'Yaklaşım + ölçek kaydı · kriz 112 — tıbbi tanı yok', route: '/ozel-branslar/psikolog-seans', dallar: ['klinik-psikolog'] },
  { circleColor: '#818CF8', icon: 'SV', title: 'Seans vadesi', desc: '3–60 gün aralık — skor yorumu yok', route: '/ozel-branslar/psikolog-vade', dallar: ['klinik-psikolog'] },
  { circleColor: '#4F46E5', icon: 'PK', title: 'Klinik psikoloji kohort', desc: 'Geciken seans · kriz bayrağı', route: '/ozel-branslar/psikolog-kohort', dallar: ['klinik-psikolog'] },
  { circleColor: '#10B981', icon: 'MK', title: 'Makro bandı', desc: 'kcal / protein karar desteği · hekim tanısı', route: '/ozel-branslar/diyet-makro', dallar: ['diyetisyen'] },
  { circleColor: '#34D399', icon: 'TK', title: 'Kontrol takvimi', desc: '2 / 4 / 8. hafta — öğün kütüphanesi yok', route: '/ozel-branslar/diyet-takvim', dallar: ['diyetisyen'] },
  { circleColor: '#166534', icon: 'TL', title: 'Tahlil izlemi', desc: 'Glukoz · HbA1c · insülin · TSH · lipid eğrileri — hekim istemi, yorum yok', route: '/ozel-branslar/diyet-lab', dallar: ['diyetisyen'] },
  { circleColor: '#059669', icon: 'DK', title: 'Diyetisyen kohort', desc: 'Geciken kontrol · tanı referansı', route: '/ozel-branslar/diyet-kohort', dallar: ['diyetisyen'] },
  { circleColor: '#8B5CF6', icon: 'GY', title: 'GYA özeti', desc: 'Hekim tanı + GYA odak — Neyzi yok', route: '/ozel-branslar/ergo-gya', dallar: ['ergoterapi'] },
  { circleColor: '#A78BFA', icon: 'ES', title: 'GYA seans vadesi', desc: '3–42 gün — motor skor yok', route: '/ozel-branslar/ergo-seans', dallar: ['ergoterapi'] },
  { circleColor: '#7C3AED', icon: 'EG', title: 'Ergoterapi kohort', desc: 'Geciken seans · GYA odak', route: '/ozel-branslar/ergo-kohort', dallar: ['ergoterapi'] },
  { circleColor: '#F97316', icon: 'PT', title: 'Eşik kaydı', desc: 'Saf ses ortalaması bandı — işitme kaybı tanısı değil', route: '/ozel-branslar/odyo-esik', dallar: ['odyoloji'] },
  { circleColor: '#FB923C', icon: 'OD', title: 'Sessiz oda kaydı', desc: 'md.11 ≥3 m² — kayıp tanısı yok', route: '/ozel-branslar/odyo-oda', dallar: ['odyoloji'] },
  { circleColor: '#EA580C', icon: 'OK', title: 'Odyoloji kohort', desc: 'Geciken eşik · ani işitme 112', route: '/ozel-branslar/odyo-kohort', dallar: ['odyoloji'] },
  ...OZEL_ARACLAR.filter((a) => !a.route.endsWith('-kohort')).filter((a) => ![
    '/ozel-branslar/sac-greft', '/ozel-branslar/sac-takvim',
    '/ozel-branslar/cerrahi-onam', '/ozel-branslar/cerrahi-takvim',
    '/ozel-branslar/estetik-soguma', '/ozel-branslar/estetik-takvim',
    '/ozel-branslar/derm-lazer', '/ozel-branslar/derm-takvim',
    '/ozel-branslar/long-vade', '/ozel-branslar/long-guvenlik',
    '/ozel-branslar/fizyo-icf', '/ozel-branslar/fizyo-seans',
    '/ozel-branslar/psikolog-seans', '/ozel-branslar/psikolog-vade',
    '/ozel-branslar/diyet-makro', '/ozel-branslar/diyet-takvim',
    '/ozel-branslar/ergo-gya', '/ozel-branslar/ergo-seans',
    '/ozel-branslar/odyo-esik', '/ozel-branslar/odyo-oda',
  ].includes(a.route)).map((a) => ({
    circleColor: a.renk,
    icon: a.baslik.slice(0, 2).toLocaleUpperCase('tr'),
    title: a.baslik,
    desc: a.aciklama,
    route: a.route,
    dallar: [a.slug] as KlinikYeniSlug[],
  })),
]

export function klinikAraciDalaUygun(route: string, uzmanlik: string | null | undefined): boolean {
  if (muttefikMeslekMi(uzmanlik) && muttefikAracGizliMi(route)) return false
  const arac = KLINIK_ARACLARI.find((a) => a.route === route)
  if (!arac) return true
  const dal = klinikSlugCoz(uzmanlik)
  return !!dal && arac.dallar.includes(dal)
}

export function klinikAraclariListesi(uzmanlik: string | null | undefined): KlinikArac[] {
  const dal = klinikSlugCoz(uzmanlik)
  const muttefik = muttefikMeslekMi(uzmanlik) || muttefikMeslekMi(dal)
  return KLINIK_ARACLARI.filter((a) => {
    if (muttefik && muttefikAracGizliMi(a.route)) return false
    return !!dal && a.dallar.includes(dal)
  })
}

/** Süper kullanıcı Klinik önizlemesi — 10 dalın araçları (Doktor branşı filtrelemez). */
export function klinikAraclariHepsi(): KlinikArac[] {
  return [...KLINIK_ARACLARI]
}
