/**
 * PAZARLAMA-AJAN-01 — draft sequence copy (Kaan approves). Migration 218 seeded the first draft;
 * migration 219 replaces Day 0 with the 2026-11-29 A/B pair (50/50 on both sequences).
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
  a_b_variant: 'A' | 'B'
}

const GUN0_MADDELER = `- Muayeneyi dinler ya da kâğıt notunuzun fotoğrafını okur; Muayene Notu pediatri alanlarıyla hazır gelir. Akşamları not yazmaya kalmazsınız.
- Sağlık Bakanlığı'nın güncel takvimine göre eksik aşıyı ve telafi planını çıkarır. Neyzi ve WHO eğrisinde z-skor ve hedef boy kendiliğinden gelir.
- Sorularınızı, Sağlık Bakanlığı'nın en güncel protokollerine ve Türk hekimlerin kullandığı kılavuzlara dayanarak, kaynağını göstererek cevaplar.
- Her düzeltmenizden öğrenir; birlikte çalıştıkça size daha çok benzer.

Veli de çocuğunun aşı karnesini ve büyüme eğrisini, uygulama indirmeden, sizin adınızla Sağlığım sayfasında görür. Siz zaman kazanırsınız, hastanız farkı hisseder.

30 dakikada canlı göstereyim: önünüzde örnek bir pediatri muayenesini kaydediyorum, not siz izlerken hazırlanıyor. Aklınızdaki zor bir vakayı da sorun. Demoları kendim yaptığım için haftalık sayım sınırlı: {{demo}}

Dr. Gökhan Mamur

Not: Kendiniz denemek isterseniz 15 gün ücretsiz, kart gerekmez: {{kayit}}

Bu e-postaları almak istemiyorsanız: {{unsub}}`

export const TOHUM_GUN0_A_KONU = 'Veliler hangi pediatristi tavsiye ediyor?'
export const TOHUM_GUN0_B_KONU = 'Muayene biter, not hazırdır'

export const TOHUM_GUN0_A_GOVDE = `Sayın Dr. {{soyad}},

Veliler bir pediatristi arkadaşına genellikle üç sebeple tavsiye eder: her şeyi hatırlıyor, aşıları hiç kaçırmıyor, sorduğumda cevabı hazır.

Ben Dr. Gökhan Mamur. Şişli Memorial'de Yenidoğan Yoğun Bakım Ünitesi'ni kurdum ve bölüm başkanlığını yaptım. Yoğun bir günde bu üçünü her hastada sağlamanın ne kadar zor olduğunu biliyorum. Notya, yanınızda çalışan Akıllı Meslektaşınız:

${GUN0_MADDELER}`

export const TOHUM_GUN0_B_GOVDE = `Sayın Dr. {{soyad}},

Gün içinde muayene, akşam not, aşı karnesi, persentil; arada da velilerden "aşısı ne zaman?" mesajları. Bu döngüyü hepimiz biliyoruz.

Ben Dr. Gökhan Mamur. Şişli Memorial'de Yenidoğan Yoğun Bakım Ünitesi'ni kurdum ve bölüm başkanlığını yaptım. Notya bu döngüyü kırıyor; yanınızda çalışan Akıllı Meslektaşınız:

${GUN0_MADDELER}`

function gun0(dizi: TohumAdim['dizi'], varyant: 'A' | 'B'): TohumAdim {
  return {
    dizi,
    sira: 1,
    delay_hours: 0,
    video_id: null,
    a_b_variant: varyant,
    subject: varyant === 'A' ? TOHUM_GUN0_A_KONU : TOHUM_GUN0_B_KONU,
    body: varyant === 'A' ? TOHUM_GUN0_A_GOVDE : TOHUM_GUN0_B_GOVDE,
  }
}

export const TOHUM_ADIMLAR: readonly TohumAdim[] = [
  gun0('yuksek-7gun', 'A'),
  gun0('yuksek-7gun', 'B'),
  {
    dizi: 'yuksek-7gun', sira: 2, delay_hours: 36, video_id: 'howto', a_b_variant: 'A',
    subject: 'Ayşe Kaya muayene notunu nasıl tutuyor',
    body: '{{selamlama}},\n\nDün gönderdiğim kısa tanıtımı açtıysanız teşekkür ederim. Bu sefer Ayşe Kaya’nın Muayene Notu’nu nasıl tuttuğunu gösteriyorum — sizin konuşmanız, sizin onayınız.\n\n{{video}}\n\nListeden çıkmak: {{unsub}}.\n\nSaygılarımla,\nNotya',
  },
  {
    dizi: 'yuksek-7gun', sira: 3, delay_hours: 72, video_id: 'zaman', a_b_variant: 'A',
    subject: 'Muayene notu için ayırdığınız süre',
    body: '{{selamlama}},\n\nMuayene bittikten sonra notu yazmak çoğu meslektaşın akşamına kayıyor. Ayşe Kaya bunu muayene sırasında tutar; siz yalnızca bakıp onaylarsınız.\n\n{{video}}\n\nDr. Gökhan Mamur ile bakmak isterseniz yerler sınırlı — yanıtınız yeter.\n\nListeden çıkmak: {{unsub}}.\n\nSaygılarımla,\nNotya',
  },
  {
    dizi: 'yuksek-7gun', sira: 4, delay_hours: 120, video_id: null, a_b_variant: 'A',
    subject: 'Dr. Mamur ile kısa bir bakış — yerler sınırlı',
    body: '{{selamlama}},\n\nDr. Gökhan Mamur, Notya’nın Akıllı Meslektaşınız’ı Ayşe Kaya ile kendi muayenehanesinde kullanan çocuk sağlığı hekimidir. Onunla kısa bir bakış için bu ay sınırlı yer açıldı.\n\nİsterseniz bu iletiye yanıt vermeniz yeterli. İstemezseniz listenin dışına çıkarsınız: {{unsub}}.\n\nSaygılarımla,\nNotya',
  },
  {
    dizi: 'yuksek-7gun', sira: 5, delay_hours: 168, video_id: null, a_b_variant: 'A',
    subject: 'Size özel bir sonraki adım',
    body: '{{selamlama}},\n\nBu, yüksek ilgi gösteren meslektaşlara yazdığım son not. Ayşe Kaya’yı kendi tempo ve muayene düzeninizde denemek isterseniz yanıtınız yeter; Dr. Mamur bakışına yer kalmışsa onu da ayırırız.\n\nListeden çıkmak: {{unsub}}.\n\nSaygılarımla,\nNotya',
  },
  gun0('standart-15gun', 'A'),
  gun0('standart-15gun', 'B'),
  {
    dizi: 'standart-15gun', sira: 2, delay_hours: 72, video_id: 'intro', a_b_variant: 'A',
    subject: 'İki dakikalık tanıtım — Ayşe Kaya',
    body: '{{selamlama}},\n\nAyşe Kaya’nın Muayene Notu’nu nasıl tuttuğunu iki dakikada gösteriyoruz:\n\n{{video}}\n\nListeden çıkmak: {{unsub}}.\n\nSaygılarımla,\nNotya',
  },
  {
    dizi: 'standart-15gun', sira: 3, delay_hours: 168, video_id: 'zaman', a_b_variant: 'A',
    subject: 'Muayene notunu akşama bırakmamak',
    body: '{{selamlama}},\n\nMeslektaşların çoğu notu muayene bittikten sonra yazıyor. Ayşe Kaya bunu muayene sırasında tutar; siz bakıp onaylarsınız.\n\nListeden çıkmak: {{unsub}}.\n\nSaygılarımla,\nNotya',
  },
  {
    dizi: 'standart-15gun', sira: 4, delay_hours: 264, video_id: null, a_b_variant: 'A',
    subject: 'Dr. Gökhan Mamur günlük işinde kullanıyor',
    body: '{{selamlama}},\n\nÇocuk sağlığı hekimi Dr. Gökhan Mamur, Akıllı Meslektaşınız Ayşe Kaya ile kendi muayenehanesinde kullanıyor. Aynı düzeni denemek isterseniz yanıtınız yeter.\n\nListeden çıkmak: {{unsub}}.\n\nSaygılarımla,\nNotya',
  },
  {
    dizi: 'standart-15gun', sira: 5, delay_hours: 360, video_id: null, a_b_variant: 'A',
    subject: 'Kısa bir bakış — bu ay sınırlı yer',
    body: '{{selamlama}},\n\nDr. Mamur ile kısa bir bakış — Ayşe Kaya ve Muayene Notu’nu kendi muayenehanenizde görmek için bu ay sınırlı yer var. İsterseniz yanıtlayın; istemezseniz listenin dışına çıkın: {{unsub}}.\n\nSaygılarımla,\nNotya',
  },
]

export const TOHUM_WHATSAPP_TASLAK =
  'Hocam, merhaba — Notya’dan yazıyorum. Akıllı Meslektaşınız Ayşe Kaya’yı kısaca göstermek isteriz; Muayene Notu sizin onayınızla kalır. Uygun bir dakikanız var mı?'

export const TOHUM_LINKEDIN_TASLAK =
  'Sayın meslektaşım, muayenehanede Notya’nın Akıllı Meslektaşınız’ı Ayşe Kaya ile Muayene Notu’nu sizin dilinizde tutuyoruz. Kısa bir bakış için buradayım.'
