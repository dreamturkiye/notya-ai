import { JsonLd } from "@/components/doktor-landing/JsonLd";
import { doktorYapisalVeri } from "@/lib/seo/doktor";
import { SiteNav } from "@/components/doktor-landing/site-nav";
import { Hero } from "@/components/doktor-landing/hero";
import { DemoSection } from "@/components/doktor-landing/demo-section";
import { Conversation } from "@/components/doktor-landing/conversation";
import {
  Branslar,
  Faturalama,
  HastaPortali,
  Konsultasyon,
  MuayeneSonu,
  OnBuro,
  Takip,
} from "@/components/doktor-landing/practice";
import { IkiKapi, KurucuHekim, VeriTasima } from "@/components/doktor-landing/narrative";
import { Learning } from "@/components/doktor-landing/learning";
import { Safety } from "@/components/doktor-landing/safety";
import { Pricing } from "@/components/doktor-landing/pricing";
import { FinalCta } from "@/components/doktor-landing/cta";
import { SiteFooter } from "@/components/doktor-landing/site-footer";
import { VideoBolumu } from "@/components/pazarlama/Kabuk";
import { SSS } from "@/components/pazarlama/SSS";
import { HekimGorusleri } from "@/components/pazarlama/HekimGorusleri";
import { NASIL_YAPILIR_LISTESI, TANITIM_VIDEOSU } from "@/lib/pazarlama/videolar";
import { DOKTOR_SSS } from "@/lib/pazarlama/anaSayfa";

// NOTYA-LANDING-2026-10: server component so the practice sections can read the specialties
// registry on the server; interactive sections carry their own "use client".
export default function DoktorLandingPage() {
  return (
    <div className="relative bg-paper text-ink">
      <JsonLd veri={doktorYapisalVeri()} />
      <SiteNav />
      <main>
        <Hero />
        {/* NOTYA-LANDING-OBJECTION-01: dual-audience "iki kapı" set high, right after the simplicity hero. */}
        <IkiKapi />
        <DemoSection />
        {/* SEO-2026-11: intro video as a click-to-load facade (no iframe on first paint) + VideoObject. */}
        <VideoBolumu
          video={TANITIM_VIDEOSU}
          sayfaYolu="/doktor"
          baslik="Bir muayenehane günü, Notya ile"
          alt={
            <a href={NASIL_YAPILIR_LISTESI.url} rel="noopener" target="_blank" className="border-b border-pine text-pine">
              “{NASIL_YAPILIR_LISTESI.baslik}” videoları →
            </a>
          }
        />
        <Conversation />
        <MuayeneSonu />
        <HastaPortali />
        <Konsultasyon />
        <OnBuro />
        <Branslar />
        <Takip />
        <Learning />
        <Safety />
        <HekimGorusleri />
        <Faturalama />
        <Pricing />
        <SSS sss={DOKTOR_SSS} />
        {/* NOTYA-LANDING-OBJECTION-01: the low-risk close — done-for-you import → peer trust → trial CTA. */}
        <VeriTasima />
        <KurucuHekim />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}
