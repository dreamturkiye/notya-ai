/**
 * SEO-2026-11 — doctor testimonials for the public site. EMPTY on purpose.
 *
 * Standing rule (Kaan, 2026-11-29): no fabricated testimonials, reviews, ratings, case studies or usage numbers,
 * and no AggregateRating / Review schema. An entry may be added only when ALL of these are true:
 *  - the words are the doctor's own (written or approved verbatim by the doctor);
 *  - the doctor gave written consent to publish them with the name / title / city shown (keep the consent
 *    message or form; `onayKaydi` says where it is filed);
 *  - `onayTarihi` is the date of that consent.
 * The <HekimGorusleri /> section renders nothing while this list is empty, and the test suite rejects entries
 * without consent fields. Collecting them waits on Kaan (docs/OPEN-COMMITMENTS.md SEO-2026-11-REFERANS).
 */
export type HekimGorusu = {
  /** The doctor's own words, verbatim. */
  metin: string;
  /** As the doctor agreed to be shown, e.g. "Uzm. Dr. Ad Soyad". */
  ad: string;
  /** Branş as the doctor agreed, e.g. "Pediatri". */
  brans: string;
  sehir?: string;
  /** Date the doctor's written consent to publish was received, YYYY-MM-DD. */
  onayTarihi: string;
  /** Where the consent is filed (e-mail thread, signed form) — internal, never rendered. */
  onayKaydi: string;
};

export const HEKIM_GORUSLERI: readonly HekimGorusu[] = [];

/** Only consented entries are ever shown. */
export function yayinlanabilirGorusler(liste: readonly HekimGorusu[] = HEKIM_GORUSLERI): HekimGorusu[] {
  return liste.filter((g) => g.metin.trim() && g.ad.trim() && /^\d{4}-\d{2}-\d{2}$/.test(g.onayTarihi) && g.onayKaydi.trim());
}
