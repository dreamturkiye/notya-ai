/**
 * SEO-2026-11 — shared head-tag helpers for every public marketing page of the Türkiye site (main).
 *
 * Standing marketing rules (Kaan, 2026-11-20 / 2026-11-29), enforced by lib/pazarlama/pazarlama.test.ts:
 * - no "AI" / "yapay zekâ" / "YZ" anywhere in public titles, descriptions, alt text, schema or URLs;
 * - "muayene notu", never "SOAP";
 * - brand at the END of the title ("… | Notya"), title ≤ 60 characters, description 140–155 characters;
 * - one canonical URL per page on https://www.notya.io (the apex 308-redirects to www).
 *
 * hreflang: deliberately NOT emitted on these pages. The country builds (release/*) do not list a Türkiye
 * alternate in lib/ulke/seo/siteler.ts, so any tr ↔ en-AU / uz-Latn pair would be one-sided (Google
 * ignores non-reciprocal hreflang) and the country homes are not translations of these pages.
 */
import type { Metadata } from "next";
import { SITE_URL } from "@/lib/seo/doktor";

export { SITE_URL };

export const MARKA = "Notya";
export const MARKA_SATIRI = "Notya | Hekimlerin Akıllı Meslektaşı";
export const MARKA_SLOGANI = "Hekimlerin Akıllı Meslektaşı";

/** One fixed date per content release — a sitemap lastmod that changes on every build is noise to crawlers. */
export const ICERIK_GUNCELLEME = "2026-11-29";

/** Shared social preview (app/og-notya.png/route.tsx, generated once at build time). */
export const OG_GORSEL = { url: `${SITE_URL}/og-notya.png`, width: 1200, height: 630, alt: MARKA_SATIRI } as const;

export const BASLIK_UST_SINIR = 60;
export const ACIKLAMA_ALT_SINIR = 140;
export const ACIKLAMA_UST_SINIR = 155;

export function mutlak(yol: string): string {
  return `${SITE_URL}${yol === "/" ? "" : yol}`;
}

export type SayfaMetaGirdisi = {
  /** Full title, brand included at the end ("… | Notya"). */
  baslik: string;
  aciklama: string;
  yol: string;
  /** Articles waiting for a doctor's review ship noindex (see lib/pazarlama/rehber.ts). */
  dizine?: boolean;
  tur?: "website" | "article";
};

/** Metadata for one marketing page: canonical, Open Graph, Twitter card, robots. */
export function sayfaMetadata({ baslik, aciklama, yol, dizine = true, tur = "website" }: SayfaMetaGirdisi): Metadata {
  const url = mutlak(yol);
  return {
    metadataBase: new URL(SITE_URL),
    title: { absolute: baslik },
    description: aciklama,
    alternates: { canonical: url },
    openGraph: {
      type: tur,
      url,
      siteName: MARKA,
      title: baslik,
      description: aciklama,
      locale: "tr_TR",
      images: [OG_GORSEL],
    },
    twitter: { card: "summary_large_image", title: baslik, description: aciklama, images: [OG_GORSEL.url] },
    robots: dizine ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export type Kirinti = { ad: string; yol: string };

/** BreadcrumbList JSON-LD — always starts at the home page (/doktor, which "/" redirects to). */
export function kirintiYapisalVeri(kirintilar: Kirinti[]): Record<string, unknown> {
  const tum: Kirinti[] = [{ ad: "Ana sayfa", yol: "/doktor" }, ...kirintilar];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: tum.map((k, i) => ({ "@type": "ListItem", position: i + 1, name: k.ad, item: mutlak(k.yol) })),
  };
}

export type SssMaddesi = { soru: string; cevap: string };

/** FAQPage JSON-LD — only for pages that show the same questions on the page (Google's rule). */
export function sssYapisalVeri(sss: readonly SssMaddesi[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: sss.map((m) => ({ "@type": "Question", name: m.soru, acceptedAnswer: { "@type": "Answer", text: m.cevap } })),
  };
}
