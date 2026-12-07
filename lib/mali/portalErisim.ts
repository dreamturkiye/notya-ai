/**
 * MALI-PORTAL-OTP-01 (2026-12-07) — KVKK access-gate primitives for the public müşteri portal.
 *
 * The portal link (HMAC token, musteriPortalEngine) is the FIRST factor. Before any identifying client
 * data is returned, a SECOND factor must be verified: a one-time e-mail code (OTP) or an optional
 * müşavir-set static PIN. After a successful verification the server issues a short-lived, signed
 * "erişim" session that is bound to the portal token's jti + müşteri — so one client's pass can never
 * read another client's data.
 *
 * Secrets / data minimisation: the 6-digit code and PIN are only ever stored HASHED (HMAC-SHA256 with
 * PORTAL_TOKEN_SECRET). IP and user-agent are hashed for the audit log — never stored raw.
 */
import { createHmac, randomInt, timingSafeEqual } from 'crypto'

function portalSecret(): string {
  const s = process.env.PORTAL_TOKEN_SECRET
  if (!s) throw new Error('PORTAL_TOKEN_SECRET ortam değişkeni tanımlı değil')
  return s
}

/** 6-digit numeric code, uniformly random, left-padded. */
export function kodUret(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0')
}

/** HMAC of a code/PIN; same input → same hash, so we can compare without storing plaintext. */
export function kodHashle(kod: string): string {
  return createHmac('sha256', portalSecret()).update(kod.trim()).digest('hex')
}

/** Constant-time compare of a submitted code against a stored hash. */
export function kodDogru(kod: string, saklananHash: string): boolean {
  try {
    const a = Buffer.from(kodHashle(kod))
    const b = Buffer.from(saklananHash)
    if (a.length !== b.length) return false
    return timingSafeEqual(a, b)
  } catch {
    return false
  }
}

/** One-way hash for audit fields (ip, user-agent) — keyed so the log can't be reversed by rainbow table. */
export function denetimHash(deger: string | null | undefined): string | null {
  const v = (deger ?? '').trim()
  if (!v) return null
  return createHmac('sha256', portalSecret()).update(v).digest('hex').slice(0, 32)
}

// --- access session (second-factor proof) -------------------------------------------------

export const ERISIM_COOKIE = 'mali_portal_erisim'
const ERISIM_SURE_MS = 30 * 60 * 1000 // 30 min

interface ErisimPayload {
  mid: string // musteriId
  jti: string // portal token jti (binds the pass to THIS link)
  exp: number
}

/** Mint a signed access session bound to the portal token's jti + müşteri. */
export function erisimTokenUret(musteriId: string, jti: string): string {
  const payload: ErisimPayload = { mid: musteriId, jti, exp: Date.now() + ERISIM_SURE_MS }
  const b64 = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const sig = createHmac('sha256', portalSecret()).update('erisim.' + b64).digest('base64url')
  return b64 + '.' + sig
}

/** Verify an access session and confirm it matches the given müşteri + token jti. Returns ok/false. */
export function erisimTokenGecerli(value: string | undefined | null, musteriId: string, jti: string): boolean {
  if (!value) return false
  try {
    const parts = value.split('.')
    if (parts.length !== 2) return false
    const [b64, sig] = parts
    const beklenen = createHmac('sha256', portalSecret()).update('erisim.' + b64).digest('base64url')
    const a = Buffer.from(sig)
    const b = Buffer.from(beklenen)
    if (a.length !== b.length || !timingSafeEqual(a, b)) return false
    const p = JSON.parse(Buffer.from(b64, 'base64url').toString()) as ErisimPayload
    if (p.exp < Date.now()) return false
    return p.mid === musteriId && p.jti === jti
  } catch {
    return false
  }
}

export const ERISIM_SURE_SANIYE = Math.floor(ERISIM_SURE_MS / 1000)

// --- rate limit / lockout -----------------------------------------------------------------

export const KILIT_ESIK = 5 // wrong tries →
export const KILIT_DK = 15 // lockout minutes
export const OTP_GECERLILIK_DK = 10 // OTP lifetime
export const OTP_KOD_DENEME = 5 // max guesses per single code
export const OTP_GONDER_BEKLEME_SN = 60 // min seconds between resends
