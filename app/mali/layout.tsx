import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Fraunces, Outfit } from "next/font/google";
import "../doktor/utilities.css";
import "../doktor/landing.css";
import { sayfaMetadata } from "@/lib/pazarlama/site";
import ZiyaretSayaci from "@/components/ziyaret/ZiyaretSayaci";

const fraunces = Fraunces({
  subsets: ["latin", "latin-ext"],
  variable: "--font-fraunces",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin", "latin-ext"],
  variable: "--font-outfit-face",
  display: "swap",
});

// NOTYA-MALI-GORUNUM-01 (2026-12-06): /mali now shares the Türkiye landing design, fonts, compiled utilities and the
// `doktor-lp` scope with /doktor, /demo and /notya-klinik — one look (görünüm paritesi). Kept noindex/follow: the
// financial-advisor vertical stays outside Notya's current public SEO scope (doktor + Notya Klinik) so it does not
// compete with the physician pages for notya.io's relevance (the same reason the old template was noindex).
// NOTYA-MALI-LOGO-01: mali-specific favicon / app icon (the Notya Mali mark) and OpenGraph/Twitter image.
const temelMeta = sayfaMetadata({
  baslik: "Mali Müşavirin Akıllı Meslektaşı | Notya",
  aciklama:
    "Notya mali müşavir: beyan takvimini takip eder, KDV özeti ve bordro hesaplar, belgeleri sınıflar, müşteri sorularını yanıtlar. VUK, KDV, GVK ve SGK mevzuatına özel. Her işlem müşavir onaylı.",
  yol: "/mali",
  dizine: false,
});

export const metadata: Metadata = {
  ...temelMeta,
  icons: { icon: "/mali/icon.png", shortcut: "/mali/favicon-32.png", apple: "/mali/apple-touch-icon.png" },
  openGraph: {
    ...(temelMeta.openGraph ?? {}),
    images: [{ url: "/mali/notya-mali-og.png", width: 1200, height: 630, alt: "Notya Mali" }],
  },
  twitter: { ...(temelMeta.twitter ?? {}), images: ["/mali/notya-mali-og.png"] },
};

export default function MaliLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`doktor-lp ${fraunces.variable} ${outfit.variable}`}>
      {children}
      <ZiyaretSayaci />
    </div>
  );
}
