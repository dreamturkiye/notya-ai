/**
 * NOTYA-MALI-KABUK-01 — shared layout for every /dashboard/mali/* route: the müşavir console now renders through the
 * SAME chrome as the doctor app (components/doktor/KabukGorunumu.tsx via MaliChrome), applied once here instead of a
 * forked per-page navy nav. Türkiye only (mali is not in the country builds).
 */
import MaliChrome from '@/components/mali/MaliChrome';
import { CHROME_FONT_HREF, doktorViewport } from '@/lib/doktor/chromeTheme';

export const viewport = doktorViewport;

export default function MaliLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <link rel="stylesheet" href={CHROME_FONT_HREF} />
      <MaliChrome>{children}</MaliChrome>
    </>
  );
}
