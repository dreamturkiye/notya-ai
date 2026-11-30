/**
 * SEKRETER-DENETIM-2026-11 — which employing doctor a multi-doctor staff member is working for right now.
 *
 * A shared secretary (or a Notya Klinik front desk) has one personel row per doctor. The browser remembers the doctor she
 * picked in the chrome and sends it on every request as HEKIM_SECIM_BASLIGI; lib/doktor/pratikOturum.ts honours it ONLY
 * when that doctor really employs her (an unknown id falls back to her default doctor — never to someone else's practice).
 * A doctor's own session ignores the header entirely.
 *
 * Pure + client-safe: no server imports.
 */
export const HEKIM_SECIM_BASLIGI = 'x-notya-hekim'
export const HEKIM_SECIM_ANAHTARI = 'notya_hekim_secimi'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function depo(): Storage | null {
  try { return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null } catch { return null }
}

/** The remembered doctor id, or null. Never throws. */
export function seciliHekim(): string | null {
  try {
    const v = depo()?.getItem(HEKIM_SECIM_ANAHTARI) || ''
    return UUID.test(v) ? v : null
  } catch { return null }
}

export function hekimSec(doktorId: string): void {
  if (!UUID.test(doktorId)) return
  try { depo()?.setItem(HEKIM_SECIM_ANAHTARI, doktorId) } catch { /* private mode: stays on the default doctor */ }
}

export function hekimSeciminiSil(): void {
  try { depo()?.removeItem(HEKIM_SECIM_ANAHTARI) } catch { /* nothing to remove */ }
}
