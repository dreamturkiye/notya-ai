/**
 * MALI-ORNEK-01 — Notya Mali "Örnek Müşteri" (sample client) — client-safe constants + detection.
 *
 * This module has NO Node-only imports, so it is safe to import from client components (the Müşteriler
 * page badge) as well as from server code. The deterministic id derivation lives in `kimlik.ts`
 * (server-only, uses node:crypto) and the row generator in `veri.ts`.
 *
 * HONESTY (honesty rule): the örnek müşteri is 100% FICTIONAL — a lookalike/invented company name, a
 * clearly-test VKN, invented people/addresses, and `.example` contact data. It is labelled "Örnek"
 * in its name, carries a sentinel marker in `notlar`, and is fully removable. No real company, VKN,
 * brand or number is ever used. Türkiye only (the mali vertical does not exist in the country builds).
 */

/** Sentinel written at the start of the örnek müşteri's `notlar`, so any surface can detect it without
 *  needing the müşavir id. Also used to tag every removable child row's free-text where one exists. */
export const ORNEK_SENTINEL = '[ÖRNEK-VERİ]'

/** The örnek müşteri's display identity (all fictional). */
export const ORNEK_SIRKET_ADI = 'Örnek Lojistik ve Ticaret Ltd. Şti.'
/** Clearly-test VKN — sequential, obviously fake; never a real vergi numarası. */
export const ORNEK_VKN = '0000000001'
export const ORNEK_VERGI_DAIRESI = 'Örnek (Test) Vergi Dairesi'
export const ORNEK_YETKILI = 'Deniz Aydın (örnek yetkili)'
export const ORNEK_TELEFON = '0850 000 00 00'
export const ORNEK_EMAIL = 'ornek@ornek-lojistik.example'
export const ORNEK_ADRES = 'Örnek Mah. Test Cad. No: 1, Şişli / İstanbul'
export const ORNEK_FAALIYET = 'Lojistik, nakliye ve ticaret (örnek veri)'
export const ORNEK_SIRKET_TURU = 'limited'

/** Short badge label the UI shows on the örnek müşteri card. */
export const ORNEK_ROZET = 'Örnek'

/**
 * Client-safe detection: is this müşteri row the sample one? Checks the `notlar` sentinel first
 * (exact, survives a name edit) and falls back to the name marker. Does NOT need the müşavir id, so
 * it works in the browser. Server code that has the müşavir id should prefer an exact id match via
 * `ornekMusteriId` in `kimlik.ts`.
 */
export function ornekMusteriMiGorunum(m: { notlar?: string | null; sirket_adi?: string | null } | null | undefined): boolean {
  if (!m) return false
  const notlar = String(m.notlar || '')
  if (notlar.includes(ORNEK_SENTINEL)) return true
  const ad = String(m.sirket_adi || '')
  return ad.includes('Örnek') && /ltd|şti|limited/i.test(ad)
}
