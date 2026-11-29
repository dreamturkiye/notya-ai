import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OZELLIK_SAYFALARI, OZELLIKLER_HUB, ozellikSayfasi } from "@/lib/pazarlama/ozellikler";
import { bransSayfasi } from "@/lib/pazarlama/branslar";
import { rehberYazisi } from "@/lib/pazarlama/rehber";
import { sayfaMetadata } from "@/lib/pazarlama/site";
import { NASIL_YAPILIR_LISTESI, TANITIM_VIDEOSU, sayfaVideosu } from "@/lib/pazarlama/videolar";
import { BaglantiKartlari, CtaBant, IcerikBolumu, SayfaBasligi, SayfaKabugu, VideoBolumu } from "@/components/pazarlama/Kabuk";
import { SSS } from "@/components/pazarlama/SSS";

/** SEO-2026-11 — one page per feature. Static at build time; unknown slugs 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return OZELLIK_SAYFALARI.map((o) => ({ slug: o.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const o = ozellikSayfasi(params.slug);
  if (!o) return {};
  return sayfaMetadata({ baslik: o.baslik, aciklama: o.aciklama, yol: `/ozellikler/${o.slug}` });
}

export default function OzellikSayfasi({ params }: { params: { slug: string } }) {
  const o = ozellikSayfasi(params.slug);
  if (!o) notFound();
  const yol = `/ozellikler/${o.slug}`;
  const bransKartlari = o.ilgiliBranslar.flatMap((s) => {
    const b = bransSayfasi(s);
    return b ? [{ ad: b.ad, href: `/branslar/${b.slug}` }] : [];
  });
  const rehberKartlari = o.ilgiliRehber.flatMap((s) => {
    const r = rehberYazisi(s);
    return r ? [{ ad: r.h1, href: `/rehber/${r.slug}` }] : [];
  });
  const digerleri = OZELLIK_SAYFALARI.filter((x) => x.slug !== o.slug).map((x) => ({ ad: x.ad, href: `/ozellikler/${x.slug}`, aciklama: x.kisa }));

  return (
    <SayfaKabugu>
      <SayfaBasligi
        kirintilar={[
          { ad: "Özellikler", yol: OZELLIKLER_HUB.yol },
          { ad: o.ad, yol },
        ]}
        ust="Özellikler"
        h1={o.h1}
        giris={o.giris}
      />
      {o.bolumler.map((bl, i) => (
        <IcerikBolumu key={bl.baslik} ton={i % 2 === 0 ? "paper-2" : "paper"} baslik={bl.baslik} metin={bl.metin} maddeler={bl.maddeler} />
      ))}
      {sayfaVideosu(yol) || o.tanitimVideosu ? (
        <VideoBolumu
          video={sayfaVideosu(yol) ?? TANITIM_VIDEOSU}
          sayfaYolu={yol}
          alt={
            <a href={NASIL_YAPILIR_LISTESI.url} rel="noopener" target="_blank" className="border-b border-pine text-pine">
              “{NASIL_YAPILIR_LISTESI.baslik}” videoları YouTube'da →
            </a>
          }
        />
      ) : null}
      {o.sss ? <SSS sss={o.sss} /> : null}
      <BaglantiKartlari baslik="Hangi branşlarda öne çıkar" kartlar={bransKartlari} />
      <BaglantiKartlari baslik="Rehber yazıları" kartlar={rehberKartlari} />
      <BaglantiKartlari baslik="Diğer özellikler" kartlar={digerleri} />
      <CtaBant />
    </SayfaKabugu>
  );
}
