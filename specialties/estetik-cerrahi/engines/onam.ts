/**
 * ESTETIK-CERRAHI-ONAM-01 — Estetik cerrahi bilgilendirilmiş onam taslakları. SAF fonksiyon.
 *
 * TPRECD etik ve hasta güvenliği çerçevesine + SB Ayakta Teşhis ve Tedavi Yönetmeliği (elektif
 * soğuma, iki nüsha) ve Hasta Hakları Yönetmeliği m.26'ya göre işleme özel onam HATIRLATMA
 * maddeleri üretir. Otomatik tanı kilidi, doz, implant seçimi ve ameliyathane planı YOKTUR —
 * teknik ve endikasyon kararı hekimindir. Canlı e-imza / HIS onam motoru yoktur; yazılı onam
 * klinik süreçtedir (iki nüsha: biri hastada, biri dosyada).
 */

export type OnamIslem =
  | 'rinoplasti'
  | 'meme-buyutme'
  | 'meme-kucultme'
  | 'meme-diklestirme'
  | 'liposuction'
  | 'abdominoplasti'
  | 'blefaroplasti'
  | 'yuz-germe'
  | 'otoplasti'
  | 'jinekomasti'

export const ONAM_ISLEMLERI: ReadonlyArray<{ kod: OnamIslem; ad: string }> = [
  { kod: 'rinoplasti', ad: 'Rinoplasti (burun estetiği)' },
  { kod: 'meme-buyutme', ad: 'Meme büyütme' },
  { kod: 'meme-kucultme', ad: 'Meme küçültme' },
  { kod: 'meme-diklestirme', ad: 'Meme dikleştirme' },
  { kod: 'liposuction', ad: 'Liposuction (yağ aldırma)' },
  { kod: 'abdominoplasti', ad: 'Abdominoplasti (karın germe)' },
  { kod: 'blefaroplasti', ad: 'Blefaroplasti (göz kapağı)' },
  { kod: 'yuz-germe', ad: 'Yüz germe' },
  { kod: 'otoplasti', ad: 'Otoplasti (kepçe kulak)' },
  { kod: 'jinekomasti', ad: 'Jinekomasti' },
]

/** Her işlemde ortak — SB / Hasta Hakları / TPRECD çerçevesi. */
const ORTAK_MADDELER: string[] = [
  'İşlemin amacı, kapsamı ve beklenen sonuç hekim tarafından anlatıldı',
  'Gerçekçi beklenti konuşuldu: estetik sonuç kişiden kişiye değişir, kusursuzluk garanti edilmez',
  'Anestezi türü ve anesteziye bağlı riskler anlatıldı',
  'Kanama / hematom riski anlatıldı',
  'Enfeksiyon riski anlatıldı',
  'Yara izi / skar olasılığı anlatıldı',
  'Asimetri ve revizyon (ikinci işlem) olasılığı anlatıldı',
  'Alternatifler ve işlem yapılmama seçeneği anlatıldı',
  'Sigara / nikotinin yara iyileşmesine olumsuz etkisi anlatıldı',
  'Ameliyat öncesi ve sonrası fotoğraf çekimi için ayrı KVKK rızası alındı',
  'Ameliyat sonrası bakım, kontrol takvimi ve iş/sosyal yaşama dönüş süresi anlatıldı',
  'Elektif soğuma süresi tanındı (SB Ayakta Teşhis) — hasta karar için süre aldı',
  'Hastanın soruları yanıtlandı',
  'Yazılı bilgilendirilmiş onam iki nüsha imzalandı (biri hastada, biri dosyada)',
]

/** İşleme özel ek risk / bilgilendirme maddeleri (TPRECD pratiğinde öne çıkanlar). */
const ISLEME_OZEL: Record<OnamIslem, string[]> = {
  rinoplasti: [
    'Nefes alıp vermede geçici değişiklik ve burun tıkanıklığı olabilir',
    'Son şeklin oturması aylar (sıklıkla 6–12 ay) sürebilir; ödem zamanla iner',
    'Revizyon rinoplasti ihtimali ayrıca anlatıldı',
  ],
  'meme-buyutme': [
    'İmplant tipi/seçimi, kapsül kontraktürü ve zamanla değişim-çıkarma olasılığı anlatıldı',
    'Meme başı / cilt duyusunda geçici ya da kalıcı değişiklik olabilir',
    'Emzirme ve ileride görüntüleme (mamografi) üzerine etkiler anlatıldı',
  ],
  'meme-kucultme': [
    'Meme başı duyusunda değişiklik ve emzirme kapasitesinde azalma olabilir',
    'Skar deseni (ters T / dikey) ve iyileşme anlatıldı',
    'Doku dolaşımı sorunu / yara iyileşme gecikmesi olasılığı anlatıldı',
  ],
  'meme-diklestirme': [
    'Skar deseni ve zamanla tekrar sarkma olasılığı anlatıldı',
    'Meme başı duyusunda değişiklik olabilir',
    'Simetri için revizyon gerekebilir',
  ],
  liposuction: [
    'Cilt gevşekliği, düzensizlik (kontur bozukluğu) ve geçici uyuşukluk olabilir',
    'Alınabilecek yağ miktarının güvenlik sınırı olduğu, kilo kontrolü yerine geçmediği anlatıldı',
    'Yağ embolisi dahil ciddi riskler ve acil belirtiler anlatıldı',
  ],
  abdominoplasti: [
    'Belirgin ve kalıcı yatay skar olacağı anlatıldı',
    'Göbek deliği yeniden konumlandırması ve cilt duyusu değişikliği anlatıldı',
    'Seroma, doku dolaşımı sorunu ve DVT/emboli riski anlatıldı',
  ],
  blefaroplasti: [
    'Geçici bulanık görme, gözde kuruluk / sulanma olabilir',
    'Kapak pozisyonunda asimetri veya nadiren düzeltme gerektiren değişiklik olabilir',
    'Çok nadir ciddi görme kaybı riski anlatıldı',
  ],
  'yuz-germe': [
    'Yüz sinir dallarında geçici (nadiren kalıcı) zayıflık olabilir',
    'Saç çizgisi / kulak önü skarları ve iyileşme süreci anlatıldı',
    'Cilt dolaşımı sorunu (özellikle sigara içenlerde) riski anlatıldı',
  ],
  otoplasti: [
    'Kulak şeklinde asimetri veya tekrar açılma (revizyon) olasılığı anlatıldı',
    'Kıkırdak düzensizliği hissedilebilir',
    'Çocuk hastada veli / yasal temsilci onamı gerektiği anlatıldı',
  ],
  jinekomasti: [
    'Meme başı duyusunda değişiklik ve kontur düzensizliği olabilir',
    'Altta yatan nedenin hekim tarafından değerlendirildiği anlatıldı',
    'Kilo değişimiyle tekrarlama olasılığı anlatıldı',
  ],
}

export type OnamSonuc = {
  islem: OnamIslem
  islemAd: string
  maddeler: string[]
  taslak: string
  dipnot: string
}

const DIPNOT =
  'TPRECD / SB Ayakta Teşhis ve Tedavi + Hasta Hakları m.26. Bu liste karar desteğidir; ' +
  'teknik, endikasyon ve implant seçimi hekimindir. Otomatik tanı/doz/ameliyathane planı yoktur.'

const DOZ_TANI_SIZINTI = /\b(mg|ml|cc|ünite|doz|tanı:|ICD-?10)\b/i

export function onamUret(islem: OnamIslem, hekimNot?: string | null): OnamSonuc | { hata: string } {
  const tanim = ONAM_ISLEMLERI.find((x) => x.kod === islem)
  if (!tanim) return { hata: 'İşlem seçin.' }
  if (hekimNot && DOZ_TANI_SIZINTI.test(hekimNot)) {
    return { hata: 'Onam notuna doz / tanı kodu yazılamaz — hekim kilidindedir.' }
  }
  const maddeler = [...ISLEME_OZEL[islem], ...ORTAK_MADDELER]
  const taslak = [
    `TASLAK — ${tanim.ad} bilgilendirilmiş onam kontrol listesi (karar desteği).`,
    'Otomatik tanı kilidi, doz ve ameliyathane planı bu listede yoktur; teknik hekim kararıdır.',
    '',
    ...maddeler.map((m) => `☐ ${m}`),
    hekimNot ? `\nHekim notu: ${hekimNot.slice(0, 400)}` : '',
    '',
    'Canlı e-imza / HIS onam motoru yoktur — yazılı onam iki nüsha, hekim/klinik sürecindedir.',
  ].filter(Boolean).join('\n')
  return { islem, islemAd: tanim.ad, maddeler, taslak, dipnot: DIPNOT }
}

/**
 * Ameliyat planlama notu — hekimin serbest planını (hedef, taraf, teknik notu) KARAR DESTEĞİ
 * çerçevesinde toparlar. Doz / tanı kodu reddedilir. Planlama çizim katmanına bağlanabilir.
 */
export function planlamaNotu(input: {
  islem: OnamIslem
  hedef?: string
  taraf?: string
  cizimOzeti?: string
  hekimNot?: string
}): { not: string } | { hata: string } {
  const tanim = ONAM_ISLEMLERI.find((x) => x.kod === input.islem)
  if (!tanim) return { hata: 'İşlem seçin.' }
  const serbest = [input.hedef, input.hekimNot].filter(Boolean).join(' ')
  if (serbest && DOZ_TANI_SIZINTI.test(serbest)) {
    return { hata: 'Plan notuna doz / tanı kodu yazılamaz — teknik hekim kilidindedir.' }
  }
  const satirlar = [
    `AMELİYAT PLANI (karar desteği) — ${tanim.ad}`,
    input.taraf ? `Taraf / bölge: ${input.taraf.slice(0, 120)}` : '',
    input.hedef ? `Hedef / beklenti: ${input.hedef.slice(0, 300)}` : '',
    input.cizimOzeti ? `Çizim: ${input.cizimOzeti.slice(0, 300)}` : '',
    input.hekimNot ? `Hekim notu: ${input.hekimNot.slice(0, 400)}` : '',
    'Kesi, teknik ve implant kararı hekimindir; bu not planlamayı belgeler.',
  ].filter(Boolean)
  return { not: satirlar.join('\n') }
}
