"use client";

import { useState } from "react";
import { CONVO_SCENES, type ChartScene } from "./content";
import { cn } from "./cn";
import { MedicalChart } from "./chart";

/**
 * Content-driven conversation demo (one shared component for doktor + other verticals — görünüm paritesi).
 * The chart itself is already scene-driven; this adds the left column copy and the scene set as props,
 * defaulting to the doctor content so the /doktor page is unchanged.
 */
export type ConversationIcerik = {
  eyebrow: string;
  title: string;
  titleItalic: string;
  lede: string;
  bullets: readonly string[];
  scenes: ChartScene[];
  note: string;
  tablistLabel: string;
};

export const DOKTOR_CONVERSATION: ConversationIcerik = {
  eyebrow: "01 — Konuşma",
  title: "İki meslektaş",
  titleItalic: "gibi konuşun.",
  lede: "Bir kez dokunun, Ayşe dinlemeye başlar. Araya girdiğinizde susar. Tuşa basmanız gerekmez.",
  bullets: ["Gerçek zamanlı Türkçe yazıya döküm", "Muayene notu, seans biter bitmez"],
  scenes: CONVO_SCENES,
  note: "Bu seanslar kurgusal örneklerdir. Gerçek klinikte her cümle hekimin onayına bağlıdır.",
  tablistLabel: "Örnek seanslar",
};

export function Conversation({ c = DOKTOR_CONVERSATION }: { c?: ConversationIcerik } = {}) {
  const [active, setActive] = useState(0);
  const scene = c.scenes[active] ?? c.scenes[0];

  return (
    <section id="konusma" className="relative bg-paper py-20 sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="font-outfit text-xs uppercase tracking-[0.22em] text-ink-muted">{c.eyebrow}</p>
          <h2 className="mt-4 font-display text-display font-medium leading-display tracking-display">
            {c.title}
            <span className="block italic font-normal text-pine">{c.titleItalic}</span>
          </h2>
          <p className="mt-6 max-w-md font-outfit text-lede font-light leading-relaxed text-ink-2">
            {c.lede}
          </p>
          <ul className="mt-8 flex flex-col gap-3 font-outfit text-sm text-ink-2">
            {c.bullets.map((b) => (
              <li key={b} className="flex items-center gap-3">
                <span className="inline-block size-1.5 bg-pine" aria-hidden="true" />
                {b}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label={c.tablistLabel}>
            {c.scenes.map((item, i) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active === i}
                onClick={() => setActive(i)}
                className={cn(
                  "h-10 cursor-pointer rounded-full px-4 font-outfit text-sm transition-colors duration-150",
                  active === i ? "bg-pine text-cream" : "bg-paper-2 text-ink-2 hover:bg-cream",
                )}
              >
                {item.meta}
              </button>
            ))}
          </div>
          <MedicalChart key={scene.id} scene={scene} />
          <p className="mt-4 max-w-md font-outfit text-sm leading-relaxed text-ink-muted">
            {c.note}
          </p>
        </div>
      </div>
    </section>
  );
}
