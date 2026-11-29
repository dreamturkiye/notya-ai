import type { ReactNode } from "react";
import { SiteNav } from "@/components/doktor-landing/site-nav";
import { SiteFooter } from "@/components/doktor-landing/site-footer";
import { Button } from "@/components/doktor-landing/button";
import { ArrowUpRight } from "@/components/doktor-landing/icons";
import { LINKS, DEMO } from "@/components/doktor-landing/content";
import { demoBaglantisi } from "@/lib/demo/demoBaglantisi";
import { JsonLd } from "@/components/doktor-landing/JsonLd";
import { videoKucukResim, videoYapisalVeri, type Video } from "@/lib/pazarlama/videolar";
import type { Kirinti } from "@/lib/pazarlama/site";
import { Kirintilar } from "./Kirintilar";
import { YoutubeOynatici } from "./YoutubeOynatici";

/**
 * SEO-2026-11 — building blocks of the content pages, in the doktor landing's visual language (same tokens, same
 * FeatureSection rhythm, same buttons). Server components; only the nav and the video facade are client-side.
 */
export function SayfaKabugu({ children }: { children: ReactNode }) {
  return (
    <div className="relative bg-paper text-ink">
      <SiteNav home="/doktor" />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}

/** Page header: breadcrumbs, the page's ONE <h1>, the lede, the two CTAs. */
export function SayfaBasligi({
  kirintilar,
  ust,
  h1,
  giris,
  cta = true,
}: {
  kirintilar: Kirinti[];
  ust?: string;
  h1: string;
  giris: string;
  cta?: boolean;
}) {
  return (
    <section className="bg-paper">
      <div className="mx-auto max-w-7xl px-5 pb-12 pt-24 sm:px-8 lg:pb-16 lg:pt-28">
        <Kirintilar kirintilar={kirintilar} />
        {ust ? (
          <p className="mt-8 flex items-center gap-3 font-outfit text-xs uppercase tracking-[0.28em] text-ink-muted">
            <span className="inline-block size-1.5 bg-pine" aria-hidden="true" />
            {ust}
          </p>
        ) : null}
        <h1 className="mt-5 max-w-4xl font-display text-display font-medium leading-display tracking-display">{h1}</h1>
        <p className="mt-6 max-w-2xl font-outfit text-lede font-light leading-relaxed text-ink-2">{giris}</p>
        {cta ? <CtaDugmeleri /> : null}
      </div>
    </section>
  );
}

export function CtaDugmeleri() {
  const demoAcik = demoBaglantisi() !== null;
  return (
    <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <Button href={LINKS.signup} variant="pine" size="lg" className="w-full sm:w-auto">
        15 gün ücretsiz deneyin
        <ArrowUpRight className="size-4" />
      </Button>
      {demoAcik ? (
        <Button href={LINKS.demo} variant="outline" size="lg" className="w-full sm:w-auto">
          {DEMO.cta}
        </Button>
      ) : null}
    </div>
  );
}

/** Closing call to action, the same pine band as the landing's final CTA. */
export function CtaBant({ baslik = "Muayenehanenize bir meslektaş daha.", alt = "İlk 15 gün ücretsiz. Kredi kartı olmadan deneyebilirsiniz." }: { baslik?: string; alt?: string }) {
  const demoAcik = demoBaglantisi() !== null;
  return (
    <section className="bg-pine text-cream">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <h2 className="max-w-3xl font-display text-title font-medium">{baslik}</h2>
        <p className="mt-4 max-w-xl font-outfit text-base font-light leading-relaxed text-cream/80">{alt}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button href={LINKS.signup} variant="cream" size="lg">
            Ücretsiz başlayın
            <ArrowUpRight className="size-4" />
          </Button>
          {demoAcik ? (
            <Button href={LINKS.demo} variant="blue" size="lg">
              {DEMO.cta}
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/** A content block: h2 + paragraph + optional bullets + optional "more" link. */
export function IcerikBolumu({
  baslik,
  metin,
  maddeler,
  daha,
  ton = "paper",
}: {
  baslik: string;
  metin: string;
  maddeler?: readonly string[];
  daha?: { ad: string; href: string };
  ton?: "paper" | "paper-2";
}) {
  return (
    <section className={ton === "paper" ? "bg-paper py-12 sm:py-16" : "bg-paper-2 py-12 sm:py-16"}>
      <div className="mx-auto max-w-4xl px-5 sm:px-8">
        <h2 className="font-display text-title font-medium">{baslik}</h2>
        <p className="mt-4 font-outfit text-base leading-relaxed text-ink-2">{metin}</p>
        {maddeler && maddeler.length ? (
          <ul className="mt-6 flex flex-col gap-3 font-outfit text-sm text-ink-2">
            {maddeler.map((m) => (
              <li key={m} className="flex items-start gap-3">
                <span className="mt-1.5 inline-block size-1.5 shrink-0 bg-pine" aria-hidden="true" />
                {m}
              </li>
            ))}
          </ul>
        ) : null}
        {daha ? (
          <p className="mt-6 font-outfit text-sm">
            <a href={daha.href} className="border-b border-pine text-pine hover:text-pine-2">
              {daha.ad} →
            </a>
          </p>
        ) : null}
      </div>
    </section>
  );
}

export type BaglantiKarti = { ad: string; href: string; aciklama?: string };

/** Grid of internal-link cards (related branşlar / features / articles). */
export function BaglantiKartlari({ baslik, kartlar, id }: { baslik: string; kartlar: readonly BaglantiKarti[]; id?: string }) {
  if (!kartlar.length) return null;
  return (
    <section id={id} className="scroll-mt-16 bg-paper py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 className="font-display text-title font-medium">{baslik}</h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {kartlar.map((k) => (
            <li key={k.href}>
              <a href={k.href} className="block h-full rounded-xl bg-cream p-5 shadow-border transition-colors hover:bg-paper-2">
                <span className="font-display text-xl italic leading-snug text-pine">{k.ad}</span>
                {k.aciklama ? <span className="mt-2 block font-outfit text-sm leading-relaxed text-ink-2">{k.aciklama}</span> : null}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Video block: heading, click-to-load facade, VideoObject JSON-LD for this page. */
export function VideoBolumu({ video, sayfaYolu, baslik = "Videoda görün", alt }: { video: Video; sayfaYolu: string; baslik?: string; alt?: ReactNode }) {
  return (
    <section className="bg-paper-2 py-12 sm:py-16">
      <JsonLd veri={videoYapisalVeri(video, sayfaYolu)} />
      <div className="mx-auto max-w-4xl px-5 sm:px-8">
        <h2 className="font-display text-title font-medium">{baslik}</h2>
        <p className="mt-3 font-outfit text-sm text-ink-2">{video.baslik}</p>
        <div className="mt-6">
          <YoutubeOynatici id={video.id} baslik={video.baslik} kucukResim={videoKucukResim(video.id)} />
        </div>
        {alt ? <div className="mt-4 font-outfit text-sm text-ink-muted">{alt}</div> : null}
      </div>
    </section>
  );
}
