import type { Metadata } from "next";
import { REHBER_HUB, REHBER_YAZILARI, rehberDizinlenir } from "@/lib/pazarlama/rehber";
import { sayfaMetadata } from "@/lib/pazarlama/site";
import { BaglantiKartlari, CtaBant, SayfaBasligi, SayfaKabugu } from "@/components/pazarlama/Kabuk";

/**
 * SEO-2026-11 — article hub. Indexable only once at least one article has a recorded doctor review; until then it
 * lists noindex articles only, so it is noindex itself (lib/pazarlama/yollar.ts keeps it out of the sitemap too).
 */
export const metadata: Metadata = sayfaMetadata({
  baslik: REHBER_HUB.baslik,
  aciklama: REHBER_HUB.aciklama,
  yol: REHBER_HUB.yol,
  dizine: REHBER_YAZILARI.some(rehberDizinlenir),
});

export default function RehberSayfasi() {
  return (
    <SayfaKabugu>
      <SayfaBasligi
        kirintilar={[{ ad: "Rehber", yol: REHBER_HUB.yol }]}
        ust="Kaynaklı yazılar"
        h1={REHBER_HUB.h1}
        giris="Muayenehane pratiğinde sık aranan konular, Türk resmî kaynaklarına dayanarak. Hekim incelemesinden geçmemiş yazılar sayfada açıkça belirtilir; klinik kararlarda her zaman güncel resmî kaynağı esas alın."
        cta={false}
      />
      <BaglantiKartlari
        baslik="Yazılar"
        kartlar={REHBER_YAZILARI.map((r) => ({ ad: r.h1, href: `/rehber/${r.slug}`, aciklama: r.ozet }))}
      />
      <CtaBant />
    </SayfaKabugu>
  );
}
