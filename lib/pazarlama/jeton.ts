/**
 * PAZARLAMA-AJAN-01 — signed unsubscribe + video-watch + open/click tokens.
 * No expiry: an old mail must still opt out. Immediate CRM suppression is the
 * caller's job (abone.ts); this file only signs and verifies.
 */
import { createHmac, timingSafeEqual } from 'node:crypto'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Decode-only leftover: `dene` stays so already-mailed HMAC /tik?t=…dene… still verify. New mails never mint it. */
export const TIK_HEDEFLERI = ['demo', 'kayit', 'dene'] as const
export type TikHedef = (typeof TIK_HEDEFLERI)[number]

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

export function acJetonu(contactId: string, anahtar?: string): string | null {
  const g = gizli(anahtar)
  if (!g || !UUID.test(contactId)) return null
  return `${contactId}.${imza(g, 'open', contactId)}`
}

export function acJetonuCoz(jeton: string, anahtar?: string): { contactId: string } | null {
  const g = gizli(anahtar)
  if (!g || typeof jeton !== 'string' || jeton.length > 200) return null
  const p = jeton.split('.')
  if (p.length !== 2 || !UUID.test(p[0])) return null
  const beklenen = Buffer.from(imza(g, 'open', p[0]))
  const gelen = Buffer.from(p[1])
  if (beklenen.length !== gelen.length || !timingSafeEqual(beklenen, gelen)) return null
  return { contactId: p[0] }
}

export function tikHedefMi(v: string): v is TikHedef {
  return (TIK_HEDEFLERI as readonly string[]).includes(v)
}

export function tikJetonu(contactId: string, hedef: TikHedef, anahtar?: string): string | null {
  const g = gizli(anahtar)
  if (!g || !UUID.test(contactId) || !tikHedefMi(hedef)) return null
  return `${contactId}.${hedef}.${imza(g, `tik:${hedef}`, contactId)}`
}

export function tikJetonuCoz(jeton: string, anahtar?: string): { contactId: string; hedef: TikHedef } | null {
  const g = gizli(anahtar)
  if (!g || typeof jeton !== 'string' || jeton.length > 220) return null
  const p = jeton.split('.')
  if (p.length !== 3 || !UUID.test(p[0]) || !tikHedefMi(p[1])) return null
  const beklenen = Buffer.from(imza(g, `tik:${p[1]}`, p[0]))
  const gelen = Buffer.from(p[2])
  if (beklenen.length !== gelen.length || !timingSafeEqual(beklenen, gelen)) return null
  return { contactId: p[0], hedef: p[1] }
}

export function acBaglantisi(contactId: string, kok = process.env.NEXT_PUBLIC_APP_URL || 'https://www.notya.io', anahtar?: string): string | null {
  const t = acJetonu(contactId, anahtar)
  return t ? `${kok.replace(/\/$/, '')}/api/pazarlama/ac?t=${encodeURIComponent(t)}` : null
}

export function tikBaglantisi(contactId: string, hedef: TikHedef, kok = process.env.NEXT_PUBLIC_APP_URL || 'https://www.notya.io', anahtar?: string): string | null {
  const t = tikJetonu(contactId, hedef, anahtar)
  return t ? `${kok.replace(/\/$/, '')}/api/pazarlama/tik?t=${encodeURIComponent(t)}` : null
}

/**
 * Carry the HMAC onto /kayit (and leftover /dene, which now lands on /kayit).
 * Cal.com 1:1 is logged at /tik — do not append t (Cal.com ignores it; we already have the click).
 */
export function kayitTikYonlendir(url: string, jeton: string, hedef: TikHedef): string {
  if (!jeton || (hedef !== 'kayit' && hedef !== 'dene')) return url
  try {
    const u = new URL(url)
    u.searchParams.set('t', jeton)
    return u.toString()
  } catch {
    return url
  }
}

const CTA_NOTYA = /https:\/\/(?:www\.)?notya\.io\/(demo\/grup|kayit|dene)(?:\?[^\s"'<>]*)?/gi
const CTA_CAL = /https:\/\/(?:www\.)?cal\.com\/han-mamur-sugmbo\/demo-tr(?:\?[^\s"'<>]*)?/gi

function ctaHedef(yol: string): 'demo' | 'kayit' | null {
  if (yol === 'demo/grup') return 'demo'
  if (yol === 'kayit' || yol === 'dene') return 'kayit'
  return null
}

/**
 * Send-time stamp: wrap Cal.com 1:1 + /kayit (and leftover /demo/grup, /dene) through HMAC
 * click redirects and append a 1×1 open pixel. /dene is remapped to kayit so a stale
 * template cannot 404. Pending queue rows were rendered without these, so this must
 * run at send, like unsubMetniniDamgala.
 */
export function izlemeMetniniDamgala(
  metin: string,
  opts: { contactId: string; html: boolean; kok?: string; anahtar?: string },
): string {
  const ham = String(metin || '')
  const demo = tikBaglantisi(opts.contactId, 'demo', opts.kok, opts.anahtar)
  const kayit = tikBaglantisi(opts.contactId, 'kayit', opts.kok, opts.anahtar)
  let out = ham
  if (demo && kayit) {
    out = ham
      .replace(CTA_CAL, demo)
      .replace(CTA_NOTYA, (url, yol: string) => {
        const h = ctaHedef(yol)
        return h === 'demo' ? demo : h === 'kayit' ? kayit : url
      })
  }
  if (!opts.html) return out
  const pixel = acBaglantisi(opts.contactId, opts.kok, opts.anahtar)
  if (!pixel || /\/api\/pazarlama\/ac\?t=/.test(out)) return out
  const img = `<img src="${pixel}" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0;outline:none" />`
  if (out.includes('</div>')) return out.replace(/<\/div>\s*$/i, `${img}</div>`)
  return `${out}${img}`
}
