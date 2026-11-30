/**
 * PAZARLAMA-AJAN-01 — signed unsubscribe + video-watch tokens. No expiry: an old mail must still opt out.
 * Immediate CRM suppression is the caller's job (abone.ts); this file only signs and verifies.
 */
import { createHmac, timingSafeEqual } from 'node:crypto'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function gizli(anahtar?: string): string | null {
  const s = (anahtar ?? process.env.PAZARLAMA_UNSUB_SECRET ?? '').trim()
  return s.length >= 16 ? s : null
}

export function pazarlamaJetonAnahtariVarMi(anahtar?: string): boolean {
  return gizli(anahtar) !== null
}

function imza(g: string, amac: string, id: string): string {
  return createHmac('sha256', g).update(`pazarlama:${amac}:${id}`).digest('base64url')
}

export function aboneJetonu(contactId: string, anahtar?: string): string | null {
  const g = gizli(anahtar)
  if (!g || !UUID.test(contactId)) return null
  return `${contactId}.${imza(g, 'unsub', contactId)}`
}

export function aboneJetonuCoz(jeton: string, anahtar?: string): { contactId: string } | null {
  const g = gizli(anahtar)
  if (!g || typeof jeton !== 'string' || jeton.length > 200) return null
  const p = jeton.split('.')
  if (p.length !== 2 || !UUID.test(p[0])) return null
  const beklenen = Buffer.from(imza(g, 'unsub', p[0]))
  const gelen = Buffer.from(p[1])
  if (beklenen.length !== gelen.length || !timingSafeEqual(beklenen, gelen)) return null
  return { contactId: p[0] }
}

export function videoJetonu(contactId: string, videoId: string, anahtar?: string): string | null {
  const g = gizli(anahtar)
  const v = String(videoId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40)
  if (!g || !UUID.test(contactId) || !v) return null
  return `${contactId}.${v}.${imza(g, `video:${v}`, contactId)}`
}

export function videoJetonuCoz(jeton: string, anahtar?: string): { contactId: string; videoId: string } | null {
  const g = gizli(anahtar)
  if (!g || typeof jeton !== 'string' || jeton.length > 240) return null
  const p = jeton.split('.')
  if (p.length !== 3 || !UUID.test(p[0])) return null
  const beklenen = Buffer.from(imza(g, `video:${p[1]}`, p[0]))
  const gelen = Buffer.from(p[2])
  if (beklenen.length !== gelen.length || !timingSafeEqual(beklenen, gelen)) return null
  return { contactId: p[0], videoId: p[1] }
}

export function aboneBaglantisi(contactId: string, kok = process.env.NEXT_PUBLIC_APP_URL || 'https://www.notya.io', anahtar?: string): string | null {
  const t = aboneJetonu(contactId, anahtar)
  return t ? `${kok.replace(/\/$/, '')}/api/pazarlama/unsub?t=${encodeURIComponent(t)}` : null
}

/** Stamp the send-time unsub URL into html/text so a queued draft never keeps a stale HMAC. */
export function unsubMetniniDamgala(metin: string, unsubUrl: string): string {
  const hedef = String(unsubUrl || '').trim()
  if (!hedef) return String(metin || '')
  return String(metin || '')
    .replace(/https?:\/\/[^\s"'<>]*\/api\/pazarlama\/unsub\?t=[^&\s"'<>]+/gi, hedef)
    .replace(/\{\{\s*unsub\s*\}\}/g, hedef)
}

export function videoBaglantisi(contactId: string, videoId: string, kok = process.env.NEXT_PUBLIC_APP_URL || 'https://www.notya.io', anahtar?: string): string | null {
  const t = videoJetonu(contactId, videoId, anahtar)
  return t ? `${kok.replace(/\/$/, '')}/api/pazarlama/video?t=${encodeURIComponent(t)}` : null
}
