/**
 * NOTYA-LANDING-OBJECTION-01 (Kaan, 2026-12-10) — the three objection-killing blocks of /doktor:
 *   IkiKapi      — dual audience: "Hekim için" + "Asistan için" (the assistant gets her own door).
 *   VeriTasima   — done-for-you data import, concierge-framed ("biz taşıyalım").
 *   KurucuHekim  — peer trust: a pediatrician built Notya for pediatricians (Dr. Gökhan Mamur, real co-founder).
 *
 * Server components, reusing the existing landing design system (feature/TypeCard primitives, same tokens).
 * No new visual language, no screenshots, no invented customers/logos/statistics.
 */
import { IKI_KAPI, KURUCU, LINKS, TASIMA } from "./content";
import { FeatureSection, TypeCard } from "./feature";
import { Button } from "./button";
import { ArrowUpRight } from "./icons";

function Kapi({
  label,
  title,
  body,
  bullets,
  cta,
}: {
  label: string;
  title: string;
  body: string;
  bullets: readonly string[];
  cta?: { label: string; href: string };
}) {
  return (
    <article className="flex flex-col rounded-xl bg-paper p-6 shadow-border sm:p-8">
      <p className="font-outfit text-xs uppercase tracking-[0.22em] text-pine">{label}</p>
      <h3 className="mt-4 font-display text-2xl italic leading-tight text-ink sm:text-3xl">{title}</h3>
      <p className="mt-4 font-outfit text-sm leading-relaxed text-ink-2">{body}</p>
      <ul className="mt-6 flex flex-col gap-3 border-t border-line pt-6 font-outfit text-sm text-ink-2">
        {bullets.map((b) => (
          <li key={b} className="flex items-center gap-3">
            <span className="inline-block size-1.5 shrink-0 bg-pine" aria-hidden="true" />
            {b}
          </li>
        ))}
      </ul>
      {cta ? (
        <div className="mt-6">
          <Button href={cta.href} variant="outline" size="default">
            {cta.label}
            <ArrowUpRight className="size-4" />
          </Button>
        </div>
      ) : null}
    </article>
  );
}

/** İki kapı — the doctor's win and the assistant's win, each spoken to directly. */
export function IkiKapi() {
  return (
    <section id="iki-kapi" className="scroll-mt-16 bg-cream py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <p className="font-outfit text-xs uppercase tracking-[0.22em] text-ink-muted">{IKI_KAPI.eyebrow}</p>
        <div className="mt-4 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <h2 className="max-w-3xl font-display text-display font-medium leading-display tracking-display">
            {IKI_KAPI.title}
            <span className="block italic font-normal text-pine">{IKI_KAPI.titleItalic}</span>
          </h2>
          <p className="max-w-sm font-outfit text-sm leading-relaxed text-ink-2">{IKI_KAPI.intro}</p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          <Kapi
            label={IKI_KAPI.hekim.label}
            title={IKI_KAPI.hekim.title}
            body={IKI_KAPI.hekim.body}
            bullets={IKI_KAPI.hekim.bullets}
          />
          <Kapi
            label={IKI_KAPI.asistan.label}
            title={IKI_KAPI.asistan.title}
            body={IKI_KAPI.asistan.body}
            bullets={IKI_KAPI.asistan.bullets}
            cta={{ label: "Asistan sayfası", href: LINKS.assistant }}
          />
        </div>
      </div>
    </section>
  );
}

/** Verilerinizi biz taşıyalım — done-for-you import, its own prominent block. */
export function VeriTasima() {
  return (
    <FeatureSection
      id="tasima"
      tone="paper-2"
      eyebrow={TASIMA.eyebrow}
      title={TASIMA.title}
      titleItalic={TASIMA.titleItalic}
      body={TASIMA.body}
      card={
        <TypeCard
          label="Verilerinizi biz taşıyalım"
          rows={TASIMA.rows.map((r) => ({ k: r.k, v: r.v, mark: "Taşırız" }))}
          note={TASIMA.note}
        />
      }
    />
  );
}

/** Kurucu hekim — peer trust band. A pediatrician built this for pediatricians. */
export function KurucuHekim() {
  return (
    <section id="kurucu" className="scroll-mt-16 bg-paper py-20 sm:py-28">
      <div className="mx-auto max-w-3xl px-5 text-center sm:px-8">
        <p className="font-outfit text-xs uppercase tracking-[0.22em] text-ink-muted">{KURUCU.eyebrow}</p>
        <h2 className="mt-5 font-display text-display font-medium leading-display tracking-display">
          {KURUCU.title}
          <span className="block italic font-normal text-pine">{KURUCU.titleItalic}</span>
        </h2>
        <p className="mx-auto mt-6 max-w-xl font-outfit text-lede font-light leading-relaxed text-ink-2">
          {KURUCU.body}
        </p>
        <p className="mt-8 font-display text-xl italic leading-snug text-ink">{KURUCU.name}</p>
        <p className="mt-1 font-outfit text-xs uppercase tracking-[0.18em] text-ink-muted">{KURUCU.role}</p>
      </div>
    </section>
  );
}
