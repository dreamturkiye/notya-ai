import { PROOF } from "./content";
import { TypeCard } from "./feature";

/**
 * Content-driven safety-net section (one shared component for doktor + other verticals). Image optional;
 * a vertical with no photo passes a `kart` (same design language). Defaults to the doctor content.
 */
export type SafetyIcerik = {
  eyebrow: string;
  title: string;
  titleItalic: string;
  quote: string;
  footer: string;
  proof: readonly { k: string; v: string }[];
  gorsel?: { src: string; alt: string; caption: string };
  kart?: { label: string; rows: readonly { k: string; v?: string; mark?: string }[]; note?: string };
};

export const DOKTOR_SAFETY: SafetyIcerik = {
  eyebrow: "09 — Güvenlik ağı",
  title: "Elli hasta, yorgun bir gün —",
  titleItalic: "güvenlik ağı hep açık.",
  quote:
    "“Doktor, bir saniye — bu doz yetişkin dozudur. Kılavuza göre bu kiloda en fazla 250 mg olmalı. Düzelteyim mi?”",
  footer: "Yanlış doz, tehlikeli kombinasyon, atlanmış SUT kuralı. Sormadan söyler. Duraksatır. Doğrusunu önerir.",
  proof: PROOF,
  gorsel: {
    src: "/landing/corridor.jpg",
    alt: "Gün ışığında özel bir klinik koridoru: muayenehane kapıları ve bekleme sediri",
    caption: "Klinik koridoru · görsel referans",
  },
};

export function Safety({ c = DOKTOR_SAFETY }: { c?: SafetyIcerik } = {}) {
  return (
    <section id="guvenlik" className="bg-paper py-20 sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:items-end lg:gap-16">
        <div>
          <p className="font-outfit text-xs uppercase tracking-[0.22em] text-ink-muted">{c.eyebrow}</p>
          <h2 className="mt-4 font-display text-display font-medium leading-display tracking-display">
            {c.title}
            <span className="block italic font-normal text-pine">{c.titleItalic}</span>
          </h2>
          <blockquote className="mt-8 max-w-xl border-l-2 border-pine pl-5">
            <p className="font-display text-title font-normal italic leading-snug text-ink">
              {c.quote}
            </p>
            <footer className="mt-6 font-outfit text-sm leading-relaxed text-ink-2">
              {c.footer}
            </footer>
          </blockquote>
        </div>

        {c.gorsel ? (
          <figure>
            <img src={c.gorsel.src} alt={c.gorsel.alt} className="aspect-[4/3] w-full rounded-xl object-cover" />
            <figcaption className="mt-3 font-outfit text-xs uppercase tracking-[0.18em] text-ink-muted">
              {c.gorsel.caption}
            </figcaption>
          </figure>
        ) : c.kart ? (
          <div className="min-w-0">
            <TypeCard label={c.kart.label} rows={c.kart.rows} note={c.kart.note} />
          </div>
        ) : null}
      </div>

      <ul className="mx-auto mt-16 grid max-w-7xl gap-8 px-5 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
        {c.proof.map((item) => (
          <li key={item.k} className="border-t border-line pt-4">
            <p className="font-outfit text-xs uppercase tracking-[0.2em] text-ink-muted">{item.k}</p>
            <p className="mt-2 font-outfit text-sm leading-relaxed text-ink-2">{item.v}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
