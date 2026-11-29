import type { ReactNode } from "react";
import { Fraunces, Outfit } from "next/font/google";
// SEO-2026-11 — the public content pages (/branslar, /ozellikler, /rehber, /videolar) share the doktor landing's visual
// system: same fonts, same compiled utilities and `doktor-lp` scope (one look). Listed in tailwind.doktor.config.js.
import "../doktor/utilities.css";
import "../doktor/landing.css";
import ZiyaretSayaci from "@/components/ziyaret/ZiyaretSayaci";

const fraunces = Fraunces({ subsets: ["latin", "latin-ext"], variable: "--font-fraunces", display: "swap" });
const outfit = Outfit({ subsets: ["latin", "latin-ext"], variable: "--font-outfit-face", display: "swap" });

export default function PazarlamaLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`doktor-lp ${fraunces.variable} ${outfit.variable}`}>
      {children}
      <ZiyaretSayaci />
    </div>
  );
}
