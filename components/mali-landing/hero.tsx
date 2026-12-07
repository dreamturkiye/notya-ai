import type { CSSProperties } from "react";
import type { MaliHeroIcerik } from "@/lib/mali/landingIcerik";
import { Arrow } from "./icons";

/** stagger helper: a one-shot load delay as a typed CSS custom property. */
const d = (ms: number, extra: CSSProperties = {}): CSSProperties => ({ ...extra, "--d": `${ms}ms` } as CSSProperties);

/**
 * NOTYA-MALI-LANDING-2026 — hero. The one orchestrated motion moment of the page: a Z-raporu slip is
 * "read" by a teal scan sweep, then a balanced double-entry voucher (Borç = Alacak) stamps in row by
 * row and the estimated time saved settles. Pure CSS, plays once, fully disabled under reduced-motion
 * (every element stays visible). This is the "sihirli üçlü" made literal — the accountant's own material.
 */
export function MaliHero({ c }: { c: MaliHeroIcerik }) {
  const g = c.gosterim;
  return (
    <section id="top" className="ml-sec-navy-deep relative">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-16 pt-28 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-24 lg:pt-32">
        {/* copy */}
        <div className="min-w-0">
          <p className="ml-marker ml-seq" style={d(0)}>
            {c.rozet}
          </p>
          <h1 className="ml-disp ml-h1 ml-seq mt-6 ml-c-onnavy" style={d(80)}>
            {c.baslik1}{" "}
            <span className="ml-underline-wrap">
              {c.baslikVurgu}
              <svg className="ml-underline" viewBox="0 0 220 12" preserveAspectRatio="none" aria-hidden="true">
                <path d="M2 8c46-6 150-7 216-3" fill="none" stroke="var(--teal)" strokeWidth="4" strokeLinecap="round" />
              </svg>
            </span>{" "}
            {c.baslik2}
          </h1>
          <p className="ml-lede ml-seq mt-7 ml-c-dim" style={d(160, { maxWidth: "34rem" })}>
            {c.lede}
          </p>
          <div className="ml-seq mt-9 flex flex-col gap-3 sm:flex-row sm:items-center" style={d(240)}>
            <a href={c.birincil.href} className="ml-btn ml-btn--teal">
              {c.birincil.etiket}
              <Arrow className="h-4 w-4" />
            </a>
            <a href={c.ikincil.href} className="ml-btn ml-btn--light">
              {c.ikincil.etiket}
            </a>
          </div>
          <p className="ml-mono ml-seq mt-6 ml-c-dim" style={d(320, { fontSize: "0.78rem" })}>
            {c.guvenNotu}
          </p>
        </div>

        {/* belge → fiş demo */}
        <div className="ml-demo ml-seq min-w-0" style={d(200)}>
          <div className="mb-3 flex items-center justify-between">
            <span className="ml-chip ml-chip--hazir">
              <span className="ml-dot" />
              {g.taramaEtiket}
            </span>
            <span className="ml-mono ml-c-dim" style={{ fontSize: "0.68rem" }}>
              {g.ornekNotu}
            </span>
          </div>

          <div className="grid gap-5">
            {/* slip */}
            <div className="ml-slip">
              <div className="flex items-baseline justify-between">
                <span className="ml-mono" style={{ fontSize: "0.8rem", letterSpacing: "0.08em" }}>
                  {g.belgeBaslik}
                </span>
                <span className="ml-mono" style={{ fontSize: "0.68rem", opacity: 0.6 }}>
                  {g.belgeAltBaslik}
                </span>
              </div>
              <div className="mt-3 flex flex-col gap-1.5">
                {g.belgeSatirlar.map((s) => (
                  <div key={s.ad} className="flex items-baseline justify-between gap-4" style={{ fontSize: "0.86rem" }}>
                    <span>{s.ad}</span>
                    <span className="ml-mono">{s.tutar} ₺</span>
                  </div>
                ))}
              </div>
              <div className="ml-scanline" />
            </div>

            {/* connector */}
            <div className="flex items-center justify-center" aria-hidden="true">
              <svg width="24" height="22" viewBox="0 0 24 22" fill="none" stroke="var(--teal-bright)" strokeWidth="1.6">
                <path d="M12 2v14M6 11l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            {/* voucher */}
            <div className="ml-voucher">
              <div className="ml-vrow ml-c-dim" style={{ fontSize: "0.68rem", letterSpacing: "0.04em" }}>
                <span className="ml-mono">Hs.</span>
                <span className="ml-disp" style={{ fontWeight: 600 }}>
                  {g.fisBaslik}
                </span>
                <span className="ml-mono text-right">Borç</span>
                <span className="ml-mono text-right">Alacak</span>
              </div>
              {g.fisSatirlar.map((r, i) => (
                <div key={r.hesap} className="ml-vrow ml-stamp ml-c-onnavy" style={d(900 + i * 150, { fontSize: "0.86rem" })}>
                  <span className="ml-mono" style={{ color: "var(--teal-bright)" }}>
                    {r.hesap}
                  </span>
                  <span>{r.ad}</span>
                  <span className="ml-mono text-right">{r.borc ?? "—"}</span>
                  <span className="ml-mono text-right">{r.alacak ?? "—"}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="ml-hairline-navy mt-4 flex items-end justify-between gap-4 pt-4">
            <div>
              <div className="ml-disp ml-mono" style={{ fontSize: "1.7rem", lineHeight: 1, color: "var(--teal-bright)" }}>
                {g.kazancDeger}
              </div>
              <div className="ml-small ml-c-dim mt-1">{g.kazancEtiket}</div>
            </div>
            <span className="ml-chip ml-chip--hazir">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                <path d="m5 12 4 4 10-10" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {g.dengeEtiket}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
