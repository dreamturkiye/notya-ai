import type { Metadata } from "next";
import type { ReactNode } from "react";

// SEO-2026-11: sign-in pages are not search landing pages (also disallowed in robots.txt).
export const metadata: Metadata = { title: "Giriş | Notya", robots: { index: false, follow: false } };

export default function GirisLayout({ children }: { children: ReactNode }) {
  return children;
}
