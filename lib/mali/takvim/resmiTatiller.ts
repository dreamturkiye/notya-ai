/**
 * MALI-TAKVIM-01 — Türkiye resmî tatilleri (static, honest, in-repo). NO external fetch.
 *
 * The secular/national holidays are fixed-date and certain. The religious holidays (Ramazan/Kurban
 * Bayramı) are astronomical — the dates below follow the commonly published 2026 calendar but MUST be
 * confirmed against Diyanet / the official calendar before anyone relies on them, so each religious
 * entry is marked `tahmini: true` and the UI labels it "(teyit edilmeli)". This mirrors the honesty
 * rule in beyanTakvimiEngine (no invented data). Türkiye only. Extend per year as needed.
 */

export interface ResmiTatil {
  tarih: string          // yyyy-mm-dd
  ad: string
  /** half day (arefe öğleden sonra) vs. full day. */
  tip: 'tam' | 'yarim'
  /** true for religious holidays whose exact date must be confirmed with Diyanet. */
  tahmini?: boolean
}

/** 2026 — national holidays are certain; Bayram dates are the published estimate (teyit edilmeli). */
export const RESMI_TATILLER_2026: ResmiTatil[] = [
  { tarih: '2026-01-01', ad: 'Yılbaşı', tip: 'tam' },
  // Ramazan Bayramı (tahmini — Diyanet teyidi gerek)
  { tarih: '2026-03-19', ad: 'Ramazan Bayramı Arefesi', tip: 'yarim', tahmini: true },
  { tarih: '2026-03-20', ad: 'Ramazan Bayramı 1. Gün', tip: 'tam', tahmini: true },
  { tarih: '2026-03-21', ad: 'Ramazan Bayramı 2. Gün', tip: 'tam', tahmini: true },
  { tarih: '2026-03-22', ad: 'Ramazan Bayramı 3. Gün', tip: 'tam', tahmini: true },
  { tarih: '2026-04-23', ad: 'Ulusal Egemenlik ve Çocuk Bayramı', tip: 'tam' },
  { tarih: '2026-05-01', ad: 'Emek ve Dayanışma Günü', tip: 'tam' },
  { tarih: '2026-05-19', ad: "Atatürk'ü Anma, Gençlik ve Spor Bayramı", tip: 'tam' },
  // Kurban Bayramı (tahmini — Diyanet teyidi gerek)
  { tarih: '2026-05-26', ad: 'Kurban Bayramı Arefesi', tip: 'yarim', tahmini: true },
  { tarih: '2026-05-27', ad: 'Kurban Bayramı 1. Gün', tip: 'tam', tahmini: true },
  { tarih: '2026-05-28', ad: 'Kurban Bayramı 2. Gün', tip: 'tam', tahmini: true },
  { tarih: '2026-05-29', ad: 'Kurban Bayramı 3. Gün', tip: 'tam', tahmini: true },
  { tarih: '2026-05-30', ad: 'Kurban Bayramı 4. Gün', tip: 'tam', tahmini: true },
  { tarih: '2026-07-15', ad: 'Demokrasi ve Millî Birlik Günü', tip: 'tam' },
  { tarih: '2026-08-30', ad: 'Zafer Bayramı', tip: 'tam' },
  { tarih: '2026-10-28', ad: 'Cumhuriyet Bayramı Arefesi', tip: 'yarim' },
  { tarih: '2026-10-29', ad: 'Cumhuriyet Bayramı', tip: 'tam' },
]

const HEPSI: ResmiTatil[] = [...RESMI_TATILLER_2026]

/** Holidays overlapping [baslangic, bitis] (yyyy-mm-dd inclusive). */
export function resmiTatiller(baslangic: string, bitis: string): ResmiTatil[] {
  const b = baslangic.slice(0, 10), s = bitis.slice(0, 10)
  return HEPSI.filter((t) => t.tarih >= b && t.tarih <= s).sort((a, c) => a.tarih.localeCompare(c.tarih))
}

export function resmiTatilMi(tarih: string): ResmiTatil | null {
  const t = tarih.slice(0, 10)
  return HEPSI.find((x) => x.tarih === t) ?? null
}
