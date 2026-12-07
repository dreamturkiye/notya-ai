"use client";

import { useEffect, useState } from "react";
import { DEMO, LINKS, NAV } from "./content";
import { demoBaglantisi } from "@/lib/demo/demoBaglantisi";
import { cn } from "./cn";
import { Button } from "./button";
import { ArrowUpRight, IconClose, IconMenu } from "./icons";

/**
 * `home` prefixes the logo's anchor when the nav sits on a page other than the landing (/demo and the
 * SEO-2026-11 marketing pages pass "/doktor"). `demoGizle`: on /demo itself the bar does not link to the
 * page it is on. `c` carries the nav items and auth links so the SAME bar serves every vertical (doktor
 * default, mali injects its own) — görünüm paritesi, never a fork.
 */
export type NavItem = { href: string; label: string; index: string };
export type NavIcerik = {
  items: readonly NavItem[];
  loginHref: string;
  loginLabel: string;
  signupHref: string;
  signupLabel: string;
  /** Longer label used in the mobile menu; falls back to signupLabel. */
  signupLabelMobile?: string;
  /** Show the "Demo planla" button (still gated by the Cal.com link). Doctor only; off for other verticals. */
  demo?: boolean;
  /** Logo mark image beside the wordmark (default "/notya-mark.png"); a vertical injects its own. */
  markSrc?: string;
  /** Wordmark text beside the mark (default "notya"); a vertical injects its own. */
  wordmark?: string;
  /** Accessible name of the logo link (default "Notya ana sayfa"). */
  logoAria?: string;
};

export const DOKTOR_NAV: NavIcerik = {
  items: NAV,
  loginHref: LINKS.login,
  loginLabel: "Giriş",
  signupHref: LINKS.signup,
  signupLabel: "15 gün ücretsiz",
  signupLabelMobile: "15 gün ücretsiz başlayın",
  demo: true,
};

export function SiteNav({
  home = "",
  demoGizle = false,
  c = DOKTOR_NAV,
}: { home?: string; demoGizle?: boolean; c?: NavIcerik } = {}) {
  const demoAcik = !demoGizle && c.demo !== false && demoBaglantisi() !== null;
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-40 bg-paper/92 text-ink transition-shadow duration-300",
          scrolled || open ? "shadow-border" : "",
        )}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <a href={`${home}#top`} className="flex items-center gap-2 font-display text-2xl italic leading-none tracking-tight" aria-label={c.logoAria ?? "Notya ana sayfa"}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.markSrc ?? "/notya-mark.png"} alt="" className="h-8 w-auto" />
            {c.wordmark ?? "notya"}
          </a>
          <nav className="hidden items-center gap-7 lg:flex" aria-label="Bölümler">
            {c.items.map((item) => (
              <a key={item.href} href={item.href} className="group flex items-baseline gap-2 text-sm font-outfit">
                <span className="font-outfit text-xs uppercase tracking-widest text-ink-muted">
                  {item.index}
                </span>
                <span className="border-b border-transparent transition-colors group-hover:border-pine">
                  {item.label}
                </span>
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <a href={c.loginHref} className="hidden font-outfit text-sm text-ink-2 hover:text-ink lg:inline">
              {c.loginLabel}
            </a>
            {demoAcik ? (
              <Button href={LINKS.demo} variant="blue" size="sm">
                {DEMO.cta}
              </Button>
            ) : null}
            <Button href={c.signupHref} variant="pine" size="sm" className="hidden sm:inline-flex">
              {c.signupLabel}
              <ArrowUpRight className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="lg:hidden"
              aria-expanded={open}
              aria-label={open ? "Menüyü kapat" : "Menüyü aç"}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <IconClose className="size-5" /> : <IconMenu className="size-5" />}
            </Button>
          </div>
        </div>
      </header>

      {open ? (
        <div className="fixed inset-0 z-30 bg-paper pt-20 text-ink lg:hidden">
          <nav className="flex flex-col gap-1 px-6 py-8" aria-label="Mobil menü">
            {c.items.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex items-baseline justify-between border-b border-line py-4"
              >
                <span className="font-display text-3xl italic">{item.label}</span>
                <span className="font-outfit text-xs tracking-widest text-ink-muted">{item.index}</span>
              </a>
            ))}
            <div className="mt-8 flex flex-col gap-3">
              <Button href={c.signupHref} size="lg">
                {c.signupLabelMobile ?? c.signupLabel}
              </Button>
              {demoAcik ? (
                <Button href={LINKS.demo} variant="blue" size="lg">
                  {DEMO.cta}
                </Button>
              ) : null}
              <Button href={c.loginHref} variant="outline" size="lg">
                {c.loginLabel}
              </Button>
            </div>
          </nav>
        </div>
      ) : null}
    </>
  );
}
