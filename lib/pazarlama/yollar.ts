/**
 * SEO-2026-11 — every public marketing route of the Türkiye site in one list: the sitemap (app/sitemap.ts), the visit
 * counter's allow-list (lib/ziyaret/ziyaret.ts) and the tests read it, so a new page cannot be forgotten in one of them.
 */
import { BRANS_SAYFALARI, BRANSLAR_HUB } from "./branslar";
import { OZELLIK_SAYFALARI, OZELLIKLER_HUB } from "./ozellikler";
import { REHBER_HUB, REHBER_YAZILARI, rehberDizinlenir } from "./rehber";

export type PazarlamaYolu = {
  yol: string;
  /** false → noindex page, left out of the sitemap. */
  dizine: boolean;
  oncelik: number;
  siklik: "weekly" | "monthly" | "yearly";
};

export const VIDEOLAR_YOLU = "/videolar";

export function pazarlamaYollari(): PazarlamaYolu[] {
  const rehberDizinde = REHBER_YAZILARI.some(rehberDizinlenir);
  return [
    { yol: BRANSLAR_HUB.yol, dizine: true, oncelik: 0.8, siklik: "monthly" },
    ...BRANS_SAYFALARI.map((b) => ({ yol: `/branslar/${b.slug}`, dizine: true, oncelik: b.derin ? 0.8 : 0.6, siklik: "monthly" as const })),
    { yol: OZELLIKLER_HUB.yol, dizine: true, oncelik: 0.7, siklik: "monthly" },
    ...OZELLIK_SAYFALARI.map((o) => ({ yol: `/ozellikler/${o.slug}`, dizine: true, oncelik: 0.7, siklik: "monthly" as const })),
    // The hub is indexable only once at least one article has a recorded doctor review (otherwise it lists noindex pages only).
    { yol: REHBER_HUB.yol, dizine: rehberDizinde, oncelik: 0.6, siklik: "weekly" },
    ...REHBER_YAZILARI.map((r) => ({ yol: `/rehber/${r.slug}`, dizine: rehberDizinlenir(r), oncelik: 0.6, siklik: "monthly" as const })),
    { yol: VIDEOLAR_YOLU, dizine: true, oncelik: 0.5, siklik: "monthly" },
  ];
}

/** Route paths only (for the visit counter). */
export const PAZARLAMA_YOLLARI: readonly string[] = pazarlamaYollari().map((y) => y.yol);
