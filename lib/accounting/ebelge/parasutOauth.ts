/**
 * NOTYA-ACCOUNTING-01 — Paraşüt OAuth 2.0 authorization_code client (2026-12-10 migration round).
 *
 * WHY THIS FILE EXISTS: Paraşüt is retiring the `grant_type=password` method (an app posting the
 * user's own Paraşüt e-mail + password) and moving every integration to the redirect-based
 * `authorization_code` flow: the müşavir is sent to Paraşüt's own login, approves the Notya
 * application, Paraşüt redirects back with a `code`, and Notya exchanges that code for an
 * access + refresh token pair. This module is the authorize-URL builder, the code→token exchange
 * and the refresh-token call — nothing else.
 *
 * PATTERN: deliberately mirrors the two authorization_code clients already in this repo —
 * `lib/randevu/v2/google/istemci.ts` and `lib/iletisim/otomatik/eposta/saglayicilar.ts` (env-held
 * app client id/secret, a real notya.io redirect_uri, token exchange + refresh over global fetch so
 * tests can replace it, a hard timeout). No SDK.
 *
 * APP-LEVEL CLIENT, NOT PER-MÜŞAVIR (new model, Kaan): in the authorization_code model Notya is ONE
 * registered Paraşüt application (registered by Kaan on Paraşüt DevHub). The client_id / client_secret
 * are Notya's, held in env (`PARASUT_CLIENT_ID` / `PARASUT_CLIENT_SECRET`) — never entered per
 * müşavir. The *per-müşavir* part is the access / refresh token obtained when that müşavir authorizes
 * Notya against their own Paraşüt account; those tokens are stored encrypted, per müşavir
 * (`lib/accounting/ebelge/parasutBaglanti.ts` → `accounting_parasut_baglantilari`).
 *
 * HONESTY (repo honesty rule + the parasut.ts header): this flow has NEVER been exercised against
 * the live Paraşüt API — there are no DevHub client credentials yet (ACCOUNTING-27, and Kaan's own
 * company is not formed; see docs/OPEN-COMMITMENTS.md). The endpoint URLs below are Paraşüt's
 * published OAuth endpoints (api.parasut.com/oauth/authorize + /oauth/token, the same host/paths the
 * cross-referenced clients use); the authorization_code + refresh_token wire shape is the OAuth 2.0
 * standard Paraşüt's Doorkeeper server implements. Do NOT claim this is "VERIFIED against a live
 * round-trip" anywhere — it is not, until a DevHub sandbox round-trip is done.
 */
import { siteAdresi } from '@/lib/iletisim/otomatik/eposta/ayar'

export const PARASUT_YETKI_URL = 'https://api.parasut.com/oauth/authorize'
export const PARASUT_JETON_URL = 'https://api.parasut.com/oauth/token'
/** Default v4 API base; the stored connection may override it, but this is the documented host. */
export const PARASUT_API_BASE = 'https://api.parasut.com/v4'

/** App credentials (Notya's single registered Paraşüt application), or null when not configured. */
export function parasutAyari(): { istemciId: string; istemciSirri: string } | null {
  const id = process.env.PARASUT_CLIENT_ID?.trim()
  const sir = process.env.PARASUT_CLIENT_SECRET?.trim()
  if (!id || !sir || !process.env.ENCRYPTION_MASTER_KEY) return null
  return { istemciId: id, istemciSirri: sir }
}

/** The whole Paraşüt connect feature stays dormant until the app is registered + a storage key exists. */
export function parasutHazirMi(): boolean {
  return parasutAyari() !== null
}

function ayar() {
  const a = parasutAyari()
  if (!a) throw new Error('Paraşüt uygulaması yapılandırılmamış (PARASUT_CLIENT_ID/SECRET)')
  return a
}

/** Register this EXACT URL as the redirect_uri on Paraşüt DevHub (docs/OPEN-COMMITMENTS.md). */
export function donusAdresi(): string {
  return `${siteAdresi()}/api/accounting/parasut/donus`
}

/** Build the Paraşüt consent URL the müşavir is sent to (standard authorization_code request). */
export function yetkiAdresi(p: { durum: string }): string {
  return `${PARASUT_YETKI_URL}?${new URLSearchParams({
    client_id: ayar().istemciId,
    redirect_uri: donusAdresi(),
    response_type: 'code',
    state: p.durum,
  })}`
}

/** SAGLAMLIK: a hung Paraşüt endpoint must not lock the request for the whole function lifetime. */
const PARASUT_ZAMAN_ASIMI_MS = 20_000

async function formPost(alanlar: Record<string, string>): Promise<{ durum: number; veri: Record<string, unknown> }> {
  const y = await fetch(PARASUT_JETON_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams(alanlar).toString(),
    cache: 'no-store',
    signal: AbortSignal.timeout(PARASUT_ZAMAN_ASIMI_MS),
  })
  return { durum: y.status, veri: (await y.json().catch(() => ({}))) as Record<string, unknown> }
}

export type Jetonlar = { erisimJetonu: string; yenilemeJetonu: string; sonErisim: number; kapsam: string | null }
export type Takas = { ok: true; jetonlar: Jetonlar } | { ok: false; hata: string }

function jetonlariOku(veri: Record<string, unknown>): Jetonlar | null {
  const erisim = typeof veri.access_token === 'string' ? veri.access_token : null
  const yenileme = typeof veri.refresh_token === 'string' ? veri.refresh_token : null
  if (!erisim || !yenileme) return null
  const omur = typeof veri.expires_in === 'number' ? veri.expires_in : 7200 // Doorkeeper default 2h
  return {
    erisimJetonu: erisim,
    yenilemeJetonu: yenileme,
    sonErisim: Date.now() + omur * 1000,
    kapsam: typeof veri.scope === 'string' ? veri.scope : null,
  }
}

/** Exchange the authorization code for the first access + refresh token pair. */
export async function kodTakas(kod: string): Promise<Takas> {
  const { istemciId, istemciSirri } = ayar()
  try {
    const { durum, veri } = await formPost({
      grant_type: 'authorization_code',
      code: kod,
      redirect_uri: donusAdresi(),
      client_id: istemciId,
      client_secret: istemciSirri,
    })
    if (durum !== 200) return { ok: false, hata: String(veri.error_description || veri.error || `http_${durum}`).slice(0, 200) }
    const jetonlar = jetonlariOku(veri)
    if (!jetonlar) return { ok: false, hata: 'no_tokens_in_response' }
    return { ok: true, jetonlar }
  } catch (e) {
    return { ok: false, hata: `network: ${(e as Error).message}`.slice(0, 200) }
  }
}

export type Yenileme =
  | { ok: true; jetonlar: Jetonlar }
  | { ok: false; iptal: boolean; hata: string }

/** Refresh the access token with the stored refresh token (grant_type=refresh_token). */
export async function erisimYenile(yenilemeJetonu: string): Promise<Yenileme> {
  const { istemciId, istemciSirri } = ayar()
  try {
    const { durum, veri } = await formPost({
      grant_type: 'refresh_token',
      refresh_token: yenilemeJetonu,
      client_id: istemciId,
      client_secret: istemciSirri,
    })
    if (durum === 200) {
      const jetonlar = jetonlariOku(veri)
      // Paraşüt may or may not rotate the refresh token; keep the old one when none is returned.
      if (jetonlar) return { ok: true, jetonlar }
      if (typeof veri.access_token === 'string') {
        const omur = typeof veri.expires_in === 'number' ? veri.expires_in : 7200
        return {
          ok: true,
          jetonlar: {
            erisimJetonu: veri.access_token,
            yenilemeJetonu,
            sonErisim: Date.now() + omur * 1000,
            kapsam: typeof veri.scope === 'string' ? veri.scope : null,
          },
        }
      }
      return { ok: false, iptal: false, hata: 'no_access_token_in_response' }
    }
    return { ok: false, iptal: veri.error === 'invalid_grant', hata: String(veri.error_description || veri.error || `http_${durum}`).slice(0, 200) }
  } catch (e) {
    return { ok: false, iptal: false, hata: `network: ${(e as Error).message}`.slice(0, 200) }
  }
}
