import { MaliNav } from "@/components/mali-landing/nav";
import { MaliHero } from "@/components/mali-landing/hero";
import {
  SihirliUclu,
  Derya,
  Otomasyon,
  FisiltiBolum,
  OzellikGrid,
  Guven,
  Fiyat,
  SSS,
  SonCagri,
} from "@/components/mali-landing/sections";
import { MaliFooter } from "@/components/mali-landing/footer";
import {
  MALI_NAV,
  MALI_HERO,
  MALI_SIHIRLI_UCLU,
  MALI_DERYA,
  MALI_OTOMASYON,
  MALI_FISILTI,
  MALI_OZELLIKLER,
  MALI_GUVEN,
  MALI_FIYAT,
  MALI_SSS,
  MALI_SSS_BASLIK,
  MALI_SON_CAGRI,
  MALI_FOOTER,
} from "@/lib/mali/landingIcerik";

/**
 * NOTYA-MALI-LANDING-2026 — the /mali landing, rebuilt as the mali vertical's OWN premium site
 * (Notya Mali brand: navy + teal, Sora + IBM Plex) on its own `components/mali-landing/*` set and
 * `.ml-lp` scope. It shares nothing with `components/doktor-landing/*` or the `.doktor-lp` scope, so
 * the doctor landing renders byte-identical and there is no leak either way. All copy/data come from
 * `lib/mali/landingIcerik.ts`; honesty rules are enforced there (scaffold work labelled "geliştiriliyor",
 * time figures labelled "tahmini", sample conversations labelled kurgusal). Türkiye-only vertical.
 */
export default function MaliLandingPage() {
  return (
    <>
      <MaliNav c={MALI_NAV} />
      <main>
        <MaliHero c={MALI_HERO} />
        <SihirliUclu c={MALI_SIHIRLI_UCLU} />
        <Derya c={MALI_DERYA} />
        <Otomasyon c={MALI_OTOMASYON} />
        <FisiltiBolum c={MALI_FISILTI} />
        <OzellikGrid c={MALI_OZELLIKLER} />
        <Guven c={MALI_GUVEN} />
        <Fiyat c={MALI_FIYAT} />
        <SSS sss={MALI_SSS} baslik={MALI_SSS_BASLIK} />
        <SonCagri c={MALI_SON_CAGRI} />
      </main>
      <MaliFooter c={MALI_FOOTER} />
    </>
  );
}
