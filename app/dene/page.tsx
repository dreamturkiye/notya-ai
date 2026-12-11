import { SiteNav } from "@/components/doktor-landing/site-nav";
import { SiteFooter } from "@/components/doktor-landing/site-footer";
import DeneSandbox from "./DeneSandbox";

/**
 * NOTYA-DENE-01 (Kaan, 2026-12-11) — /dene: a public, no-login hands-on sample. A cold hekim
 * experiences, in ~60 saniye and WITHOUT signing up, Ayşe Kaya turning an örnek dictation into a
 * draft Muayene Notu — then a soft CTA into /kayit (15 gün). The experience is fully scripted and
 * deterministic (see DeneSandbox): no clinical model call, no real patient, labelled Örnek throughout.
 *
 * Campaign passthrough: a `?t=` token on /dene is carried onto the /kayit link so a visitor who came
 * from a campaign link keeps the same attribution into sign-up (the /kayit funnel reads `t` itself).
 * /dene does not fire its own funnel beacon — it hands off to /kayit's existing funnel.
 */
export default function DenePage({ searchParams }: { searchParams?: { t?: string } }) {
  const t = typeof searchParams?.t === "string" ? searchParams.t.trim() : "";
  const kayitHref = t ? `/kayit?t=${encodeURIComponent(t)}` : "/kayit";

  return (
    <div className="relative bg-paper text-ink">
      <SiteNav home="/doktor" />
      <main>
        <section className="mx-auto max-w-7xl px-5 pb-10 pt-24 sm:px-8 lg:pb-14 lg:pt-28">
          <p className="flex items-center gap-3 font-outfit text-xs uppercase tracking-[0.28em] text-ink-muted">
            <span className="inline-block size-1.5 bg-pine" aria-hidden="true" />
            Örnek deneme · kayıt gerekmez
          </p>
          <h1 className="mt-5 font-display text-display font-medium leading-display tracking-display">
            Muayene biter, <span className="italic">muayene notunuz hazırdır.</span>
          </h1>
          <p className="mt-6 max-w-xl font-outfit text-lede font-light leading-relaxed text-ink-2">
            Kayıt olmadan, bir dakikada görün: örnek bir muayenede Akıllı Meslektaşınız Ayşe Kaya
            söylenenleri bir Muayene Notu taslağına çevirir. Her şey örnektir; gerçek hasta verisi
            yoktur.
          </p>
        </section>

        <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8 lg:pb-28">
          <DeneSandbox kayitHref={kayitHref} />
          <p className="mx-auto mt-6 max-w-[760px] font-outfit text-sm leading-relaxed text-ink-muted">
            Bu sayfadaki hasta, veriler ve akış tamamen örnektir ve hekim onayı akışını göstermek
            için hazırlanmıştır. Notya bir karar desteğidir; tanı ve tedavi kararı hekime aittir.
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
