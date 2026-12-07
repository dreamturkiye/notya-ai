"use client";

import { useState } from "react";
import { LEARNING } from "./content";
import { cn } from "./cn";
import { TypeCard } from "./feature";

/**
 * Content-driven "it learns you" section (one shared component for doktor + other verticals). The image
 * cell is optional: a vertical with no suitable photo renders nothing there and the copy stands alone,
 * same grid and classes. Defaults to the doctor content so /doktor is unchanged.
 */
export type LearningKart = { label: string; prompt: string; reply: string };
export type LearningIcerik = {
  eyebrow: string;
  title: string;
  titleItalic: string;
  lede: string;
  firstTab: string;
  tenthTab: string;
  first: LearningKart;
  tenth: LearningKart;
  tenthNote: string;
  gorsel?: { src: string; alt: string; caption: string };
  /** Shown in the media cell when a vertical has no photo (same design language). */
  kart?: { label: string; rows: readonly { k: string; v?: string; mark?: string }[]; note?: string };
};

export const DOKTOR_LEARNING: LearningIcerik = {
  eyebrow: "08 — Öğrenme",
  title: "On seans sonra",
  titleItalic: "yıllardır birliktesiniz.",
  lede: "Tercihlerinizi hatırlar; aynı şeyi ikinci kez söyletmez. Meslektaş gibi davranır.",
  firstTab: "1. seans",
  tenthTab: "10. seans",
  first: LEARNING.first,
  tenth: LEARNING.tenth,
  tenthNote: "Sormadınız. O hatırladı.",
  gorsel: {
    src: "/landing/desk-notes.jpg",
    alt: "Sabah ışığında bir hekim masası: muayene notları, cep defteri, stetoskop ve kalem",
    caption: "Seans notları · görsel referans",
  },
};

export function Learning({ c = DOKTOR_LEARNING }: { c?: LearningIcerik } = {}) {
  const [tenth, setTenth] = useState(true);
  const card = tenth ? c.tenth : c.first;

  return (
    <section id="ogrenme" className="bg-paper-2 py-20 sm:py-28">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:gap-16">
        {c.gorsel ? (
          <div className="relative">
            <img src={c.gorsel.src} alt={c.gorsel.alt} className="aspect-[3/2] w-full rounded-xl object-cover" />
            <p className="mt-3 font-outfit text-xs uppercase tracking-[0.18em] text-ink-muted">{c.gorsel.caption}</p>
          </div>
        ) : c.kart ? (
          <div className="min-w-0">
            <TypeCard label={c.kart.label} rows={c.kart.rows} note={c.kart.note} />
          </div>
        ) : null}

        <div>
          <p className="font-outfit text-xs uppercase tracking-[0.22em] text-ink-muted">{c.eyebrow}</p>
          <h2 className="mt-4 font-display text-display font-medium leading-display tracking-display">
            {c.title}
            <span className="block italic font-normal text-pine">{c.titleItalic}</span>
          </h2>
          <p className="mt-6 max-w-md font-outfit text-lede font-light leading-relaxed text-ink-2">
            {c.lede}
          </p>

          <div className="mt-8 inline-flex rounded-full bg-cream p-1 shadow-border" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={!tenth}
              onClick={() => setTenth(false)}
              className={cn(
                "h-10 cursor-pointer rounded-full px-5 font-outfit text-sm",
                !tenth ? "bg-ink text-cream" : "text-ink-2",
              )}
            >
              {c.firstTab}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tenth}
              onClick={() => setTenth(true)}
              className={cn(
                "h-10 cursor-pointer rounded-full px-5 font-outfit text-sm",
                tenth ? "bg-ink text-cream" : "text-ink-2",
              )}
            >
              {c.tenthTab}
            </button>
          </div>

          <article className="mt-6 rounded-xl bg-cream p-6 shadow-border">
            <p className="font-outfit text-xs uppercase tracking-[0.18em] text-ink-muted">{card.label}</p>
            <p className="mt-4 text-right font-display text-xl italic leading-snug">“{card.prompt}”</p>
            <p className="mt-5 max-w-md border-l-2 border-pine pl-4 font-display text-lg leading-snug text-pine">
              {card.reply}
            </p>
            {tenth ? (
              <p className="mt-4 font-outfit text-sm text-ink-muted">{c.tenthNote}</p>
            ) : null}
          </article>
        </div>
      </div>
    </section>
  );
}
