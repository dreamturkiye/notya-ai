import { LINKS, HERO, HERO_STRIP, DEMO } from "./content";
import { demoBaglantisi } from "@/lib/demo/demoBaglantisi";
import { Button } from "./button";
import { ArrowUpRight } from "./icons";
import { TypeCard } from "./feature";

/**
 * NOTYA-LANDING-2026-10 — the landing hero. Content-driven so the same component renders the doktor
 * page (default) and the mali vertical (injected finance copy): one shared component, never a fork
 * (görünüm paritesi). The right cell is a photo (`gorsel`) or, when a vertical has no suitable photo,
 * the page's own typographic card (`kart`) — same design system either way.
 */
export type HeroGorsel = { src: string; alt: string; caption: string };
export type HeroKart = { label: string; rows: readonly { k: string; v?: string; mark?: string }[]; note?: string };
export type HeroIcerik = {
  eyebrow: string;
  title: string;
  titleItalic: string;
  lede: string;
  birincil: { label: string; href: string };
  ikincil: { label: string; href: string };
  strip: readonly string[];
  gorsel?: HeroGorsel;
  kart?: HeroKart;
  /** Show the "Demo planla" button (still gated by the Cal.com link). Doctor only; off for other verticals. */
  demo?: boolean;
};

export const DOKTOR_HERO: HeroIcerik = {
  eyebrow: HERO.eyebrow,
  title: HERO.title,
  titleItalic: HERO.titleItalic,
  lede: HERO.lede,
  birincil: { label: "Ücretsiz başlayın", href: LINKS.signup },
  ikincil: { label: "Muayeneyi izleyin", href: "#konusma" },
  strip: HERO_STRIP,
  gorsel: {
    src: "/landing/hero-clinic.jpg",
    alt: "Gün ışığında özel bir muayenehane: muayene yatağı, stetoskop, tansiyon aleti ve diplomalar",
    caption: "Muayenehane · görsel referans",
  },
  demo: true,
};

export function Hero({ c = DOKTOR_HERO }: { c?: HeroIcerik } = {}) {
  const demoAcik = c.demo !== false && demoBaglantisi() !== null;
  return (
    <section id="top" className="relative bg-paper">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-10 pt-24 sm:px-8 lg:grid-cols-2 lg:gap-14 lg:pb-14 lg:pt-28">
        <div className="min-w-0">
          <p className="dl-reveal flex items-center gap-3 font-outfit text-xs uppercase tracking-[0.28em] text-ink-muted">
            <span className="inline-block size-1.5 bg-pine" aria-hidden="true" />
            {c.eyebrow}
          </p>
          <h1 className="dl-reveal mt-5 font-display text-hero font-medium leading-hero tracking-hero">
            {c.title}
            <span className="mt-1 block italic font-normal text-pine">{c.titleItalic}</span>
          </h1>
          <p className="dl-reveal mt-6 max-w-md font-outfit text-lede font-light leading-relaxed text-ink-2">
            {c.lede}
          </p>
          <div className="dl-reveal mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Button href={c.birincil.href} variant="pine" size="lg" className="w-full sm:w-auto">
              {c.birincil.label}
              <ArrowUpRight className="size-4" />
            </Button>
            <Button href={c.ikincil.href} variant="outline" size="lg" className="w-full sm:w-auto">
              {c.ikincil.label}
            </Button>
            {demoAcik ? (
              <Button href={LINKS.demo} variant="blue" size="lg" className="w-full sm:w-auto">
                {DEMO.cta}
              </Button>
            ) : null}
          </div>
        </div>

        {c.gorsel ? (
          <figure className="order-first min-w-0 lg:order-none">
            <img
              src={c.gorsel.src}
              alt={c.gorsel.alt}
              className="aspect-[16/10] w-full rounded-xl object-cover object-center lg:aspect-[5/4]"
            />
            <figcaption className="mt-3 flex items-center justify-between gap-4 font-outfit text-xs uppercase tracking-[0.18em] text-ink-muted">
              <span>{c.gorsel.caption}</span>
            </figcaption>
          </figure>
        ) : c.kart ? (
          <div className="order-first min-w-0 lg:order-none">
            <TypeCard label={c.kart.label} rows={c.kart.rows} note={c.kart.note} />
          </div>
        ) : null}
      </div>

      <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-8 border-t border-line px-5 py-8 sm:grid-cols-4 sm:px-8">
        {c.strip.map((item) => (
          <li key={item} className="font-display text-lg italic leading-snug text-ink">
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
