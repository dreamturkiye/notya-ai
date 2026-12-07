/**
 * MALI-MUSTERI-DOSYASI-01 — credential vault for client accounting-system logins.
 *
 * HARD SAFETY LINE #3: envelope encryption reusing the existing per-tenant AES-256-GCM primitive
 * (lib/accounting/vault.ts encryptSecrets/decryptSecrets, which wraps lib/security/encryption.ts).
 * Only ciphertext is stored (`kimlik_enc`). Plaintext is decrypted ONLY inside the worker, in memory,
 * for a single operation, then zeroized. `maske` is the only thing that may reach the browser/logs.
 *
 * This file does NO network and NO DB I/O. Routes store `kimlik_enc` + `maske`; the worker decrypts
 * via `kimlikCoz` and MUST call `zeroizeKimlik` immediately after use.
 */
import { encryptSecrets, decryptSecrets, maskSecrets } from '@/lib/accounting/vault'

export interface KimlikPaketi {
  /** envelope(IV||ciphertext||tag), base64 — safe to store. */
  enc: string
  /** display-safe hints only (****1234 / [set]); never plaintext. */
  maske: Record<string, string>
}

/**
 * Encrypt a vendor-credential object for storage. Returns ciphertext + a display mask.
 * The plaintext object is never returned and must not be logged by the caller.
 */
export function kimlikSakla(secrets: Record<string, unknown>): KimlikPaketi {
  return { enc: encryptSecrets(secrets), maske: maskSecrets(secrets) }
}

/**
 * Decrypt a stored credential. CALL ONLY inside the worker, in memory, for one operation.
 * The returned object MUST be passed to `zeroizeKimlik` as soon as the operation is done.
 */
export function kimlikCoz<T = Record<string, unknown>>(enc: string): T {
  return decryptSecrets<T>(enc)
}

/**
 * Best-effort in-memory scrub of a decrypted credential object: overwrite every string value and
 * delete keys so the plaintext does not linger in the object graph. (JS can't guarantee GC wiping,
 * but this removes the live references the worker holds.)
 */
export function zeroizeKimlik(obj: Record<string, unknown> | null | undefined): void {
  if (!obj) return
  for (const k of Object.keys(obj)) {
    const v = obj[k]
    if (typeof v === 'string') {
      // overwrite then drop
      obj[k] = '\u0000'.repeat(v.length)
    }
    delete obj[k]
  }
}
