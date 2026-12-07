import { SiteNav } from "@/components/doktor-landing/site-nav";
import { Hero } from "@/components/doktor-landing/hero";
import { Conversation } from "@/components/doktor-landing/conversation";
import { FeatureSection, TypeCard } from "@/components/doktor-landing/feature";
import { Learning } from "@/components/doktor-landing/learning";
import { Safety } from "@/components/doktor-landing/safety";
import { Pricing } from "@/components/doktor-landing/pricing";
import { FinalCta } from "@/components/doktor-landing/cta";
import { SiteFooter } from "@/components/doktor-landing/site-footer";
import { SSS } from "@/components/pazarlama/SSS";
import {
  MALI_NAV,
  MALI_HERO,
  MALI_CONVERSATION,
  MALI_OZELLIKLER,
  MALI_MEVZUAT,
  MALI_LEARNING,
  MALI_SAFETY,
  MALI_PRICING,
  MALI_CTA,
  MALI_FOOTER,
  MALI_SSS,
} from "@/lib/mali/landingIcerik";

/**
 * NOTYA-MALI-GORUNUM-01 (2026-12-06) — the /mali landing, rebuilt from the OLD single-file inline-styled template
 * onto the SAME shared Türkiye landing components as /doktor (components/doktor-landing/*). Only the language,
 * persona (Uzm. Derya Yılmaz), reference sources and finance/accounting data differ — görünüm paritesi, never a
 * mali-only visual fork. All copy and data come from lib/mali/landingIcerik.ts.
 */
export default function MaliLandingPage() {
  return (
    <div className="relative bg-paper text-ink">
      <SiteNav c={MALI_NAV} />
      <main>
        <Hero c={MALI_HERO} />
        <Conversation c={MALI_CONVERSATION} />
        {MALI_OZELLIKLER.map((o) => (
          <FeatureSection
            key={o.id}
            id={o.id}
            tone={o.tone}
            reverse={o.reverse}
            eyebrow={o.eyebrow}
            title={o.title}
            titleItalic={o.titleItalic}
            body={o.body}
            bullets={o.bullets}
            card={<TypeCard label={o.kart.label} rows={o.kart.rows} note={o.kart.note} />}
          />
        ))}
        <FeatureSection
          id={MALI_MEVZUAT.id}
          tone={MALI_MEVZUAT.tone}
          eyebrow={MALI_MEVZUAT.eyebrow}
          title={MALI_MEVZUAT.title}
          titleItalic={MALI_MEVZUAT.titleItalic}
          body={MALI_MEVZUAT.body}
          card={<TypeCard label={MALI_MEVZUAT.kart.label} rows={MALI_MEVZUAT.kart.rows} />}
        />
        <Learning c={MALI_LEARNING} />
        <Safety c={MALI_SAFETY} />
        <Pricing c={MALI_PRICING} />
        <SSS sss={MALI_SSS} />
        <FinalCta c={MALI_CTA} />
      </main>
      <SiteFooter c={MALI_FOOTER} />
    </div>
  );
}
