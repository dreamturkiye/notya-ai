import { SiteNav } from "@/components/doktor-landing/site-nav";
import { SiteFooter } from "@/components/doktor-landing/site-footer";
import { DEMO_GRUP } from "@/components/doktor-landing/content";
import { CalTakvim } from "@/components/demo/CalTakvim";
import { grupDemoBaglantisi } from "@/lib/demo/grupDemo";
import { sayfaMetadata } from "@/lib/pazarlama/site";

/**
 * TPK group demo page. Cal.com `demo-tr-grup` (Offer seats = 10) is still 404; the embed falls back to
 * live 1:1 `demo-tr` so a click can book. /demo stays the public 1:1 page.
 */
export const metadata = sayfaMetadata({
  baslik: "Grup Demo: 30 Dakikalık Bakış | Notya",
  aciklama:
    "Dr. Gökhan Mamur ile 30 dakikalık demo bakışı. Saatler kendi saat diliminizde gösterilir.",
  yol: "/demo/grup",
  dizine: false,
});

export default function GrupDemoSayfasi({ searchParams }: { searchParams?: { t?: string } }) {
  const baglanti = grupDemoBaglantisi();
  const t = typeof searchParams?.t === 'string' ? searchParams.t.trim() : '';
  return (
    <div className="relative bg-paper text-ink">
      <SiteNav home="/doktor" demoGizle />
      <main>
        <section className="mx-auto max-w-7xl px-5 pb-10 pt-24 sm:px-8 lg:pb-14 lg:pt-28">
          <p className="flex items-center gap-3 font-outfit text-xs uppercase tracking-[0.28em] text-ink-muted">
            <span className="inline-block size-1.5 bg-pine" aria-hidden="true" />
            notya
          </p>
          <h1 className="mt-5 font-display text-display font-medium leading-display tracking-display">
            {DEMO_GRUP.title}
          </h1>
          <p className="mt-6 max-w-xl font-outfit text-lede font-light leading-relaxed text-ink-2">{DEMO_GRUP.lede}</p>

          {baglanti ? (
            <div className="mt-12 rounded-xl bg-cream p-1 shadow-border sm:p-6">
              <CalTakvim
                origin={baglanti.origin}
                calLink={baglanti.calLink}
                brandColor="#0e6b66"
                ariaLabel={DEMO_GRUP.calendarLabel}
                metadata={t ? { pazarlama_t: t } : undefined}
              />
            </div>
          ) : (
            <div className="mt-12 rounded-xl border border-line bg-cream p-6 sm:p-8">
              <p className="font-display text-2xl italic">{DEMO_GRUP.soonTitle}</p>
              <p className="mt-3 max-w-xl font-outfit text-base text-ink-2">{DEMO_GRUP.soonBody}</p>
            </div>
          )}

          <p className="mt-6 font-outfit text-sm text-ink-muted">{DEMO_GRUP.provider}</p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
