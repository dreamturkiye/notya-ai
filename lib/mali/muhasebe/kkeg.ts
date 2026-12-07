/**
 * Erguvan / mali vertical — binek otomobil gider kısıtlaması (KKEG). Spec §15.3.
 *
 * Basis: GVK 40/1-5, KVK 11/1-b (7194 sayılı Kanun; 311 Seri No.lu GVK Genel Tebliği). The
 * deductible part of a passenger-car expense (fuel, service, insurance, toll, parking, …) is at
 * most 70%; **30% is KKEG** (kanunen kabul edilmeyen gider). Confirmed by Kaan 2026-12-06: the
 * 30% rate applies from 01.01.2020. Rates are **date-ranged in a table, never hard-coded in
 * logic** — add a new row when the law changes, past documents keep their period's rate.
 *
 * The rate is applied to BOTH the matrah and the KDV portion (the KDV on the KKEG part is itself
 * non-deductible — Bursa VDB özelgesi 25.11.2025, KDVK 30/d; general-tebliğ confirmation is still
 * open, OPEN-COMMITMENTS). All money is integer kuruş.
 */
import { roundKurus, subtractKurus } from '@/lib/accounting/ledger/money'

/** Rate in basis points (3000 = %30). */
export interface KkegRate {
  kategori: 'binek_otomobil_gideri'
  oranBp: number
  validFrom: string // ISO yyyy-mm-dd, inclusive
  validTo: string | null // exclusive, or null = open
  dayanak: string
}

/** Date-ranged KKEG rate table (koda gömülmez — düzenleme değişince satır eklenir). */
export const KKEG_RATES: readonly KkegRate[] = [
  {
    kategori: 'binek_otomobil_gideri',
    oranBp: 3000,
    validFrom: '2020-01-01',
    validTo: null,
    dayanak: 'GVK 40/1-5, KVK 11/1-b (7194 s.K.); 311 Seri No.lu GVK Genel Tebliği',
  },
]

/** The binek-araç KKEG rate (bp) effective on `tarih` (ISO date); 0 if none applies. */
export function kkegOraniGetir(tarih: string): number {
  const t = (tarih ?? '').slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return 0
  for (const r of KKEG_RATES) {
    if (t >= r.validFrom && (r.validTo === null || t < r.validTo)) return r.oranBp
  }
  return 0
}

export interface KkegHesap {
  oranBp: number
  kkegMatrahKurus: number
  kkegKdvKurus: number
  indirilebilirMatrahKurus: number
  indirilebilirKdvKurus: number
}

/** Split a passenger-car expense into deductible vs KKEG parts at the period's rate. */
export function kkegHesapla(matrahKurus: number, kdvKurus: number, oranBp: number): KkegHesap {
  const kkegMatrahKurus = roundKurus((matrahKurus * oranBp) / 10000)
  const kkegKdvKurus = roundKurus((kdvKurus * oranBp) / 10000)
  return {
    oranBp,
    kkegMatrahKurus,
    kkegKdvKurus,
    indirilebilirMatrahKurus: subtractKurus(matrahKurus, kkegMatrahKurus),
    indirilebilirKdvKurus: subtractKurus(kdvKurus, kkegKdvKurus),
  }
}

/**
 * Find a registered binek plate inside invoice free text (spec §15.3).
 * - Only registered plates are searched (a random number on the invoice is not a plate).
 * - Plate parts may be separated by spaces or hyphens on the invoice.
 * - A match that is part of a longer word or number does NOT count (token boundary).
 * Returns the normalised registered plate(s) found.
 */
export function faturadaBinekPlakaBul(metin: string, kayitliPlakalar: string[]): string[] {
  const hay = (metin ?? '').toUpperCase().replace(/İ/g, 'I')
  const bulunan: string[] = []
  for (const raw of kayitliPlakalar) {
    const parts = normalizePlakaParts(raw)
    if (!parts) continue
    // Allow optional spaces/hyphens between the three canonical parts.
    const pat = parts.map((p) => escapeRegex(p)).join('[\\s-]*')
    // Boundary: not preceded/followed by an alphanumeric (so it is a whole token).
    const re = new RegExp(`(^|[^A-Z0-9])${pat}([^A-Z0-9]|$)`)
    if (re.test(hay) && !bulunan.includes(parts.join(''))) bulunan.push(parts.join(''))
  }
  return bulunan
}

function normalizePlakaParts(plaka: string): [string, string, string] | null {
  const p = (plaka ?? '').replace(/[\s-]+/g, '').toUpperCase().replace(/İ/g, 'I')
  const m = p.match(/^(\d{2})([A-Z]{1,3})(\d{2,4})$/)
  return m ? [m[1], m[2], m[3]] : null
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
