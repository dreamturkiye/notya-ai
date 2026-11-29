import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Fraunces, Outfit } from "next/font/google";
// NOTYA-KLINIK-01: /notya-klinik intentionally shares the doktor landing's visual system — same fonts,
// same tokens, same scope class — so the two pages read as one brand. The `doktor-lp` class is a
// style scope, not a semantic claim; renaming it product-wide is not worth the churn.
// Route group (vitrin) keeps this chrome on the public landing only. Kurulum and takvim live in
// (masa) and must not inherit doktor-lp.
import "../../doktor/utilities.css";
import "../../doktor/landing.css";
import { sayfaMetadata } from "@/lib/pazarlama/site";
import { SABIT_META } from "@/lib/pazarlama/anaSayfa";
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

// SEO-2026-11: canonical + Open Graph via the shared helper; title ≤ 60 with the brand at the end.
export const metadata: Metadata = sayfaMetadata(SABIT_META.notyaKlinik);

export default function KlinikVitrinLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`doktor-lp ${fraunces.variable} ${outfit.variable}`}>
      {children}
      <ZiyaretSayaci />
    </div>
  );
}
