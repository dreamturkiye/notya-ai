
import type { Metadata, Viewport } from "next"
import "./globals.css"
import TurkceDogrulama from "@/components/core/TurkceDogrulama"
import { AsistanOturumProvider } from "@/components/asistan/AsistanOturumContext"
import AsistanYuzenPanel from "@/components/asistan/AsistanYuzenPanel"
import AyseGeriBildirimGozlemci from "@/components/asistan/AyseGeriBildirimGozlemci"

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#0A1628",
  viewportFit: "cover",
}

// SEO-2026-11 (Kaan, 2026-11-29): the site-wide default no longer says "AI" / "yapay zekâ" and no longer
// overclaims ("dünyaca ünlü uzman", "tanı al"). Marketing pages set their own title/description/canonical.
export const metadata: Metadata = {
  title: "Notya | Hekimlerin Akıllı Meslektaşı",
  description: "Notya muayeneyi dinler, muayene notunu Türkçe yazar; reçete, rapor ve takip taslaklarını hazırlar. Her adım hekim onaylı.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    // Opaque light bar. black-translucent drew the clock/signal/Wi-Fi over the cream chrome.
    statusBarStyle: "default",
    title: "Notya",
    startupImage: ["/splash.png"],
  },
  formatDetection: { telephone: false },
  other: {
    "mobile-web-app-capable": "yes",
    "apple-touch-fullscreen": "yes",
  } as Record<string, string>,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="Content-Type" content="text/html; charset=utf-8" />
        <link rel="apple-touch-icon" sizes="192x192" href="/icon-192.png" />
        <link rel="apple-touch-icon" sizes="512x512" href="/icon-512.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Notya" />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body style={{margin:0,background:"#0A1628"}}>
        <TurkceDogrulama />
        {/* NOTYA-ASISTAN-YUZEN-01: asistan oturumu sayfa geçişlerinde yaşar; /asistan dışında yüzen panel. */}
        <AsistanOturumProvider>
          {children}
          <AsistanYuzenPanel />
          {/* NOTYA-ASISTAN-GERI-01: Ayşe konuşma içi otomatik geri bildirim gözlemcisi (ses+yazı, /asistan dahil). */}
          <AyseGeriBildirimGozlemci />
        </AsistanOturumProvider>
        <script dangerouslySetInnerHTML={{__html:`
          if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js'));
          }
        `}} />
      </body>
    </html>
  )
}
