import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { REHBER_HUB, REHBER_YAZILARI, rehberDizinlenir, rehberYazisi, type RehberBolumu } from "@/lib/pazarlama/rehber";
import { bransSayfasi } from "@/lib/pazarlama/branslar";
import { ozellikSayfasi } from "@/lib/pazarlama/ozellikler";
import { mutlak, sayfaMetadata } from "@/lib/pazarlama/site";
import { ULUSAL_TAKVIM, TAKVIM_SURUM } from "@/lib/asi/ulusalAsiTakvimi";
import { JsonLd } from "@/components/doktor-landing/JsonLd";
import { BaglantiKartlari, CtaBant, SayfaKabugu } from "@/components/pazarlama/Kabuk";
import { Kirintilar } from "@/components/pazarlama/Kirintilar";

/**
 * SEO-2026-11 — one article page. While `inceleme.durum` is 'bekliyor' the page is noindex and shows a visible
 * "hekim incelemesi bekleniyor" note; no doctor is named as author or reviewer before a real review.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return REHBER_YAZILARI.map((r) => ({ slug: r.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const r = rehberYazisi(params.slug);
  if (!r) return {};
  return sayfaMetadata({ baslik: r.baslik, aciklama: r.aciklama, yol: `/rehber/${r.slug}`, dizine: rehberDizinlenir(r), tur: "article" });
}

function tarih(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

function AsiTablosu() {
  return (
    <div className="mt-6 overflow-x-auto rounded-xl bg-cream shadow-border">
      <table className="w-full border-collapse text-left font-outfit text-sm">
        <caption className="px-4 pt-4 text-left text-xs uppercase tracking-[0.14em] text-ink-muted">{TAKVIM_SURUM}</caption>
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className="px-4 py-3 font-medium text-ink">Dönem</th>
            <th scope="col" className="px-4 py-3 font-medium text-ink">Aşı</th>
            <th scope="col" className="px-4 py-3 font-medium text-ink">Doz</th>
          </tr>
        </thead>
        <tbody>
          {ULUSAL_TAKVIM.flatMap((d) =>
            d.asilar.map((a, i) => (
              <tr key={`${d.donem}-${a.ad}`} className="border-b border-line align-top last:border-0">
                <td className="px-4 py-3 text-ink-2">{i === 0 ? d.donem : ""}</td>
                <td className="px-4 py-3 text-ink">{a.ad}</td>
                <td className="px-4 py-3 text-ink-2">{a.dozEtiket ?? (a.doz ? `${a.doz}. doz` : "")}</td>
              </tr>
            )),
          )}
        </tbody>
      </table>
    </div>
  );
}

function Bolum({ b }: { b: RehberBolumu }) {
  return (
    <section className="mt-12">
      <h2 className="font-display text-title font-medium">{b.baslik}</h2>
      {b.paragraflar.map((p) => (
        <p key={p.slice(0, 40)} className="mt-4 font-outfit text-base leading-relaxed text-ink-2">
          {p}
        </p>
      ))}
      {b.maddeler ? (
        <ul className="mt-4 flex flex-col gap-2 font-outfit text-base text-ink-2">
          {b.maddeler.map((m) => (
            <li key={m} className="flex items-start gap-3">
              <span className="mt-2 inline-block size-1.5 shrink-0 bg-pine" aria-hidden="true" />
              {m}
            </li>
          ))}
        </ul>
      ) : null}
      {b.tablo === "ulusal-asi-takvimi" ? <AsiTablosu /> : null}
    </section>
  );
}

export default function RehberYazisiSayfasi({ params }: { params: { slug: string } }) {
  const r = rehberYazisi(params.slug);
  if (!r) notFound();
  const yol = `/rehber/${r.slug}`;
  const incelendi = r.inceleme.durum === "tamam";
  const makale = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: r.h1,
    description: r.aciklama,
    inLanguage: "tr",
    datePublished: r.yayinTarihi,
    dateModified: r.guncellemeTarihi,
    mainEntityOfPage: mutlak(yol),
    author: { "@type": "Organization", name: "Notya", url: mutlak("/doktor") },
    publisher: { "@type": "Organization", name: "Notya", logo: { "@type": "ImageObject", url: mutlak("/icon-512.png") } },
    citation: r.kaynaklar.map((k) => ({ "@type": "CreativeWork", name: k.ad, publisher: k.yayinci, ...(k.url ? { url: k.url } : {}) })),
    ...(r.inceleme.durum === "tamam" ? { reviewedBy: { "@type": "Person", name: r.inceleme.hekim }, lastReviewed: r.inceleme.tarih } : {}),
  };
  const ozellikKartlari = r.ilgiliOzellikler.flatMap((s) => {
    const o = ozellikSayfasi(s);
    return o ? [{ ad: o.ad, href: `/ozellikler/${o.slug}`, aciklama: o.kisa }] : [];
  });
  const bransKartlari = r.ilgiliBranslar.flatMap((s) => {
    const b = bransSayfasi(s);
    return b ? [{ ad: b.ad, href: `/branslar/${b.slug}` }] : [];
  });

  return (
    <SayfaKabugu>
      <JsonLd veri={makale} />
      <article className="bg-paper">
        <div className="mx-auto max-w-3xl px-5 pb-16 pt-24 sm:px-8 lg:pt-28">
          <Kirintilar
            kirintilar={[
              { ad: "Rehber", yol: REHBER_HUB.yol },
              { ad: r.h1, yol },
            ]}
          />
          <h1 className="mt-8 font-display text-display font-medium leading-display tracking-display">{r.h1}</h1>
          <p className="mt-4 font-outfit text-xs uppercase tracking-[0.14em] text-ink-muted">
            Notya · Yayın {tarih(r.yayinTarihi)} · Güncelleme {tarih(r.guncellemeTarihi)}
          </p>
          {incelendi ? (
            <p className="mt-4 font-outfit text-sm text-ink-2">
              Hekim incelemesi: {r.inceleme.durum === "tamam" ? `${r.inceleme.hekim}, ${tarih(r.inceleme.tarih)}` : ""}
            </p>
          ) : (
            <p role="note" className="mt-6 rounded-xl border border-line bg-paper-2 p-4 font-outfit text-sm leading-relaxed text-ink-2">
              Editoryal not: Bu yazı henüz hekim incelemesinden geçmemiştir. Bilgi amaçlıdır; klinik kararlarda güncel resmî kaynağı
              esas alın.
            </p>
          )}
          <p className="mt-8 font-outfit text-lede font-light leading-relaxed text-ink-2">{r.ozet}</p>
          {r.bolumler.map((b) => (
            <Bolum key={b.baslik} b={b} />
          ))}
          <section className="mt-14 border-t border-line pt-8">
            <h2 className="font-display text-title font-medium">Kaynaklar</h2>
            <ol className="mt-4 flex list-decimal flex-col gap-3 pl-5 font-outfit text-sm leading-relaxed text-ink-2">
              {r.kaynaklar.map((k) => (
                <li key={k.ad}>
                  {k.url ? (
                    <a href={k.url} rel="noopener nofollow" target="_blank" className="border-b border-pine text-pine">
                      {k.ad}
                    </a>
                  ) : (
                    k.ad
                  )}
                  {` — ${k.yayinci}`}
                  {k.surum ? `, ${k.surum}` : ""}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </article>
      <BaglantiKartlari baslik="Notya'da ilgili özellikler" kartlar={ozellikKartlari} />
      <BaglantiKartlari baslik="İlgili branşlar" kartlar={bransKartlari} />
      <CtaBant />
    </SayfaKabugu>
  );
}
