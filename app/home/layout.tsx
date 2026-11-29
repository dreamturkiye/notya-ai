import type { Metadata } from "next";
import type { ReactNode } from "react";

// SEO-2026-11: /home is the legacy multi-vertical page ("/" redirects to /doktor). Reachable, not indexed, so it does
// not compete with /doktor as a duplicate front page.
export const metadata: Metadata = { title: "Notya", robots: { index: false, follow: true } };

export default function HomeLayout({ children }: { children: ReactNode }) {
  return children;
}
