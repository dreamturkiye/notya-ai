import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BRANS_SAYFALARI, bransSayfasi, BRANSLAR_HUB } from "@/lib/pazarlama/branslar";
import { bransAraclari, bransAsistanAdi } from "@/lib/pazarlama/bransVerisi";
import { ozellikSayfasi } from "@/lib/pazarlama/ozellikler";
import { rehberYazisi } from "@/lib/pazarlama/rehber";
import { sayfaMetadata } from "@/lib/pazarlama/site";
import { TANITIM_VIDEOSU, NASIL_YAPILIR_LISTESI } from "@/lib/pazarlama/videolar";
import { BaglantiKartlari, CtaBant, IcerikBolumu, SayfaBasligi, SayfaKabugu, VideoBolumu } from "@/components/pazarlama/Kabuk";
import { SSS } from "@/components/pazarlama/SSS";
import { HekimGorusleri } from "@/components/pazarlama/HekimGorusleri";

/** SEO-2026-11 — one page per branş (40). Static at build time; unknown slugs 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return BRANS_SAYFALARI.map((b) => ({ slug: b.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const b = bransSayfasi(params.slug);
  if (!b) return {};
  return sayfaMetadata({ baslik: b.baslik, aciklama: b.aciklama, yol: `/branslar/${b.slug}` });
}

const ORTAK_OMURGA = [
  { ad: "Muayene notu", href: "/ozellikler/muayene-notu" },
  { ad: "Reçete ve MBYS'ye kopyalama", href: "/ozellikler/recete-ve-mbys" },
  { ad: "Belge ekleme", href: "/ozellikler/belge-ekleme" },
  { ad: "Hasta portalı (Sağlığım)", href: "/ozellikler/hasta-portali" },
  { ad: "Konsültasyon", href: "/ozellikler/konsultasyon" },
  { ad: "Randevu ve hasta bilgi formu", href: "/ozellikler/randevu-ve-hasta-bilgi-formu" },
] as const;

export default function BransSayfasi({ params }: { params: { slug: string } }) {
  const b = bransSayfasi(params.slug);
  if (!b) notFound();
  const yol = `/branslar/${b.slug}`;
  const asistan = bransAsistanAdi(b.anahtar);
  const araclar = bransAraclari(b);
  const karar = b.kullanici === "hekim" ? "tanı ve tedavi kararı her zaman hekime aittir" : "mesleki karar her zaman sizindir";
  const ozellikKartlari = b.ilgiliOzellikler.flatMap((s) => {
    const o = ozellikSayfasi(s);
    return o ? [{ ad: o.ad, href: `/ozellikler/${o.slug}`, aciklama: o.kisa }] : [];
  });
  const rehberKartlari = b.ilgiliRehber.flatMap((s) => {
    const r = rehberYazisi(s);
    return r ? [{ ad: r.h1, href: `/rehber/${r.slug}` }] : [];
  });

  return (
    <SayfaKabugu>
      <SayfaBasligi
        kirintilar={[
          { ad: "Branşlar", yol: BRANSLAR_HUB.yol },
          { ad: b.ad, yol },
        ]}
        ust={b.grup === "ozel" ? "Özel Branşlar · Notya Klinik" : "Branşa özel çalışma alanı"}
        h1={b.h1}
        giris={b.giris}
      />

      <IcerikBolumu
        ton="paper-2"
        baslik={`${b.ad} asistanınız: ${asistan}`}
        metin={`${asistan}, Notya'nın ${b.ad} çalışma alanında sizinle konuşan ve branşınızın Türk kaynaklarını esas alan bir yazılım asistanıdır. Notu, hesapları ve taslakları hazırlar, uyarır; ${karar}.`}
      />

      {b.bolumler?.map((bl, i) => {
        const o = bl.ozellik ? ozellikSayfasi(bl.ozellik) : undefined;
        return (
          <IcerikBolumu
            key={bl.baslik}
            ton={i % 2 === 0 ? "paper" : "paper-2"}
            baslik={bl.baslik}
            metin={bl.metin}
            maddeler={bl.maddeler}
            daha={o ? { ad: o.ad, href: `/ozellikler/${o.slug}` } : undefined}
          />
        );
      })}

      {!b.derin ? (
        <IcerikBolumu
          baslik={`${b.ad} için araçlar`}
          metin={`Bu araçlar yalnız ${b.ad} çalışma alanında görünür; başka bir branşa taşınmaz.`}
          maddeler={araclar}
        />
      ) : null}

      {b.portal ? (
        <IcerikBolumu
          ton="paper-2"
          baslik="Hastanızın Sağlığım sayfasında"
          metin={
            b.grup === "ozel"
              ? "Her hastanıza uygulama indirmeden açılan, şifreli bir sayfa. Dalınıza özel bölümleri (bakım takvimi, günlükler, hatırlatmalar) şablondan kabul eder, hastaya siz açarsınız."
              : `Her hastanıza uygulama indirmeden açılan, sizin adınızla gelen bir sayfa. ${b.ad} hastasında şu bölüm de açılır: ${b.portal}.`
          }
          daha={{ ad: "Hasta portalı Sağlığım", href: "/ozellikler/hasta-portali" }}
        />
      ) : null}

      <BaglantiKartlari baslik="Her branşta ortak" kartlar={ORTAK_OMURGA} />

      {b.tanitimVideosu ? (
        <VideoBolumu
          video={TANITIM_VIDEOSU}
          sayfaYolu={yol}
          alt={
            <a href={NASIL_YAPILIR_LISTESI.url} rel="noopener" target="_blank" className="border-b border-pine text-pine">
              “{NASIL_YAPILIR_LISTESI.baslik}” videoları YouTube'da →
            </a>
          }
        />
      ) : null}

      <HekimGorusleri brans={b.ad} />
      {b.sss ? <SSS sss={b.sss} /> : null}
      <BaglantiKartlari baslik="İlgili özellikler" kartlar={ozellikKartlari} />
      <BaglantiKartlari baslik="Rehber yazıları" kartlar={rehberKartlari} />
      <CtaBant />
    </SayfaKabugu>
  );
}
