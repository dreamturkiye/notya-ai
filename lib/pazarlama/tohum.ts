/**
 * PAZARLAMA-AJAN-01 — draft sequence copy (Kaan approves). Migration 218 seeded the first draft;
 * migration 219 replaces Day 0 with the 2026-11-29 A/B pair (50/50 on both sequences);
 * migration 221 replaces steps 2–3 (deepen + last window) and drops leftover 4–5;
 * migration 225 Day 0 one CTA + video; migration 240 replaces Day 0 A with
 * Gökhan's trial-invite letter (B stays the control). Never AI / yapay zeka / SOAP.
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

const GUN0_KAPANIS = `Kısa bakış: {{video}}

30 dakikada canlı göstereyim — yerler sınırlı: {{demo}}

Dr. Gökhan Mamur

Bu e-postaları almak istemiyorsanız: {{unsub}}`

/** Challenger (2026-12-08): Gökhan's trial-first letter. Control B keeps the short demo CTA. */
export const TOHUM_GUN0_A_KONU = 'Sizi Notya\'yı denemeye davet ediyorum'
export const TOHUM_GUN0_B_KONU = 'Muayene biter, not hazırdır'

export const TOHUM_GUN0_A_GOVDE = `{{selamlama}},

Yıllarca muayenehanede çalışmış bir çocuk hekimi olarak, hastalarımıza ayırdığımız zaman kadar, muayene sonrasında kayıt tutmaya, eski dosyalara ulaşmaya, tetkikleri değerlendirmeye ve hasta takibine harcadığımız zamanı da çok iyi biliyorum.

Bugün, geliştirilmesinde bizzat yer aldığım Notya'yı sizlerle paylaşmak istiyorum. İki hedefimiz vardı: sunduğumuz sağlık hizmetinin kalitesini artırmak ve biz hekimlerin iş yükünü hafifletmek.

Muayene sırasında konuşmanız veya el yazısı notunuzun fotoğrafını çekmeniz yeterli. Akıllı Meslektaşınız Ayşe Kaya, Muayene Notu'nu taslak olarak yazar; tetkik ve görüntüleme sonuçlarını dosyaya aktarmanıza yardımcı olur. Siz bakmadan, siz onaylamadan dosyaya geçmez. Ayşe, hastanızın geçmiş kayıtlarında aradığınız bilgilere saniyeler içinde ulaşmanızı sağlar — eski tahliller, büyüme değerleri, aşılar ve önceki muayeneler elinizin altındadır.

Sağlığım sayfası sayesinde aileler çocuklarının aşı kayıtlarına, büyüme eğrilerine ve muayene özetlerine uygulama indirmeden ulaşır; sizinle güvenli iletişim kurabilir.

Amacımız her gün bir-iki saatinizi geri kazanmanıza yardımcı olmak. Kazandığınız zamanı ailenize, kendinize veya daha fazla hastaya ayırmak sizin tercihiniz. Zaman, geri kazanamadığımız en değerli kaynağımız.

Sizi Notya'yı 15 gün boyunca, kredi kartı veya taahhüt olmadan denemeye davet ediyorum. Görüşleriniz, eleştirileriniz ve önerileriniz bizim için kıymetli.

Notya'yı ücretsiz deneyin:
{{kayit}}

Kısa bakış: {{video}}

Bu e-postayı yanıtlayarak benimle kısa bir demo da yapabilirsiniz. Sistemi size bizzat tanıtmaktan memnuniyet duyarım.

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

Notu akşama bırakmamak için iki yol var: ses ve kâğıt not fotoğrafı. İkisini aynı muayenede de kullanabilirsiniz.

Akıllı Meslektaşınız Ayşe Kaya, Muayene Notu'nu taslak olarak yazar. Siz bakmadan, siz onaylamadan dosyaya geçmez. Fısıltı, gelen aşıyı ve kontrol tarihini hatırlatır.

Bunu kendi odanızda denemenizi istiyorum. 15 gün tam erişim, kredi kartı gerekmez. Pediatri ekranı kayıt olur olmaz açılır.

{{kayit}}

Dr. Gökhan Mamur

Önce 30 dakikada canlı bakmak isterseniz: {{demo}}

Bu e-postaları almak istemiyorsanız: {{unsub}}`

export const TOHUM_TAKIP_3_GOVDE = `{{selamlama}},

Bu, bu dizideki son notum. Yeni bir konu açmıyorum.

Akıllı Meslektaşınız Ayşe Kaya ve Muayene Notu'nu kendi odanızda görmek için iki yol duruyor. Demoları kendim yürüttüğüm için 30 dakikalık bakış yerleri sınırlı:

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
