import type { Metadata } from "next";
import { sayfaMetadata } from "@/lib/pazarlama/site";
import { NASIL_YAPILIR_LISTESI, VIDEOLAR, videoKucukResim, videoYapisalVeri } from "@/lib/pazarlama/videolar";
import { VIDEOLAR_YOLU } from "@/lib/pazarlama/yollar";
import { JsonLd } from "@/components/doktor-landing/JsonLd";
import { BaglantiKartlari, CtaBant, SayfaBasligi, SayfaKabugu } from "@/components/pazarlama/Kabuk";
import { YoutubeOynatici } from "@/components/pazarlama/YoutubeOynatici";

/** SEO-2026-11 — Notya's YouTube videos (click-to-load facades + VideoObject per video) and the how-to playlist. */
export const metadata: Metadata = sayfaMetadata({
  baslik: "Notya Videoları: Tanıtım ve Nasıl Yapılır | Notya",
  aciklama:
    "Notya'yı gerçek uygulama ekranlarıyla izleyin: randevu takviminden muayene notuna bir muayenehane günü ve adım adım anlatan Notya Nasıl Yapılır? videoları.",
  yol: VIDEOLAR_YOLU,
});

export default function VideolarSayfasi() {
  return (
    <SayfaKabugu>
      <SayfaBasligi
        kirintilar={[{ ad: "Videolar", yol: VIDEOLAR_YOLU }]}
        ust="Gerçek uygulama ekranlarıyla"
        h1="Notya videoları"
        giris="Notya'yı çalışırken görün: randevu takviminden muayeneye, muayene notundan hastanın Sağlığım sayfasına kadar. Videolar gerçek uygulama ekranlarıyla hazırlanır."
      />
      <section className="bg-paper-2 py-12 sm:py-16">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8">
          {VIDEOLAR.map((v) => (
            <article key={v.id} className="grid gap-6 lg:grid-cols-2 lg:items-center">
              <JsonLd veri={videoYapisalVeri(v, VIDEOLAR_YOLU)} />
              <YoutubeOynatici id={v.id} baslik={v.baslik} kucukResim={videoKucukResim(v.id)} />
              <div>
                <h2 className="font-display text-title font-medium">{v.baslik}</h2>
                <p className="mt-4 font-outfit text-base leading-relaxed text-ink-2">{v.aciklama}</p>
              </div>
            </article>
          ))}
          <div className="rounded-xl bg-cream p-6 shadow-border sm:p-8">
            <h2 className="font-display text-title font-medium">{NASIL_YAPILIR_LISTESI.baslik}</h2>
            <p className="mt-3 max-w-2xl font-outfit text-base leading-relaxed text-ink-2">
              Muayene notu, aşı takibi, hasta portalı ve diğer özellikleri adım adım anlatan kısa videolar YouTube oynatma listesinde.
            </p>
            <p className="mt-5 font-outfit text-sm">
              <a href={NASIL_YAPILIR_LISTESI.url} rel="noopener" target="_blank" className="border-b border-pine text-pine">
                Oynatma listesini YouTube'da açın →
              </a>
            </p>
          </div>
        </div>
      </section>
      <BaglantiKartlari
        baslik="Özellikleri okuyun"
        kartlar={[
          { ad: "Muayene notu", href: "/ozellikler/muayene-notu" },
          { ad: "Aşı takibi", href: "/ozellikler/asi-takibi" },
          { ad: "Hasta portalı (Sağlığım)", href: "/ozellikler/hasta-portali" },
        ]}
      />
      <CtaBant />
    </SayfaKabugu>
  );
}
