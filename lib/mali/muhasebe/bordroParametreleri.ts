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
 * NOT-YET-VERIFIED for 2026 (carried from the prior in-repo values, flagged — confirm before relying):
 *   - Kıdem tazminatı tavanı (changes every 6 months with the memur maaş katsayısı).
 *   - Engellilik indirimi aylık tutarları.
 *   Both are marked `dogrulandi:false` and listed in docs/OPEN-COMMITMENTS.md (MALI-BORDRO-PARAM-01).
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
  kidemTazminatiTavan: number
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
    kidemTazminatiTavan: 64948.77, // NOT verified for 2026 — confirm (6-aylık değişir)
    engellilikIndirimi: { 1: 6900, 2: 4000, 3: 3000 }, // NOT verified for 2026 — confirm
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
      kidemTavan: { deger: '64.948,77', dogrulandi: false, kaynak: 'Önceki dönem değeri — 2026 resmî tutar doğrulanmalı' },
      engellilik: { deger: '6900/4000/3000', dogrulandi: false, kaynak: 'Önceki dönem değeri — 2026 resmî tutar doğrulanmalı' },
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

/** Values still awaiting 2026 official confirmation (for the UI "doğrulanacak" badge + the report). */
export function dogrulanmamisParametreler(p: BordroParametreSeti = bordroParametreleri()): string[] {
  return Object.entries(p.kaynak).filter(([, v]) => !v.dogrulandi).map(([k, v]) => `${k}: ${v.kaynak}`)
}
