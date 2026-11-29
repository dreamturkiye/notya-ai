import type { Metadata } from "next";
import type { ReactNode } from "react";

// SEO-2026-11: the sign-up form is a conversion page, not a search landing page (also disallowed in robots.txt).
export const metadata: Metadata = { title: "Ücretsiz Deneme Kaydı | Notya", robots: { index: false, follow: false } };

export default function KayitLayout({ children }: { children: ReactNode }) {
  return children;
}
