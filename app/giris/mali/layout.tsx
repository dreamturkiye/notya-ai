import type { Metadata } from "next";
import type { ReactNode } from "react";

/**
 * NOTYA-MALI-BASLIK-01 (2026-12-07) — the sign-in route is SHARED between the doctor app and the mali
 * (müşavir) vertical, so the generic /giris chrome used to show the DOCTOR favicon (app/icon.png) and
 * a doctor-flavoured title even on the mali entry. This per-segment layout makes the /giris/mali tab
 * context-aware: the Notya Mali favicon + the mali title, so a müşavir landing on the login page sees
 * mali branding, not the doctor's. Still noindex/nofollow like the rest of /giris. Türkiye only.
 */
export const metadata: Metadata = {
  title: "Notya Mali | Mali Müşavir Asistanı",
  icons: { icon: "/mali/icon.png", shortcut: "/mali/favicon-32.png", apple: "/mali/apple-touch-icon.png" },
  robots: { index: false, follow: false },
};

export default function MaliGirisLayout({ children }: { children: ReactNode }) {
  return children;
}
