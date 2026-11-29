import type { Metadata } from "next";
import { OZELLIK_SAYFALARI, OZELLIKLER_HUB } from "@/lib/pazarlama/ozellikler";
import { sayfaMetadata } from "@/lib/pazarlama/site";
import { BaglantiKartlari, CtaBant, SayfaBasligi, SayfaKabugu } from "@/components/pazarlama/Kabuk";

/** SEO-2026-11 — hub of the feature pages. */
export const metadata: Metadata = sayfaMetadata({ baslik: OZELLIKLER_HUB.baslik, aciklama: OZELLIKLER_HUB.aciklama, yol: OZELLIKLER_HUB.yol });

export default function OzelliklerSayfasi() {
  return (
    <SayfaKabugu>
      <SayfaBasligi
        kirintilar={[{ ad: "Özellikler", yol: OZELLIKLER_HUB.yol }]}
        ust="Her branşta ortak omurga"
        h1={OZELLIKLER_HUB.h1}
        giris="Muayene notundan reçeteye, randevudan hastanın kendi sayfasına kadar muayenehanenin günlük işi tek sistemde. Her adım sizin onayınızla kesinleşir."
      />
      <BaglantiKartlari
        baslik="Özellikler"
        kartlar={OZELLIK_SAYFALARI.map((o) => ({ ad: o.ad, href: `/ozellikler/${o.slug}`, aciklama: o.kisa }))}
      />
      <CtaBant />
    </SayfaKabugu>
  );
}
