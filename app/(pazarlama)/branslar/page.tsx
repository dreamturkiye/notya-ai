import type { Metadata } from "next";
import { BRANS_SAYFALARI, BRANSLAR_HUB } from "@/lib/pazarlama/branslar";
import { sayfaMetadata } from "@/lib/pazarlama/site";
import { BaglantiKartlari, CtaBant, SayfaBasligi, SayfaKabugu } from "@/components/pazarlama/Kabuk";

/** SEO-2026-11 — hub of all 40 branş pages: 30 medical branşlar, then the 10 Özel Branşlar (Notya Klinik). */
export const metadata: Metadata = sayfaMetadata({ baslik: BRANSLAR_HUB.baslik, aciklama: BRANSLAR_HUB.aciklama, yol: BRANSLAR_HUB.yol });

export default function BranslarSayfasi() {
  const tip = BRANS_SAYFALARI.filter((b) => b.grup === "tip");
  const ozel = BRANS_SAYFALARI.filter((b) => b.grup === "ozel");
  return (
    <SayfaKabugu>
      <SayfaBasligi
        kirintilar={[{ ad: "Branşlar", yol: BRANSLAR_HUB.yol }]}
        ust="30 tıp branşı · 10 özel branş"
        h1={BRANSLAR_HUB.h1}
        giris="Kayıt olurken branşınızı seçersiniz; muayene notunun alanları, araçlarınız ve hastanızın Sağlığım sayfası o branşa göre kurulur. Bir branşa özel ekranlar başka bir branşta görünmez."
      />
      <BaglantiKartlari
        id="tip-branslari"
        baslik="Tıp branşları"
        kartlar={tip.map((b) => ({ ad: b.ad, href: `/branslar/${b.slug}`, aciklama: b.derin ? "Ayrıntılı tanıtım" : undefined }))}
      />
      <BaglantiKartlari
        id="ozel-branslar"
        baslik="Özel Branşlar (Notya Klinik)"
        kartlar={ozel.map((b) => ({ ad: b.ad, href: `/branslar/${b.slug}` }))}
      />
      <CtaBant />
    </SayfaKabugu>
  );
}
