/**
 * PAZARLAMA-AJAN-01 — throttle, warmup, intent, demo-slot ceilings.
 * Hard cap: never more than ~60/hour, 30–90 s gap, spread over 24 h. Warmup 7–10 days.
 */
export const SAATLIK_TAVAN = 60
export const TIK_TAVANI = 3
export const MIN_ARALIK_MS = 30_000
export const MAX_ARALIK_MS = 90_000
export const ISINMA_GUN = 10
export const ISINMA_ILK_GUN = 20
export const GUNLUK_TAVAN = SAATLIK_TAVAN * 16
export const MAMUR_DEMO_VARSAYILAN = 12
export const NIYET_HIZ_MS = 24 * 60 * 60 * 1000
export const NIYET_YUKSELT = 70
export const YUKSEK_ESIK = 70
export const STANDART_ESIK = 40
export const YUKSEK_DIZI = 'yuksek-7gun'
export const STANDART_DIZI = 'standart-15gun'
export const RESEND_URL = 'https://api.resend.com/emails'
/** Live verified domain (Resend DKIM + MAIL FROM send.notya.io already in DNS). Product From — not meslek@, not a first-name mailbox, not demo@. */
export const VARSAYILAN_GONDEREN = 'Notya <merhaba@notya.io>'
/** Later: merhaba@outreach.notya.io once that subdomain’s DNS is in Namecheap. */
export const SITE_KOKU = 'https://www.notya.io'
/** TPK outreach CTAs. {{demo}} is the group class page, not the 1:1 /demo embed. */
export const PAZARLAMA_UTM = 'utm_source=email&utm_medium=email&utm_campaign=tpk'
export const PAZARLAMA_DEMO_YOL = '/demo/grup'
export const PAZARLAMA_KAYIT_YOL = '/kayit'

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
