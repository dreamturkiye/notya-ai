import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Fraunces, Outfit } from "next/font/google";
// NOTYA-DENE-01: /dene shares the doktor landing's visual system (fonts, tokens, compiled utilities,
// `doktor-lp` scope) so it reads as part of the same site — exactly like /demo.
import "../doktor/utilities.css";
import "../doktor/landing.css";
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

// NOTYA-DENE-01: the hands-on sample is a conversion/experience page, indexable so a cold hekim can land
// on it from search or an ad. No patient data of any kind is shown — everything is clearly-labelled Örnek.
export const metadata: Metadata = {
  title: "Notya'yı deneyin — Örnek muayene | Notya",
  description:
    "Kayıt olmadan deneyin: örnek bir muayenede Akıllı Meslektaşınız Ayşe Kaya'nın Muayene Notu taslağını nasıl hazırladığını adım adım görün. Tamamı örnek; gerçek hasta verisi yoktur.",
  alternates: { canonical: "https://notya.io/dene" },
  openGraph: {
    title: "Notya'yı deneyin — Örnek muayene",
    description:
      "Kayıt olmadan, örnek bir muayenede Muayene Notu taslağının nasıl hazırlandığını görün.",
    url: "https://notya.io/dene",
    type: "website",
  },
};

export default function DeneLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`doktor-lp ${fraunces.variable} ${outfit.variable}`}>
      {children}
      <ZiyaretSayaci />
    </div>
  );
}
