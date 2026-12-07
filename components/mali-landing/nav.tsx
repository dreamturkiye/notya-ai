"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import type { MaliNavIcerik } from "@/lib/mali/landingIcerik";
import { Arrow } from "./icons";

/**
 * NOTYA-MALI-LANDING-2026 — the mali landing's own top bar. Transparent over the navy hero, then a
 * frosted paper bar once scrolled. Entirely scoped to `.ml-lp`; shares nothing with the doctor nav.
 */
export function MaliNav({ c }: { c: MaliNavIcerik }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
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

  const dark = !scrolled && !open; // light text over the hero until scrolled

  return (
    <header className={`ml-nav ${scrolled || open ? "ml-nav--scrolled" : ""}`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <a href="#top" className="flex items-center gap-2.5" aria-label={c.logoAria}>
          <Image src={c.markSrc} alt="" width={32} height={32} className="h-8 w-8" priority />
          <span
            className="ml-disp text-lg"
            style={{ color: dark ? "var(--on-navy)" : "var(--ink)", letterSpacing: "-0.01em" }}
          >
            {c.wordmark}
          </span>
        </a>

        <nav className="hidden items-center gap-8 lg:flex" aria-label="Bölümler">
          {c.bolumler.map((b) => (
            <a
              key={b.href}
              href={b.href}
              className="ml-navlink"
              style={dark ? { color: "var(--on-navy-dim)" } : undefined}
            >
              {b.etiket}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <a
            href={c.giris.href}
            className="hidden text-sm lg:inline"
            style={{ color: dark ? "var(--on-navy-dim)" : "var(--ink-2)" }}
          >
            {c.giris.etiket}
          </a>
          <a href={c.kayit.href} className={`ml-btn ml-btn--sm ${dark ? "ml-btn--light" : "ml-btn--teal"} hidden sm:inline-flex`}>
            {c.kayit.etiket}
            <Arrow className="h-4 w-4" />
          </a>
          <button
            type="button"
            className="ml-btn ml-btn--sm ml-btn--ghost lg:hidden"
            style={dark ? { borderColor: "var(--line-navy)", color: "var(--on-navy)" } : undefined}
            aria-expanded={open}
            aria-label={open ? "Menüyü kapat" : "Menüyü aç"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "Kapat" : "Menü"}
          </button>
        </div>
      </div>

      {open ? (
        <div className="ml-sec-paper fixed inset-0 top-16 z-40 px-6 py-6 lg:hidden" style={{ minHeight: "100dvh" }}>
          <nav className="flex flex-col" aria-label="Mobil menü">
            {c.bolumler.map((b) => (
              <a
                key={b.href}
                href={b.href}
                onClick={() => setOpen(false)}
                className="ml-disp ml-hairline flex items-center justify-between py-4 text-2xl"
              >
                {b.etiket}
                <Arrow className="h-5 w-5 ml-c-teal" />
              </a>
            ))}
            <div className="mt-6 flex flex-col gap-3">
              <a href={c.kayit.href} className="ml-btn ml-btn--teal">
                {c.kayit.etiket}
              </a>
              <a href={c.giris.href} className="ml-btn ml-btn--ghost">
                {c.giris.etiket}
              </a>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
