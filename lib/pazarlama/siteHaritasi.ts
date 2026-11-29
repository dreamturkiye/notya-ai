/**
 * SEO-2026-11 — the sitemap's page list (app/sitemap.ts renders it; tests check every URL resolves to a real page).
 * Only real, public, INDEXABLE pages; lastmod is a fixed content date, not the build time.
 */
import type { MetadataRoute } from "next";
import { ICERIK_GUNCELLEME } from "./site";
import { pazarlamaYollari } from "./yollar";

export type SiteHaritasiSayfasi = { yol: string; oncelik: number; sıklık: NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>; tarih: string };

/** Last change to the legal pages (git log, 2026-11-10). */
const YASAL_TARIH = "2026-11-10";

const SABIT: SiteHaritasiSayfasi[] = [
  { yol: "/doktor", oncelik: 1, sıklık: "weekly", tarih: ICERIK_GUNCELLEME },
  { yol: "/notya-klinik", oncelik: 0.9, sıklık: "weekly", tarih: ICERIK_GUNCELLEME },
  { yol: "/demo", oncelik: 0.6, sıklık: "monthly", tarih: ICERIK_GUNCELLEME },
  { yol: "/kvkk", oncelik: 0.3, sıklık: "yearly", tarih: YASAL_TARIH },
  { yol: "/gizlilik", oncelik: 0.3, sıklık: "yearly", tarih: YASAL_TARIH },
  { yol: "/kullanim-kosullari", oncelik: 0.3, sıklık: "yearly", tarih: YASAL_TARIH },
  { yol: "/veri-isleme", oncelik: 0.3, sıklık: "yearly", tarih: YASAL_TARIH },
  { yol: "/cerez-politikasi", oncelik: 0.3, sıklık: "yearly", tarih: YASAL_TARIH },
  { yol: "/klinik-karar-destegi", oncelik: 0.3, sıklık: "yearly", tarih: YASAL_TARIH },
  { yol: "/iade-ve-iptal", oncelik: 0.3, sıklık: "yearly", tarih: YASAL_TARIH },
  { yol: "/telif-hakki", oncelik: 0.3, sıklık: "yearly", tarih: YASAL_TARIH },
  { yol: "/yasal", oncelik: 0.3, sıklık: "yearly", tarih: YASAL_TARIH },
];

export function siteHaritasiSayfalari(): SiteHaritasiSayfasi[] {
  const icerik = pazarlamaYollari()
    .filter((y) => y.dizine)
    .map((y) => ({ yol: y.yol, oncelik: y.oncelik, sıklık: y.siklik, tarih: ICERIK_GUNCELLEME }));
  return [...SABIT, ...icerik];
}

