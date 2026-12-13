/**
 * PAZARLAMA-DONUSUM-P0 — campaign /kayit skips the e-mail-confirm wall.
 * Confirms only a user whose metadata carries the same HMAC kayit token, created recently.
 */
import { tikJetonuCoz } from './jeton'

const ON_DK_MS = 15 * 60_000

export type KayitOturumUser = {
  id: string
  email?: string | null
  created_at?: string | null
  email_confirmed_at?: string | null
  user_metadata?: Record<string, unknown> | null
}

export function kampanyaKayitOnaylanirMi(opts: {
  jeton: string
  user: KayitOturumUser | null
  simdiMs: number
}): { ok: true } | { ok: false; neden: string } {
  const c = tikJetonuCoz(opts.jeton)
  // dene forwards its token onto /kayit, so a dene-sourced sign-up skips the wall too. demo does not.
  if (!c || (c.hedef !== 'kayit' && c.hedef !== 'dene')) return { ok: false, neden: 'jeton' }
  const u = opts.user
  if (!u?.id) return { ok: false, neden: 'kisi' }
  const t = String(u.user_metadata?.pazarlama_kayit_t || '').trim()
  if (!t || t !== opts.jeton) return { ok: false, neden: 'jeton-eslesme' }
  const created = u.created_at ? Date.parse(u.created_at) : NaN
  if (!Number.isFinite(created) || opts.simdiMs - created > ON_DK_MS || opts.simdiMs + 60_000 < created) {
    return { ok: false, neden: 'sure' }
  }
  return { ok: true }
}
