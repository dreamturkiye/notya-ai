import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Fraunces, Outfit } from "next/font/google";
// NOTYA-DEMO-01: /demo shares the doktor landing's visual system (fonts, tokens, compiled utilities,
// `doktor-lp` scope) so it reads as part of the same site. Listed in tailwind.doktor.config.js `content`.
import "../doktor/utilities.css";
import "../doktor/landing.css";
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

// SEO-2026-11: canonical + Open Graph via the shared helper.
export const metadata: Metadata = sayfaMetadata(SABIT_META.demo);

export default function DemoLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`doktor-lp ${fraunces.variable} ${outfit.variable}`}>
      {children}
      <ZiyaretSayaci />
    </div>
  );
}
