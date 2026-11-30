/**
 * PAZARLAMA-AJAN-01 — Resend (Svix) webhook signature + event mapping.
 */
import { createHmac, timingSafeEqual } from 'node:crypto'
import type { DokunusOlayi } from './tipler'

export const SVIX_ID = 'svix-id'
export const SVIX_TS = 'svix-timestamp'
export const SVIX_SIG = 'svix-signature'

function secretBytes(sir: string): Buffer {
  const s = sir.trim()
  if (s.startsWith('whsec_')) return Buffer.from(s.slice(6), 'base64')
  return Buffer.from(s, 'utf8')
}

/** Svix: HMAC-SHA256 of `${id}.${timestamp}.${body}`, signatures are `v1,<base64>`. */
export function resendImzasiGecerli(
  govde: string,
  basliklar: { id: string | null; ts: string | null; sig: string | null },
  sir: string | null | undefined,
  simdiMs = Date.now(),
): boolean {
  if (!sir || !basliklar.id || !basliklar.ts || !basliklar.sig) return false
  const ts = Number(basliklar.ts)
  if (!Number.isFinite(ts)) return false
  if (Math.abs(simdiMs / 1000 - ts) > 5 * 60) return false
  const beklenen = createHmac('sha256', secretBytes(sir)).update(`${basliklar.id}.${basliklar.ts}.${govde}`).digest()
  for (const parca of basliklar.sig.split(' ')) {
    const v = parca.trim()
    const b64 = v.startsWith('v1,') ? v.slice(3) : v
    let gelen: Buffer
    try { gelen = Buffer.from(b64, 'base64') } catch { continue }
    if (gelen.length === beklenen.length && timingSafeEqual(gelen, beklenen)) return true
  }
  return false
}

const OLAY: Record<string, DokunusOlayi> = {
  'email.sent': 'sent',
  'email.delivered': 'sent',
  'email.opened': 'opened',
  'email.clicked': 'clicked',
  'email.bounced': 'bounced',
  'email.complained': 'complained',
}

export type IzlemeOlayi = {
  olay: DokunusOlayi
  resendTip: string
  resendId: string | null
  email: string | null
  url: string | null
}

export function izlemeOlayiCoz(govde: string): IzlemeOlayi | { tur: 'yoksay'; neden: string } {
  let j: Record<string, unknown>
  try { j = JSON.parse(govde) as Record<string, unknown> } catch { return { tur: 'yoksay', neden: 'json' } }
  const tip = String(j.type || j.event || '')
  const olay = OLAY[tip]
  if (!olay) return { tur: 'yoksay', neden: `tip:${tip || 'bos'}` }
  const data = (j.data && typeof j.data === 'object' ? j.data : j) as Record<string, unknown>
  const email = typeof data.to === 'string' ? data.to
    : Array.isArray(data.to) && typeof data.to[0] === 'string' ? data.to[0]
      : typeof data.email === 'string' ? data.email
        : null
  const resendId = typeof data.email_id === 'string' ? data.email_id
    : typeof data.id === 'string' ? data.id
      : null
  const click = data.click && typeof data.click === 'object' ? data.click as { link?: unknown } : null
  const url = typeof click?.link === 'string' ? click.link
    : typeof data.link === 'string' ? data.link
      : null
  return { olay, resendTip: tip, resendId, email, url }
}

export function videoIzlemeOlayi(videoId: string): { olay: DokunusOlayi; videoId: string } {
  return { olay: 'video_watched', videoId }
}
