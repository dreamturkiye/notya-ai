/**
 * Notya Mali — bordro / SGK yasal parametre kütüğü (dated + cited). Area #6.
 *
 * "Don't ship in-repo guesses as 10/10." Every value here carries its source and whether it has been
 * verified against an official/authoritative 2026 publication. Rates/limits are **date-ranged** — add
 * a new period block when the law changes; past periods keep their own values (a bordro for 2025 must
 * use 2025 figures). Money is plain TRY (payroll amounts), not kuruş.
 *
 * VERIFIED 2026 (checked 2026-12-06):
 *   - Asgari ücret brüt 33.030,00 / net 28.075,50 — alomaliye.com "2026 Yılı Asgari Ücreti" (2025-12-23),
 *     T.C. ÇSGB asgari ücret sayfası.
 *   - SPEK (SGK prime esas kazanç) taban 33.030,00 / tavan 297.270,00 (aylık) — KPMG "Pratik Bilgiler /
 *     SGK Taban-Tavan (2026)"; İSMMMO 2026-2 genelge özeti.
 *   - Ücret gelir vergisi tarifesi 2026: %15→190.000, %20→400.000, %27→1.500.000, %35→5.300.000, üzeri
 *     %40 — PwC "Gelir Vergisi Tarifesi" (2026, ücret sütunu); 31.12.2025 tarihli Resmî Gazete (GVGT).
 *   - Engellilik indirimi 2026 (aylık): 1. derece 12.000 / 2. derece 7.000 / 3. derece 3.000 — PwC
 *     "Engellilik İndirimi Tutarları", GVGT Seri No 332; alomaliye (2026-01-11).
 *   - Kıdem tazminatı tavanı (6-aylık): 01.01–30.06.2026 = 64.948,77; 01.07–31.12.2026 = 73.729,87 —
 *     PwC "Kıdem Tazminatı Tavanı" (Hazine ve Maliye 06.01.2026 genelgesi); alomaliye (2026-07-06, 2. dönem).
 * All 2026 values above are VERIFIED (checked 2026-12-06) and cited; none is a guess.
 */

export interface BordroParametreSeti {
  gecerliBaslangic: string // ISO, inclusive
  gecerliBitis: string | null // ISO exclusive, or null = open
  asgariUcretBrut: number
  asgariUcretNet: number
  sgkTaban: number
  sgkTavan: number
  sgkIsciOran: number
  sgkIsverenOran: number
  issizlikIsciOran: number
  issizlikIsverenOran: number
  damgaVergisiOran: number
  /** 5510 5-puanlık (imalat/genel) işveren teşviki sonrası SGK işveren oranı (bilgi amaçlı). */
  sgkIsverenTesvik5Puan: number
  /** Current/default severance ceiling; use `kidemTavani(tarih)` for the exact 6-month period. */
  kidemTazminatiTavan: number
  /** Date-ranged severance ceilings (changes every 6 months with the memur maaş katsayısı). */
  kidemTazminatiTavanlari: { bas: string; bit: string | null; tutar: number }[]
  engellilikIndirimi: Record<1 | 2 | 3, number>
  /** Ücret geliri vergi tarifesi: her dilimin üst sınırı + oranı. */
  gelirVergisiDilimleri: { ust: number; oran: number }[]
  /** Per-field provenance so the UI/report can show what is verified vs pending. */
  kaynak: Record<string, { deger: string; dogrulandi: boolean; kaynak: string }>
}

/** Date-ranged parameter blocks, newest first is fine; lookup scans for the matching period. */
export const BORDRO_PARAMETRELERI: readonly BordroParametreSeti[] = [
  {
    gecerliBaslangic: '2026-01-01',
    gecerliBitis: '2027-01-01',
    asgariUcretBrut: 33030,
    asgariUcretNet: 28075.5,
    sgkTaban: 33030,
    sgkTavan: 297270,
    sgkIsciOran: 0.14, // MYÖ 9% + GSS 5%
    sgkIsverenOran: 0.2075, // MYÖ 11% + GSS 7,5% + kısa vadeli 2,25%
    issizlikIsciOran: 0.01,
    issizlikIsverenOran: 0.02,
    damgaVergisiOran: 0.00759, // binde 7,59
    sgkIsverenTesvik5Puan: 0.1575, // 5510 5 puan (MYÖ 11→6) → 15,75% SGK işveren
    kidemTazminatiTavan: 73729.87, // current = 2. dönem 2026 (01.07–31.12.2026)
    kidemTazminatiTavanlari: [
      { bas: '2026-01-01', bit: '2026-07-01', tutar: 64948.77 },
      { bas: '2026-07-01', bit: '2027-01-01', tutar: 73729.87 },
    ],
    engellilikIndirimi: { 1: 12000, 2: 7000, 3: 3000 }, // GVGT 332, aylık
    gelirVergisiDilimleri: [
      { ust: 190000, oran: 0.15 },
      { ust: 400000, oran: 0.2 },
      { ust: 1500000, oran: 0.27 },
      { ust: 5300000, oran: 0.35 },
      { ust: Infinity, oran: 0.4 },
    ],
    kaynak: {
      asgariUcret: { deger: 'brüt 33.030 / net 28.075,50', dogrulandi: true, kaynak: 'alomaliye.com 2026 Yılı Asgari Ücreti (2025-12-23); ÇSGB' },
      spek: { deger: 'taban 33.030 / tavan 297.270', dogrulandi: true, kaynak: 'KPMG Pratik Bilgiler SGK Taban-Tavan 2026; İSMMMO 2026-2' },
      gelirVergisi: { deger: '190k/400k/1.5M/5.3M (ücret)', dogrulandi: true, kaynak: 'PwC Gelir Vergisi Tarifesi 2026; 31.12.2025 RG' },
      kidemTavan: { deger: '64.948,77 (1.dönem) / 73.729,87 (2.dönem)', dogrulandi: true, kaynak: 'PwC Kıdem Tazminatı Tavanı (06.01.2026 genelgesi); alomaliye 2. dönem (2026-07-06)' },
      engellilik: { deger: '12.000 / 7.000 / 3.000 (aylık)', dogrulandi: true, kaynak: 'PwC Engellilik İndirimi; GVGT Seri No 332; alomaliye 2026-01-11' },
    },
  },
]

/** The parameter set in force on `tarih` (ISO). Falls back to the newest block. */
export function bordroParametreleri(tarih?: string): BordroParametreSeti {
  const t = (tarih ?? new Date().toISOString()).slice(0, 10)
  for (const p of BORDRO_PARAMETRELERI) {
    if (t >= p.gecerliBaslangic && (p.gecerliBitis === null || t < p.gecerliBitis)) return p
  }
  return BORDRO_PARAMETRELERI[0]
}

/** The exact severance ceiling for the 6-month period covering `tarih` (falls back to the default). */
export function kidemTavani(tarih?: string, p: BordroParametreSeti = bordroParametreleri(tarih)): number {
  const t = (tarih ?? new Date().toISOString()).slice(0, 10)
  for (const k of p.kidemTazminatiTavanlari) {
    if (t >= k.bas && (k.bit === null || t < k.bit)) return k.tutar
  }
  return p.kidemTazminatiTavan
}

/** Values still awaiting 2026 official confirmation (for the UI "doğrulanacak" badge + the report). */
export function dogrulanmamisParametreler(p: BordroParametreSeti = bordroParametreleri()): string[] {
  return Object.entries(p.kaynak).filter(([, v]) => !v.dogrulandi).map(([k, v]) => `${k}: ${v.kaynak}`)
}
