"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BRANCHES, LINKS } from "./content";
import { Button } from "./button";

/**
 * Content-driven final CTA + trial sign-up form (one shared component for doktor + other verticals —
 * görünüm paritesi). The specialty select is optional (verticals without specialties omit it).
 * Defaults to the doctor content so /doktor is unchanged.
 */
export type CtaIcerik = {
  eyebrow: string;
  title: string;
  titleItalic: string;
  lede: string;
  signupHref: string;
  formLabel: string;
  nameLabel: string;
  emailLabel: string;
  submitLabel: string;
  submittingLabel: string;
  footerNote: string;
  /** When set, a required select of options is shown and sent as ?uzmanlik=. Omit for verticals without it. */
  secimAlani?: { label: string; placeholder: string; secenekler: readonly string[] };
};

export const DOKTOR_CTA: CtaIcerik = {
  eyebrow: "Muayenehane",
  title: "Bugün başlayın.",
  titleItalic: "İlk 15 gün ücretsiz.",
  // NOTYA-LANDING-OBJECTION-01 (Kaan, 2026-12-10): low-risk close — free trial + "we set it up and move
  // your data for you". Honest: concierge setup, not a flawless self-serve import.
  lede: "Kredi kartı gerekmez. Kurulumu biz yapar, mevcut hasta kayıtlarınızı sizin için taşırız. İlk günden kullanmaya hazır — Türkçe destek yanınızda.",
  signupHref: LINKS.signup,
  formLabel: "Deneme kaydı",
  nameLabel: "Ad soyad",
  emailLabel: "E-posta",
  submitLabel: "15 günü başlatın",
  submittingLabel: "Yönlendiriliyor…",
  footerNote: "Kayıt, Notya hesabınızda tamamlanır. Kredi kartı gerekmez.",
  secimAlani: { label: "Uzmanlık", placeholder: "Uzmanlık seçin", secenekler: BRANCHES },
};

export function FinalCta({ c = DOKTOR_CTA }: { c?: CtaIcerik } = {}) {
  const router = useRouter();
  const [sending, setSending] = useState(false);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email") ?? "");
    const field = String(data.get("field") ?? "");
    setSending(true);
    const params = new URLSearchParams();
    if (email) params.set("email", email);
    if (field) params.set("uzmanlik", field);
    const q = params.toString();
    router.push(q ? `${c.signupHref}?${q}` : c.signupHref);
  }

  return (
    <section className="bg-pine text-cream">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-2 lg:items-end">
        <div>
          <p className="font-outfit text-xs uppercase tracking-[0.22em] text-cream/65">{c.eyebrow}</p>
          <h2 className="mt-4 font-display text-display font-medium leading-display tracking-display">
            {c.title}
            <span className="mt-2 block italic font-normal">{c.titleItalic}</span>
          </h2>
          <p className="mt-6 max-w-md font-outfit text-lede font-light leading-relaxed text-cream/80">
            {c.lede}
          </p>
        </div>

        <div className="rounded-xl bg-cream p-6 text-ink shadow-border">
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <p className="font-outfit text-xs uppercase tracking-[0.18em] text-ink-muted">{c.formLabel}</p>
            <label className="grid gap-1.5 font-outfit text-sm">
              <span className="text-ink-muted">{c.nameLabel}</span>
              <input
                required
                name="name"
                autoComplete="name"
                className="h-11 rounded-md bg-paper px-3 text-ink shadow-border outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine"
              />
            </label>
            <label className="grid gap-1.5 font-outfit text-sm">
              <span className="text-ink-muted">{c.emailLabel}</span>
              <input
                required
                type="email"
                name="email"
                autoComplete="email"
                className="h-11 rounded-md bg-paper px-3 text-ink shadow-border outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine"
              />
            </label>
            {c.secimAlani ? (
              <label className="grid gap-1.5 font-outfit text-sm">
                <span className="text-ink-muted">{c.secimAlani.label}</span>
                <select
                  required
                  name="field"
                  defaultValue=""
                  className="h-11 rounded-md bg-paper px-3 text-ink shadow-border outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine"
                >
                  <option value="" disabled>
                    {c.secimAlani.placeholder}
                  </option>
                  {c.secimAlani.secenekler.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </label>
            ) : null}
            <Button type="submit" size="lg" disabled={sending}>
              {sending ? c.submittingLabel : c.submitLabel}
            </Button>
            <p className="font-outfit text-xs leading-relaxed text-ink-muted">
              {c.footerNote}
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
