/**
 * PAZARLAMA-AJAN-01 — throttle, warmup, intent, demo-slot ceilings.
 * Hard cap (Kaan 2026-11-29): at most 10/hour, ~6 min between messages, one send per tick.
 * Never a burst. Delay is last-message timestamp vs MIN_ARALIK_MS, not a batch sleep.
 * Warmup 7–10 days. Sending still gated on gonderim_acik.
 */
export const SAATLIK_TAVAN = 10
/** One live Resend call per cron tick — never pull a batch. */
export const TIK_TAVANI = 1
/** 5.5 min floor so a 6 min cron still fires after send latency; ~6 min between messages. */
export const MIN_ARALIK_MS = 5 * 60_000 + 30_000
export const MAX_ARALIK_MS = 6 * 60_000 + 30_000
export const ISINMA_GUN = 10
export const ISINMA_ILK_GUN = 20
export const GUNLUK_TAVAN = SAATLIK_TAVAN * 16
export const MAMUR_DEMO_VARSAYILAN = 12
/** Click / kayıt / video / reply: next_action is now so the next send cron slot can fire. Not +24h. */
export const NIYET_HIZ_MS = 0
export const NIYET_YUKSELT = 70
export const YUKSEK_ESIK = 70
export const STANDART_ESIK = 40
export const YUKSEK_DIZI = 'yuksek-7gun'
export const STANDART_DIZI = 'standart-15gun'
/** PostgREST upsert payload cap — keep well under the 1000-row default. */
export const INGEST_TOPLU = 250
export const RESEND_URL = 'https://api.resend.com/emails'
/** Live verified domain (Resend DKIM + MAIL FROM send.notya.io already in DNS). Product From — not meslek@, not a first-name mailbox, not demo@. */
export const VARSAYILAN_GONDEREN = 'Notya <merhaba@notya.io>'
/** Inbound demo path: pediatrician hits Reply, Gökhan answers. He does not hunt the list. */
export const VARSAYILAN_YANIT = 'Dr. Gökhan Mamur <dr.gokhan@notya.ai>'
/** Later: merhaba@outreach.notya.io once that subdomain’s DNS is in Namecheap. */
export const SITE_KOKU = 'https://www.notya.io'
/** TPK outreach CTAs. {{demo}} is Gökhan's live Cal.com 1:1 (not /demo/grup, which is retired). */
export const PAZARLAMA_UTM = 'utm_source=email&utm_medium=email&utm_campaign=tpk'
/** Leftover public page — campaign clicks no longer land here. */
export const PAZARLAMA_DEMO_YOL = '/demo/grup'
export const PAZARLAMA_KAYIT_YOL = '/kayit'
/** Retired from the sequence (prod 404). Leftover {{dene}} expands to /kayit. */
export const PAZARLAMA_DENE_YOL = '/dene'

export function pazarlamaSayfaUrl(yol: string, kok = SITE_KOKU): string {
  return `${String(kok || SITE_KOKU).replace(/\/$/, '')}${yol}?${PAZARLAMA_UTM}`
}

/** Production Cal.com event for Dr. Gökhan Mamur (Vercel `NEXT_PUBLIC_DEMO_BOOKING_URL`, production). */
export const DEMO_CAL_URL = 'https://cal.com/han-mamur-sugmbo/demo-tr'
/** 15-day trial, no card — public kayıt page. */
export const KAYIT_URL = `${SITE_KOKU}/kayit`
export const DEMO_SAYFA_URL = `${SITE_KOKU}/demo`

export function demoCalUrl(): string {
  const env = String(process.env.NEXT_PUBLIC_DEMO_BOOKING_URL || '').trim().replace(/\/$/, '')
  return env || DEMO_CAL_URL
}

export function pazarlamaUtm(
  url: string,
  opts: { kampanya?: string; icerik?: string | null } = {},
): string {
  const u = new URL(url)
  u.searchParams.set('utm_source', 'email')
  u.searchParams.set('utm_medium', 'pazarlama')
  u.searchParams.set('utm_campaign', opts.kampanya || 'pediatri-gun0')
  const icerik = String(opts.icerik || '').trim().toLowerCase()
  if (icerik) u.searchParams.set('utm_content', icerik)
  return u.toString()
}

export function isinmaGunlukTavan(warmupGunu: number): number {
  const gun = Math.max(1, Math.min(ISINMA_GUN, Math.floor(warmupGunu)))
  return Math.min(GUNLUK_TAVAN, ISINMA_ILK_GUN + (gun - 1) * 50)
}

export function rastgeleAralikMs(rastgele: () => number = Math.random): number {
  const u = Math.min(0.999999, Math.max(0, rastgele()))
  return MIN_ARALIK_MS + Math.floor(u * (MAX_ARALIK_MS - MIN_ARALIK_MS + 1))
}
