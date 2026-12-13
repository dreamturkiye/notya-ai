/**
 * PAZARLAMA-AJAN-01 — draft sequence copy (Kaan approves). Migration 218 seeded the first draft;
 * migration 219 replaces Day 0 with the 2026-11-29 A/B pair (50/50 on both sequences);
 * migration 221 replaces steps 2–3 (deepen + last window) and drops leftover 4–5;
 * migration 225 Day 0 one CTA + video; migration 240 replaces Day 0 A with
 * Gökhan's trial-invite letter (B stays the control); migration 241 trims Day 0 A
 * and makes FU2 video-first; migration 244 adds the {{dene}} (no-login hands-on sample) CTA as the
 * lowest-friction FIRST rung in Day 0 A, Day 0 B, FU2 and FU3 (NOTYA-DENE-02). Never AI / yapay zeka / SOAP.
 */
import { TANITIM_VIDEOSU } from './videolar'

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

/** Public intro (V4). nyk3j5VW8lA is the private V3; t4uD4pyMx2Y is the Sağlığım how-to. */
export const TOHUM_GUN0_VIDEO_ID = TANITIM_VIDEOSU.id

export function tohumKelimeSayisi(metin: string): number {
  return String(metin || '').trim().split(/\s+/).filter(Boolean).length
}

const GUN0_KAPANIS = `Kayıt olmadan, 90 saniyede kendiniz deneyin: {{dene}}

Kısa bakış: {{video}}

30 dakikada canlı göstereyim — yerler sınırlı: {{demo}}

Dr. Gökhan Mamur

Bu e-postaları almak istemiyorsanız: {{unsub}}`

/** Challenger: Gökhan's trial-first letter. Stays variant A (50/50). Subject is benefit, not an ask. */
export const TOHUM_GUN0_A_KONU = 'Muayeneden sonra not sizi beklemesin'
export const TOHUM_GUN0_B_KONU = 'Muayene biter, not hazırdır'

export const TOHUM_GUN0_A_GOVDE = `{{selamlama}},

Yıllarca muayenehanede çalışmış bir çocuk hekimi olarak, muayene sonrası kayıt, eski dosya ve tetkik işinin günde bir-iki saati yediğini biliyorum.

Geliştirilmesinde yer aldığım Notya'yı 15 gün, kart ve taahhüt olmadan denemenizi istiyorum. Muayene sırasında konuşmanız veya el yazısı notunuzun fotoğrafını çekmeniz yeterli. Akıllı Meslektaşınız Ayşe Kaya, Muayene Notu'nu taslak yazar; siz bakmadan, siz onaylamadan dosyaya geçmez. Eski tahliller, büyüme değerleri ve aşılar elinizin altındadır. Aileler uygulama indirmeden Sağlığım sayfasında aşı karnesini görür.

Kayıt olmadan, 90 saniyede kendiniz deneyin: {{dene}}

Notya'yı ücretsiz deneyin:
{{kayit}}

90 saniyede görün: {{video}}

Bu e-postayı yanıtlayarak benimle kısa bir demo da yapabilirsiniz.

Sevgi ve saygılarımla,

Dr. Gökhan Mamur
Çocuk Sağlığı ve Hastalıkları Uzmanı
Notya — Klinik Geliştirme

Bu e-postaları almak istemiyorsanız: {{unsub}}`

export const TOHUM_GUN0_B_GOVDE = `Sayın Dr. {{soyad}},

Gün içinde muayene, akşam not, aşı karnesi, persentil; arada da velilerden "aşısı ne zaman?" mesajları. Bu döngü günde iki saate kadar gidiyor; her şeyi hatırlamak zorlaşıyor.

Ben Dr. Gökhan Mamur. Şişli Memorial'de Yenidoğan Yoğun Bakım Ünitesi'ni kurdum ve bölüm başkanlığını yaptım. Notya bu döngüyü kırıyor. Türk pediatrisine özel Akıllı Meslektaşınız Ayşe Kaya, Muayene Notu'nu sesinizden veya kâğıt not fotoğrafından yazar; ikisini aynı bakışta da kullanabilirsiniz. Hasta dosyasındaki yaklaşık altı aylık kaydı on saniyede sorarsınız. Fısıltı, gelen aşıyı ve kontrol tarihini unutturmaz. Kaynağı Sağlık Bakanlığı takvimi ve Türk hekimlerin kullandığı kılavuzlardır. Veli, uygulama indirmeden, Sağlığım sayfasında aşı karnesini ve büyüme eğrisini sizin adınızla görür. Siz zaman kazanırsınız; bakım kalitesi yükselir.

${GUN0_KAPANIS}`

/** Cumulative hours from Day 0. 7-day: D2 + D5 last window. 15-day: D5 + D12 last window. */
export const TOHUM_TAKIP_GECIKME = {
  'yuksek-7gun': { 2: 48, 3: 120 },
  'standart-15gun': { 2: 120, 3: 288 },
} as const

export const TOHUM_TAKIP_2_KONU = 'Kendiniz deneyin — 15 gün, kart yok'
export const TOHUM_TAKIP_3_KONU = 'Bu dizinin son notu — yerler sınırlı'

export const TOHUM_TAKIP_2_GOVDE = `{{selamlama}},

Notu akşama bırakmamak için 90 saniye yeter. Ses veya kâğıt not fotoğrafı — Akıllı Meslektaşınız Ayşe Kaya Muayene Notu'nu taslak yazar.

Önce kayıt olmadan 90 saniyede deneyin: {{dene}}

90 saniyede görün:
{{video}}

15 gün, kart yok — kendi odanızda deneyin:
{{kayit}}

Önce 30 dakikada canlı bakmak isterseniz: {{demo}}

Dr. Gökhan Mamur

Bu e-postaları almak istemiyorsanız: {{unsub}}`

export const TOHUM_TAKIP_3_GOVDE = `{{selamlama}},

Bu, bu dizideki son notum. Yeni bir konu açmıyorum.

Akıllı Meslektaşınız Ayşe Kaya ve Muayene Notu'nu kendi odanızda görmenin en hızlı yolu — kayıt bile gerekmez, 90 saniyede kendiniz deneyin:

{{dene}}

Dilerseniz 30 dakikada canlı da gösteririm; demoları kendim yürüttüğüm için yerler sınırlı:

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
    video_id: TOHUM_GUN0_VIDEO_ID,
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
    video_id: sira === 2 ? TOHUM_GUN0_VIDEO_ID : null,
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
