/**
 * NOTYA-DOKTOR-SEO-01 — head tags and structured data for the Turkish /doktor landing page (main).
 * Facts only: operator Notya LLC (Baltimore, MD, US), contact kaan@notya.io. No fabricated numbers, no ratings,
 * no reviews (no AggregateRating / Review schema — standing rule, Kaan 2026-11-29).
 *
 * SEO-2026-11 (Kaan, 2026-11-29):
 * - title / description without "yapay zekâ" (brand line "Notya | Hekimlerin Akıllı Meslektaşı"), brand at the end;
 * - hreflang to the six country homes REMOVED: the country builds' lib/ulke/seo/siteler.ts has no Türkiye entry, so
 *   the pairs were one-sided (Google ignores non-reciprocal hreflang), the country homes are not translations of
 *   /doktor, and four of the six sites are frozen. Canonical only;
 * - SoftwareApplication offers come from the real price table (components/doktor-landing/content.ts).
 */
import { INDIVIDUAL_PLANS } from "@/components/doktor-landing/content";

export const SITE_URL = "https://www.notya.io";
export const DOKTOR_URL = `${SITE_URL}/doktor`;

export const DOKTOR_TITLE = "Hekimlerin Akıllı Meslektaşı: Muayene Notu Hazır | Notya";
export const DOKTOR_DESCRIPTION =
  "Notya muayeneyi dinler, muayene notunu Türkçe yazar; reçete, rapor ve takip taslaklarını hazırlar. 30 branş, 10 özel branş, hasta portalı. Hekim onaylı.";

const OPERATOR = { ad: "Notya LLC", sehir: "Baltimore", bolge: "MD", ulke: "US", eposta: "kaan@notya.io" } as const;

/**
 * Public profiles of the brand (schema.org sameAs). Empty for now: the YouTube handle contains "AI" and the standing
 * rule keeps "AI" out of schema and URLs — add the channel's /channel/UC… URL (no handle) once Kaan sends the
 * channel ID, plus LinkedIn / Instagram URLs (docs/OPEN-COMMITMENTS.md SEO-2026-11-SAHIP).
 */
const SAME_AS: readonly string[] = [];

/** "2.490" → 2490; plans without a number ("Fiyat alın") are not offers. */
function fiyat(metin: string): number | null {
  const n = Number(metin.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function doktorTeklifleri(): Record<string, unknown>[] {
  return INDIVIDUAL_PLANS.flatMap((p) => {
    const tutar = fiyat(p.price);
    if (tutar == null) return [];
    return [
      {
        "@type": "Offer",
        name: p.name,
        price: String(tutar),
        priceCurrency: "TRY",
        url: `${SITE_URL}${p.href}`,
        priceSpecification: { "@type": "UnitPriceSpecification", price: String(tutar), priceCurrency: "TRY", unitText: "ay", billingDuration: "P1M" },
      },
    ];
  });
}

/** Organization + WebSite + SoftwareApplication, matching the country builds' schema shape and facts. */
export function doktorYapisalVeri(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#org`,
        name: "Notya",
        legalName: OPERATOR.ad,
        url: SITE_URL,
        logo: `${SITE_URL}/icon-512.png`,
        slogan: "Hekimlerin Akıllı Meslektaşı",
        email: OPERATOR.eposta,
        ...(SAME_AS.length ? { sameAs: [...SAME_AS] } : {}),
        address: { "@type": "PostalAddress", addressLocality: OPERATOR.sehir, addressRegion: OPERATOR.bolge, addressCountry: OPERATOR.ulke },
        contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: OPERATOR.eposta, availableLanguage: ["tr"] },
      },
      { "@type": "WebSite", "@id": `${SITE_URL}/#site`, url: SITE_URL, name: "Notya", inLanguage: "tr", publisher: { "@id": `${SITE_URL}/#org` } },
      {
        "@type": "SoftwareApplication",
        "@id": `${DOKTOR_URL}#app`,
        name: "Notya",
        description: DOKTOR_DESCRIPTION,
        url: DOKTOR_URL,
        applicationCategory: "MedicalApplication",
        applicationSubCategory: "BusinessApplication",
        operatingSystem: "Web",
        inLanguage: "tr",
        provider: { "@id": `${SITE_URL}/#org` },
        offers: doktorTeklifleri(),
      },
    ],
  };
}
