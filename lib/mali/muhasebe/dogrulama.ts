/**
 * Erguvan / mali vertical — pure domain validators (VKN, TCKN, IBAN, plaka).
 *
 * No side effects, no I/O. These are the foundation for taxpayer cards, bank accounts and the
 * binek-araç KKEG plate match. Ported from the Erguvan spec §6.2 / §15.1. Turkish-market only.
 */

/** Keep only ASCII digits. */
function digits(s: string): number[] {
  return [...s.replace(/\D/g, '')].map((c) => Number(c))
}

/**
 * VKN (vergi kimlik numarası) — 10 digits, GİB checksum (last digit).
 * Algorithm: for the first 9 digits, t1 = (d + (9-i)) mod 10; if t1 != 0 then
 * t2 = (t1 * 2^(9-i)) mod 9, and t2 becomes 9 when it lands on 0; sum the t-values and the
 * check digit is (10 - sum mod 10) mod 10.
 */
export function vknGecerli(vkn: string): boolean {
  if (!/^\d{10}$/.test((vkn ?? '').trim())) return false
  const d = digits(vkn.trim())
  let sum = 0
  for (let i = 0; i < 9; i++) {
    const t1 = (d[i] + (9 - i)) % 10
    const t2 = (t1 * Math.pow(2, 9 - i)) % 9
    sum += t1 !== 0 && t2 === 0 ? 9 : t2
  }
  const check = (10 - (sum % 10)) % 10
  return check === d[9]
}

/**
 * TCKN (TC kimlik numarası) — 11 digits, first digit non-zero, two checksum digits.
 * d10 = ((odd*7) - even) mod 10 over positions 1,3,5,7,9 (odd) and 2,4,6,8 (even);
 * d11 = (sum of first 10 digits) mod 10.
 */
export function tcknGecerli(tckn: string): boolean {
  if (!/^\d{11}$/.test((tckn ?? '').trim())) return false
  const d = digits(tckn.trim())
  if (d[0] === 0) return false
  const odd = d[0] + d[2] + d[4] + d[6] + d[8]
  const even = d[1] + d[3] + d[5] + d[7]
  const d10 = ((odd * 7 - even) % 10 + 10) % 10
  if (d10 !== d[9]) return false
  const d11 = (d.slice(0, 10).reduce((a, b) => a + b, 0)) % 10
  return d11 === d[10]
}

/** A string is a VKN or a TCKN (by length + its own checksum). */
export function vknVeyaTcknGecerli(v: string): boolean {
  const t = (v ?? '').replace(/\D/g, '')
  if (t.length === 10) return vknGecerli(t)
  if (t.length === 11) return tcknGecerli(t)
  return false
}

/**
 * IBAN mod-97 (ISO 13616). Spaces removed, upper-cased; letters map A=10…Z=35; the first four
 * characters move to the end; the whole thing read as a big integer must be ≡ 1 (mod 97).
 * `trZorunlu` additionally requires a Turkish IBAN (starts TR, 26 chars).
 */
export function ibanGecerli(iban: string, trZorunlu = false): boolean {
  const s = (iban ?? '').replace(/\s+/g, '').toUpperCase()
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(s)) return false
  if (trZorunlu && !(s.startsWith('TR') && s.length === 26)) return false
  const rearranged = s.slice(4) + s.slice(0, 4)
  let remainder = 0
  for (const ch of rearranged) {
    const code = ch >= 'A' && ch <= 'Z' ? (ch.charCodeAt(0) - 55).toString() : ch
    for (const digit of code) {
      remainder = (remainder * 10 + Number(digit)) % 97
    }
  }
  return remainder === 1
}

/**
 * Normalise a Turkish plate: strip spaces/hyphens, upper-case to ASCII (no Turkish diacritics in
 * plates). `34 abc 123` → `34ABC123`.
 */
export function plakaNormalize(plaka: string): string {
  return (plaka ?? '')
    .replace(/[\s-]+/g, '')
    .toUpperCase()
    // Turkish uppercase of 'i' would yield 'İ'; plates are ASCII, so fold back.
    .replace(/İ/g, 'I')
    .replace(/[^A-Z0-9]/g, '')
}

/**
 * Plate format: province code 01–81, then 1–3 letters, then 2–4 digits
 * (e.g. 34ABC123, 06A1234, 01AB12). Validates the normalised form.
 */
export function plakaGecerli(plaka: string): boolean {
  const p = plakaNormalize(plaka)
  const m = p.match(/^(\d{2})([A-Z]{1,3})(\d{2,4})$/)
  if (!m) return false
  const il = Number(m[1])
  return il >= 1 && il <= 81
}
