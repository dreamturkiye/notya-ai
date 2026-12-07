/**
 * MALI-MUSTERI-DOSYASI-01 (Phase 2) — in-worker credential decryption wrapper.
 *
 * Decrypt a stored credential, use it for ONE operation, then zeroize — the worker never holds a
 * plaintext credential beyond the single call. This runs on the VPS worker only. It is written as a
 * pure, testable higher-order function so the "decrypt → use → zeroize (even on throw)" contract is
 * guaranteed and unit-tested, independent of any real browser/RDP/API work.
 */
import { kimlikCoz, zeroizeKimlik } from '../musteri-dosyasi/kimlikKasa'

/**
 * Decrypt `enc`, hand the plaintext to `kullan` for one operation, and ALWAYS zeroize afterwards
 * (success or throw). The credential object must not be retained by `kullan` beyond its call.
 */
export async function kimlikIle<T, C extends Record<string, unknown> = Record<string, unknown>>(
  enc: string,
  kullan: (kimlik: C) => Promise<T>,
): Promise<T> {
  const kimlik = kimlikCoz<C>(enc)
  try {
    return await kullan(kimlik)
  } finally {
    zeroizeKimlik(kimlik)
  }
}
