import type { Metadata } from "next";
import { sayfaMetadata } from "@/lib/pazarlama/site";
import { NASIL_YAPILIR_LISTESI, NASIL_YAPILIR_VIDEOLARI, TANITIM_VIDEOSU, videoKucukResim, videoYapisalVeri } from "@/lib/pazarlama/videolar";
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
          <article className="grid gap-6 lg:grid-cols-2 lg:items-center">
            <JsonLd veri={videoYapisalVeri(TANITIM_VIDEOSU, VIDEOLAR_YOLU)} />
            <YoutubeOynatici id={TANITIM_VIDEOSU.id} baslik={TANITIM_VIDEOSU.baslik} kucukResim={videoKucukResim(TANITIM_VIDEOSU.id)} />
            <div>
              <h2 className="font-display text-title font-medium">{TANITIM_VIDEOSU.baslik}</h2>
              <p className="mt-4 font-outfit text-base leading-relaxed text-ink-2">{TANITIM_VIDEOSU.aciklama}</p>
            </div>
          </article>
          <div>
            <h2 className="font-display text-title font-medium">{NASIL_YAPILIR_LISTESI.baslik}</h2>
            <p className="mt-3 max-w-2xl font-outfit text-base leading-relaxed text-ink-2">
              Muayene notu, randevu, reçete, hasta portalı ve diğer özellikleri adım adım anlatan kısa videolar.{" "}
              <a href={NASIL_YAPILIR_LISTESI.url} rel="noopener" target="_blank" className="border-b border-pine text-pine">
                Oynatma listesini YouTube'da açın →
              </a>
            </p>
            <ul className="mt-8 grid gap-8 sm:grid-cols-2">
              {NASIL_YAPILIR_VIDEOLARI.map((v) => (
                <li key={v.id}>
                  <JsonLd veri={videoYapisalVeri(v, VIDEOLAR_YOLU)} />
                  <YoutubeOynatici id={v.id} baslik={v.baslik} kucukResim={videoKucukResim(v.id)} />
                  <h3 className="mt-4 font-display text-xl font-medium">{v.baslik}</h3>
                  <p className="mt-2 font-outfit text-sm leading-relaxed text-ink-2">{v.aciklama}</p>
                  {v.sayfa !== VIDEOLAR_YOLU ? (
                    <p className="mt-2 font-outfit text-sm">
                      <a href={v.sayfa} className="border-b border-pine text-pine">Özelliği okuyun →</a>
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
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
