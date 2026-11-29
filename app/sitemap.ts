/**
 * NOTYA-DOKTOR-SEO-01 / SEO-2026-11 — sitemap.xml of the Türkiye deployment (main). Lists only real, public,
 * INDEXABLE pages — never dashboard, API, patient-portal or token routes, and never a noindex page (articles waiting
 * for a doctor's review stay out until the review is recorded). "/" is left out: it is a 307 redirect to /doktor.
 * lastmod is a fixed content date, not the build time (a lastmod that changes on every deploy is noise).
 */
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/doktor";
import { siteHaritasiSayfalari } from "@/lib/pazarlama/siteHaritasi";

export default function sitemap(): MetadataRoute.Sitemap {
  return siteHaritasiSayfalari().map(({ yol, oncelik, sıklık, tarih }) => ({
    url: `${SITE_URL}${yol}`,
    lastModified: tarih,
    changeFrequency: sıklık,
    priority: oncelik,
  }));
}
