/**
 * Notya Mali — "müşavire kazandırılan zaman" model. Pure.
 *
 * Every magic-trio surface must show, concretely, how much time the müşavir saves. These are the
 * per-document manual-handling estimates behind that number. They are clearly-labelled ESTIMATES
 * (an average SMMM office's manual data entry + voucher time), not measured values — the UI always
 * prints "tahmini". Change a constant here, never invent a figure at a call site.
 */

/** Minutes a human müşavir/stajyer spends handling ONE document of each kind by hand (estimate). */
export const MANUEL_DAKIKA: Record<string, number> = {
  z_raporu: 8, // read the close, split KDV by rate, key the sales voucher
  kagit_fatura: 4, // read the slip, pick the account, key the purchase voucher
  gider: 4,
  efatura: 3, // mostly structured, still needs the account + voucher
  banka: 6, // classify + reconcile a statement's lines against documents
  puantaj: 6,
  kira: 5,
  diger_belge: 2,
}

/** Minutes the müşavir saves when Derya auto-processes `adet` documents of `tur`. */
export function dakikaKazanci(tur: string, adet: number): number {
  const birim = MANUEL_DAKIKA[tur] ?? MANUEL_DAKIKA.diger_belge
  return Math.max(0, Math.round(birim * adet))
}

export interface ZamanKalemi {
  tur: string
  adet: number
  dakika: number
}

export interface ZamanKazanci {
  kalemler: ZamanKalemi[]
  toplamDakika: number
  /** "2 saat 15 dk" style Turkish label. */
  etiket: string
}

/** Aggregate time saved across a batch of auto-processed documents, grouped by type. */
export function toplamKazanc(belgeler: { tur: string; otomatik: boolean }[]): ZamanKazanci {
  const sayac: Record<string, number> = {}
  for (const b of belgeler) {
    if (!b.otomatik) continue
    sayac[b.tur] = (sayac[b.tur] ?? 0) + 1
  }
  const kalemler: ZamanKalemi[] = Object.entries(sayac).map(([tur, adet]) => ({ tur, adet, dakika: dakikaKazanci(tur, adet) }))
  const toplamDakika = kalemler.reduce((a, k) => a + k.dakika, 0)
  return { kalemler, toplamDakika, etiket: dakikaEtiket(toplamDakika) }
}

/** Turkish "X saat Y dk" / "Y dk" label for a minute count. */
export function dakikaEtiket(dakika: number): string {
  if (dakika <= 0) return '0 dk'
  const saat = Math.floor(dakika / 60)
  const dk = dakika % 60
  if (saat === 0) return `${dk} dk`
  if (dk === 0) return `${saat} saat`
  return `${saat} saat ${dk} dk`
}
