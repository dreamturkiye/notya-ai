import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Fraunces, Outfit } from "next/font/google";
import "./utilities.css";
import "./landing.css";
import { SABIT_META } from "@/lib/pazarlama/anaSayfa";
import { sayfaMetadata } from "@/lib/pazarlama/site";
import ZiyaretSayaci from '@/components/ziyaret/ZiyaretSayaci'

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

// NOTYA-DOKTOR-SEO-01 / SEO-2026-11: canonical, Open Graph, Twitter Card and robots via the shared marketing helper.
// No hreflang (see lib/seo/doktor.ts header: the country pairs were one-sided). og:image is the shared
// /og-notya.png (app/og-notya.png/route.tsx), the same card on every marketing page.
export const metadata: Metadata = sayfaMetadata(SABIT_META.doktor);

export default function DoktorLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`doktor-lp ${fraunces.variable} ${outfit.variable}`}>
      {children}
      <ZiyaretSayaci />
    </div>
  );
}
