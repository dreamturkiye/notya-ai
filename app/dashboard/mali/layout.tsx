/**
 * NOTYA-MALI-KABUK-01 — shared layout for every /dashboard/mali/* route: the müşavir console now renders through the
 * SAME chrome as the doctor app (components/doktor/KabukGorunumu.tsx via MaliChrome), applied once here instead of a
 * forked per-page navy nav. Türkiye only (mali is not in the country builds).
 */
import MaliChrome from '@/components/mali/MaliChrome';
import type { Metadata } from 'next';
import { CHROME_FONT_HREF, doktorViewport } from '@/lib/doktor/chromeTheme';

export const viewport = doktorViewport;

// NOTYA-MALI-LOGO-01 + NOTYA-MALI-BASLIK-01: mali favicon AND title on mali routes (otherwise both inherit the doctor root: app/icon.png + "Notya | Hekimlerin ...")
export const metadata: Metadata = {
  title: 'Notya Mali | Mali Müşavir Asistanı',
  icons: { icon: '/mali/icon.png', shortcut: '/mali/favicon-32.png', apple: '/mali/apple-touch-icon.png' },
};

export default function MaliLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <link rel="stylesheet" href={CHROME_FONT_HREF} />
      <MaliChrome>{children}</MaliChrome>
    </>
  );
}
