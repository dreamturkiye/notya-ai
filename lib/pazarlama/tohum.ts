/**
 * PAZARLAMA-AJAN-01 — draft sequence copy (Kaan approves). Migration 218 seeded the first draft;
 * migration 219 replaces Day 0 with the 2026-11-29 A/B pair (50/50 on both sequences);
 * migration 221 replaces steps 2–3 (deepen + last window) and drops leftover 4–5;
 * migration 225 Day 0 one CTA + video; migration 240 replaces Day 0 A with
 * Gökhan's trial-invite letter (B stays the control); migration 241 trims Day 0 A
 * and makes FU2 video-first; migration 244 added {{dene}} (retired in 245 — /dene 404 in prod).
 * Migration 245: Day 0 A/B Gökhan 15-dk Cal.com 1:1 primary CTA; {{dene}} stripped.
 * Migration 246: FU2/FU3 Gökhan 15-dk letters (single variant); video token retired. Never AI / yapay zeka / SOAP.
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

/** Conventional doctor-to-doctor (variant A). SOAP in the pasted draft was swapped to Muayene Notu so uyumDenetle does not block the send. */
export const TOHUM_GUN0_A_KONU = "Doktor doktora: Notya'yı 15 dakikada birlikte görelim mi?"
export const TOHUM_GUN0_B_KONU = 'Muayene notlarını bu akşam siz yazmayın'

export const TOHUM_GUN0_A_GOVDE = `Merhaba Dr. {{ad}},

Ben Gökhan Mamur, çocuk hekimiyim. Notya'yı, muayene sırasındaki not ve Muayene Notu yükünü üzerimizden alsın diye hekim gözüyle kurduk: Akıllı Meslektaşınız Ayşe Kaya muayeneyi dinleyip notu, reçete taslağını ve hasta özetini sizin yerinize hazırlıyor.

Anlatmak yerine göstermek isterim. Sizinle birebir, 15 dakikalık kısa bir demo yapalım — kendi bir vakanızdan örnekle, ekranda.

Gökhan ile 15 dakikalık demo ayarla:
{{demo}}

Kolay gelsin,
Dr. Gökhan Mamur
Çocuk Sağlığı ve Hastalıkları · Notya kurucu ortağı

Kendiniz denemek isterseniz 15 günlük ücretsiz deneme:
{{kayit}}

Bu e-postaları almak istemiyorsanız: {{unsub}}`

/** Bolder hook (variant B). Same Cal.com 1:1 primary CTA; trial is the small second link. */
export const TOHUM_GUN0_B_GOVDE = `Merhaba Dr. {{ad}},

Günün sonunda sizi bekleyen notlar tanıdık geldi mi? Notya'yı tam da bunun için kurduk: Akıllı Meslektaşınız Ayşe Kaya muayeneyi dinliyor; Muayene Notu'nu, reçete taslağını ve hasta özetini siz daha odadan çıkmadan hazırlıyor.

Ben de bir çocuk hekimiyim — size satış yapmak değil, hekim hekime göstermek istiyorum. 15 dakika ayırın, kendi bir vakanızla canlı deneyelim.

Gökhan ile 15 dakikalık demo:
{{demo}}

Dr. Gökhan Mamur
Çocuk Sağlığı ve Hastalıkları · Notya

Hemen kendiniz denemek için: 15 gün ücretsiz —
{{kayit}}

Bu e-postaları almak istemiyorsanız: {{unsub}}`

/** Cumulative hours from Day 0. 7-day: D2 + D5 last window. 15-day: D5 + D12 last window. */
export const TOHUM_TAKIP_GECIKME = {
  'yuksek-7gun': { 2: 48, 3: 120 },
  'standart-15gun': { 2: 120, 3: 288 },
} as const

export const TOHUM_TAKIP_2_KONU = 'Notları Ayşe yazsın — 15 dakikada göstereyim'
export const TOHUM_TAKIP_3_KONU = 'Son bir not, Dr. {{ad}}'

export const TOHUM_TAKIP_2_GOVDE = `Merhaba Dr. {{ad}},

Geçen gün yazmıştım: Akıllı Meslektaşınız Ayşe Kaya Muayene Notu'nu, reçete taslağını ve hasta özetini sizin yerinize hazırlıyor. En sık gelen soru şu: "Kendi hastamda gerçekten işe yarar mı?"

Bunu en iyi birlikte görürüz — 15 dakika, birebir, kendi bir vakanızla.

Gökhan ile demo ayarla:
{{demo}}

Dr. Gökhan Mamur
Çocuk Sağlığı ve Hastalıkları · Notya

Vakit ayırmak zorsa, 15 gün ücretsiz kendiniz deneyin:
{{kayit}}

Bu e-postaları almak istemiyorsanız: {{unsub}}`

export const TOHUM_TAKIP_3_GOVDE = `Merhaba Dr. {{ad}},

Sizi meşgul etmeyeyim — bu son hatırlatmam olsun. Akıllı Meslektaşınız Ayşe Kaya ile Notya'yı iki yoldan görebilirsiniz:

• 15 dakikalık birebir demo, benimle:
{{demo}}

• ya da kendiniz, 15 gün ücretsiz:
{{kayit}}

Hekim hekime; hangisi size uyuyorsa.

Dr. Gökhan Mamur
Çocuk Sağlığı ve Hastalıkları · Notya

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
