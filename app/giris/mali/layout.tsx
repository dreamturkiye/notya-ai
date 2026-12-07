import type { Metadata } from "next";
import type { ReactNode } from "react";

/**
 * NOTYA-MALI-BASLIK-01 (2026-12-07) — the sign-in route is SHARED between the doctor app and the mali
 * (müşavir) vertical, so the generic /giris chrome used to show the DOCTOR favicon (app/icon.png) and
 * a doctor-flavoured title even on the mali entry. This per-segment layout makes the /giris/mali tab
 * context-aware: the Notya Mali favicon + the mali title, so a müşavir landing on the login page sees
 * mali branding, not the doctor's. Still noindex/nofollow like the rest of /giris. Türkiye only.
 *
 * NOTYA-MALI-BASLIK-02 (2026-12-07) — the shared /giris chrome also left og:image + og:description to
 * the ROOT (doctor) metadata, so a WhatsApp/social share of notya.io/giris/mali previewed with the
 * doctor heart logo and the "muayene … hekim onaylı" doctor copy. Add the Notya Mali OG image +
 * description + twitter card here (same card as the /mali landing) so the mali login link previews as
 * mali everywhere it is shared.
 */
const MALI_OG_ACIKLAMA =
  "Notya Mali: Z raporunu, fişi ve faturayı okur, yevmiye taslağını çıkarır, banka ekstresini mutabık kılar. Beyan takvimi, bordro, MASAK ve mevzuat tek yerde. Her işlem müşavir onaylı.";

export const metadata: Metadata = {
  title: "Notya Mali | Mali Müşavir Asistanı",
  description: MALI_OG_ACIKLAMA,
  icons: { icon: "/mali/icon.png", shortcut: "/mali/favicon-32.png", apple: "/mali/apple-touch-icon.png" },
  robots: { index: false, follow: false },
  openGraph: {
    title: "Notya Mali | Mali Müşavir Asistanı",
    description: MALI_OG_ACIKLAMA,
    type: "website",
    locale: "tr_TR",
    siteName: "Notya Mali",
    images: [{ url: "/mali/notya-mali-og.png", width: 1200, height: 630, alt: "Notya Mali" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Notya Mali | Mali Müşavir Asistanı",
    description: MALI_OG_ACIKLAMA,
    images: ["/mali/notya-mali-og.png"],
  },
};

export default function MaliGirisLayout({ children }: { children: ReactNode }) {
  return children;
}
