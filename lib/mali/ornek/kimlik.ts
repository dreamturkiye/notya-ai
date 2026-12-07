/**
 * MALI-ORNEK-01 — deterministic id derivation for the örnek müşteri (SERVER-ONLY: uses node:crypto).
 *
 * The örnek müşteri's primary key is a UUIDv5 derived from the müşavir's id, so:
 *   - "Örnek müşteri ekle" is idempotent — one örnek per müşavir (a second add finds the same row).
 *   - every child row references `musteri_id`, so removal is a clean delete by that single id.
 * Pure + deterministic (no randomness, no I/O). Do NOT import this from a client component — import
 * `sabitler.ts` instead.
 */
import { createHash } from 'node:crypto'

/** Fixed namespace UUID for the örnek müşteri derivation (arbitrary constant, never changes). */
const ORNEK_NAMESPACE = 'b7e4d0c2-6a1f-5e83-9c41-0f2a7d6b8e55'

function uuidV5(name: string, namespace: string): string {
  const ns = Buffer.from(namespace.replace(/-/g, ''), 'hex')
  const bytes = createHash('sha1').update(ns).update(name, 'utf8').digest().subarray(0, 16)
  bytes[6] = (bytes[6] & 0x0f) | 0x50 // version 5
  bytes[8] = (bytes[8] & 0x3f) | 0x80 // RFC 4122 variant
  const h = Buffer.from(bytes).toString('hex')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`
}

/** The örnek müşteri's deterministic id for a given müşavir. */
export function ornekMusteriId(musavirId: string): string {
  return uuidV5(`notya-mali-ornek-musteri:${String(musavirId)}`, ORNEK_NAMESPACE)
}
