import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Sora, IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./mali-landing.css";
import { sayfaMetadata } from "@/lib/pazarlama/site";
import ZiyaretSayaci from "@/components/ziyaret/ZiyaretSayaci";

/**
 * NOTYA-MALI-LANDING-2026 — the /mali vertical is its OWN brand (Notya Mali, navy + teal) with its own
 * landing design, loaded through the `.ml-lp` scope + `mali-landing.css`. It no longer borrows the
 * doctor landing's fonts or CSS — so nothing here can touch /doktor, and /doktor touches nothing here.
 * Fonts: Sora (display), IBM Plex Sans (body), IBM Plex Mono (ledger figures / labels). latin-ext covers
 * Turkish (ç ğ ı İ ö ş ü). Kept noindex/follow — the mali vertical stays outside Notya's public SEO scope.
 */
const sora = Sora({ subsets: ["latin", "latin-ext"], variable: "--font-sora", display: "swap", weight: ["400", "500", "600", "700"] });
const plex = IBM_Plex_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-plex", display: "swap", weight: ["400", "500", "600"] });
const plexMono = IBM_Plex_Mono({ subsets: ["latin", "latin-ext"], variable: "--font-plex-mono", display: "swap", weight: ["400", "500"] });

const temelMeta = sayfaMetadata({
  baslik: "Mali Müşavirin Yapay Zekâ Meslektaşı | Notya Mali",
  aciklama:
    "Notya Mali: Z raporunu, fişi ve faturayı okur, yevmiye taslağını çıkarır, banka ekstresini mutabık kılar. Beyan takvimi, bordro, MASAK ve mevzuat tek yerde. VUK, KDV, GVK ve SGK mevzuatına özel. Her işlem müşavir onaylı.",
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
    <div className={`ml-lp ${sora.variable} ${plex.variable} ${plexMono.variable}`}>
      {children}
      <ZiyaretSayaci />
    </div>
  );
}
