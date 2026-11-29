/**
 * PAZARLAMA-AJAN-01 — draft sequence copy (Kaan approves). Migration 218 seeds the same text.
 * Never AI / yapay zeka / artificial intelligence / SOAP.
 */
export const TOHUM_YASAK = ['yapay zeka', 'yapay zekâ', 'artificial intelligence', 'soap', 'chatbot', 'chatgpt'] as const
export const TOHUM_TERCIH = ['Akıllı Meslektaşınız', 'Ayşe Kaya', 'Muayene Notu'] as const

export const TOHUM_KVKK =
  'Bu ileti meslekî tanıtım amaçlıdır. Listeden çıkmak için bağlantıya tıklayın. Notya — İstanbul, Türkiye (adres taslak, onay bekliyor).'

export type TohumAdim = {
  dizi: 'yuksek-7gun' | 'standart-15gun'
  sira: number
  delay_hours: number
  subject: string
  body: string
  video_id: string | null
}

export const TOHUM_ADIMLAR: readonly TohumAdim[] = [
  {
    dizi: 'yuksek-7gun', sira: 1, delay_hours: 0, video_id: 'intro',
    subject: '{{unvan}} {{ad}}, meslektaşınız Ayşe Kaya’yı tanıyın',
    body: 'Sayın {{unvan}} {{ad_soyad}},\n\n{{kurum_satiri}}Notya, muayenehanede sizinle çalışan Akıllı Meslektaşınız’dır. Adı Ayşe Kaya. Muayene Notu’nu sizin dilinizde tutar; siz bakmadan, siz onaylamadan dosyaya hiçbir şey yazılmaz.\n\nÇocuk sağlığı hekimi Dr. Gökhan Mamur günlük işinde kullanıyor. İki dakikalık tanıtım:\n\n{{video}}\n\nİstemiyorsanız listenin dışına bir tıkla çıkarsınız — {{unsub}}.\n\nSaygılarımla,\nNotya',
  },
  {
    dizi: 'yuksek-7gun', sira: 2, delay_hours: 36, video_id: 'howto',
    subject: 'Ayşe Kaya muayene notunu nasıl tutuyor',
    body: 'Sayın {{unvan}} {{ad_soyad}},\n\nDün gönderdiğim kısa tanıtımı açtıysanız teşekkür ederim. Bu sefer Ayşe Kaya’nın Muayene Notu’nu nasıl tuttuğunu gösteriyorum — sizin konuşmanız, sizin onayınız.\n\n{{video}}\n\nListeden çıkmak: {{unsub}}.\n\nSaygılarımla,\nNotya',
  },
  {
    dizi: 'yuksek-7gun', sira: 3, delay_hours: 72, video_id: 'zaman',
    subject: 'Muayene notu için ayırdığınız süre',
    body: 'Sayın {{unvan}} {{ad_soyad}},\n\nMuayene bittikten sonra notu yazmak çoğu meslektaşın akşamına kayıyor. Ayşe Kaya bunu muayene sırasında tutar; siz yalnızca bakıp onaylarsınız.\n\n{{video}}\n\nDr. Gökhan Mamur ile bakmak isterseniz yerler sınırlı — yanıtınız yeter.\n\nListeden çıkmak: {{unsub}}.\n\nSaygılarımla,\nNotya',
  },
  {
    dizi: 'yuksek-7gun', sira: 4, delay_hours: 120, video_id: null,
    subject: 'Dr. Mamur ile kısa bir bakış — yerler sınırlı',
    body: 'Sayın {{unvan}} {{ad_soyad}},\n\nDr. Gökhan Mamur, Notya’nın Akıllı Meslektaşınız’ı Ayşe Kaya ile kendi muayenehanesinde kullanan çocuk sağlığı hekimidir. Onunla kısa bir bakış için bu ay sınırlı yer açıldı.\n\nİsterseniz bu iletiye yanıt vermeniz yeterli. İstemezseniz listenin dışına çıkarsınız: {{unsub}}.\n\nSaygılarımla,\nNotya',
  },
  {
    dizi: 'yuksek-7gun', sira: 5, delay_hours: 168, video_id: null,
    subject: 'Size özel bir sonraki adım',
    body: 'Sayın {{unvan}} {{ad_soyad}},\n\nBu, yüksek ilgi gösteren meslektaşlara yazdığım son not. Ayşe Kaya’yı kendi tempo ve muayene düzeninizde denemek isterseniz yanıtınız yeter; Dr. Mamur bakışına yer kalmışsa onu da ayırırız.\n\nListeden çıkmak: {{unsub}}.\n\nSaygılarımla,\nNotya',
  },
  {
    dizi: 'standart-15gun', sira: 1, delay_hours: 0, video_id: null,
    subject: '{{unvan}} {{ad}} — Akıllı Meslektaşınız’dan kısa bir not',
    body: 'Sayın {{unvan}} {{ad_soyad}},\n\n{{kurum_satiri}}Notya, muayenehanede sizinle çalışan Akıllı Meslektaşınız Ayşe Kaya’dır. Muayene Notu sizin dilinizde kalır; onayınız olmadan dosyaya yazılmaz.\n\nİstemiyorsanız bir tıkla çıkarsınız: {{unsub}}.\n\nSaygılarımla,\nNotya',
  },
  {
    dizi: 'standart-15gun', sira: 2, delay_hours: 72, video_id: 'intro',
    subject: 'İki dakikalık tanıtım — Ayşe Kaya',
    body: 'Sayın {{unvan}} {{ad_soyad}},\n\nAyşe Kaya’nın Muayene Notu’nu nasıl tuttuğunu iki dakikada gösteriyoruz:\n\n{{video}}\n\nListeden çıkmak: {{unsub}}.\n\nSaygılarımla,\nNotya',
  },
  {
    dizi: 'standart-15gun', sira: 3, delay_hours: 168, video_id: 'zaman',
    subject: 'Muayene notunu akşama bırakmamak',
    body: 'Sayın {{unvan}} {{ad_soyad}},\n\nMeslektaşların çoğu notu muayene bittikten sonra yazıyor. Ayşe Kaya bunu muayene sırasında tutar; siz bakıp onaylarsınız.\n\nListeden çıkmak: {{unsub}}.\n\nSaygılarımla,\nNotya',
  },
  {
    dizi: 'standart-15gun', sira: 4, delay_hours: 264, video_id: null,
    subject: 'Dr. Gökhan Mamur günlük işinde kullanıyor',
    body: 'Sayın {{unvan}} {{ad_soyad}},\n\nÇocuk sağlığı hekimi Dr. Gökhan Mamur, Akıllı Meslektaşınız Ayşe Kaya ile kendi muayenehanesinde kullanıyor. Aynı düzeni denemek isterseniz yanıtınız yeter.\n\nListeden çıkmak: {{unsub}}.\n\nSaygılarımla,\nNotya',
  },
  {
    dizi: 'standart-15gun', sira: 5, delay_hours: 360, video_id: null,
    subject: 'Kısa bir bakış — bu ay sınırlı yer',
    body: 'Sayın {{unvan}} {{ad_soyad}},\n\nDr. Mamur ile kısa bir bakış — Ayşe Kaya ve Muayene Notu’nu kendi muayenehanenizde görmek için bu ay sınırlı yer var. İsterseniz yanıtlayın; istemezseniz listenin dışına çıkın: {{unsub}}.\n\nSaygılarımla,\nNotya',
  },
]

export const TOHUM_WHATSAPP_TASLAK =
  'Hocam, merhaba — Notya’dan yazıyorum. Akıllı Meslektaşınız Ayşe Kaya’yı kısaca göstermek isteriz; Muayene Notu sizin onayınızla kalır. Uygun bir dakikanız var mı?'

export const TOHUM_LINKEDIN_TASLAK =
  'Sayın meslektaşım, muayenehanede Notya’nın Akıllı Meslektaşınız’ı Ayşe Kaya ile Muayene Notu’nu sizin dilinizde tutuyoruz. Kısa bir bakış için buradayım.'
