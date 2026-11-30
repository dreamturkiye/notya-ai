/**
 * PAZARLAMA-AJAN-01 — draft sequence copy (Kaan approves). Migration 218 seeded the first draft;
 * migration 219 replaces Day 0 with the 2026-11-29 A/B pair (50/50 on both sequences);
 * migration 221 replaces steps 2–3 (deepen + last window) and drops leftover 4–5.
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

/** Cumulative hours from Day 0. 7-day: D2 + D5 last window. 15-day: D5 + D12 last window. */
export const TOHUM_TAKIP_GECIKME = {
  'yuksek-7gun': { 2: 48, 3: 120 },
  'standart-15gun': { 2: 120, 3: 288 },
} as const

export const TOHUM_TAKIP_2_KONU = 'Kendiniz deneyin — 15 gün, kart yok'
export const TOHUM_TAKIP_3_KONU = 'Bu dizinin son notu — yerler sınırlı'

export const TOHUM_TAKIP_2_GOVDE = `{{selamlama}},

Notu akşama bırakmamak için iki yol var: ses ve kâğıt not fotoğrafı. İkisini aynı muayenede de kullanabilirsiniz.

Akıllı Meslektaşınız Ayşe Kaya, Muayene Notu'nu taslak olarak yazar. Siz bakmadan, siz onaylamadan dosyaya geçmez. Fısıltı, gelen aşıyı ve kontrol tarihini hatırlatır.

Bunu kendi odanızda denemenizi istiyorum. 15 gün tam erişim, kredi kartı gerekmez. Pediatri ekranı kayıt olur olmaz açılır.

{{kayit}}

Dr. Gökhan Mamur

Önce 30 dakikada canlı bakmak isterseniz: {{demo}}

Bu e-postaları almak istemiyorsanız: {{unsub}}`

export const TOHUM_TAKIP_3_GOVDE = `{{selamlama}},

Bu, bu dizideki son notum. Yeni bir konu açmıyorum.

Akıllı Meslektaşınız Ayşe Kaya ve Muayene Notu'nu kendi odanızda görmek için iki yol duruyor. Demoları kendim yürüttüğüm için grup bakış yerleri her hafta sınırlı — 30 dakika, 3–10 meslektaş aynı saatte:

{{demo}}

Kart gerekmeden 15 gün denemek hâlâ açık:

{{kayit}}

Dr. Gökhan Mamur

Bu e-postaları almak istemiyorsanız: {{unsub}}`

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

function takip(dizi: TohumAdim['dizi'], sira: 2 | 3): TohumAdim {
  return {
    dizi,
    sira,
    delay_hours: TOHUM_TAKIP_GECIKME[dizi][sira],
    video_id: null,
    a_b_variant: 'A',
    subject: sira === 2 ? TOHUM_TAKIP_2_KONU : TOHUM_TAKIP_3_KONU,
    body: sira === 2 ? TOHUM_TAKIP_2_GOVDE : TOHUM_TAKIP_3_GOVDE,
  }
}

export const TOHUM_ADIMLAR: readonly TohumAdim[] = [
  gun0('yuksek-7gun', 'A'),
  gun0('yuksek-7gun', 'B'),
  takip('yuksek-7gun', 2),
  takip('yuksek-7gun', 3),
  gun0('standart-15gun', 'A'),
  gun0('standart-15gun', 'B'),
  takip('standart-15gun', 2),
  takip('standart-15gun', 3),
]

export const TOHUM_WHATSAPP_TASLAK =
  'Hocam, merhaba — Notya’dan yazıyorum. Akıllı Meslektaşınız Ayşe Kaya’yı kısaca göstermek isteriz; Muayene Notu sizin onayınızla kalır. Uygun bir dakikanız var mı?'

export const TOHUM_LINKEDIN_TASLAK =
  'Sayın meslektaşım, muayenehanede Notya’nın Akıllı Meslektaşınız’ı Ayşe Kaya ile Muayene Notu’nu sizin dilinizde tutuyoruz. Kısa bir bakış için buradayım.'
