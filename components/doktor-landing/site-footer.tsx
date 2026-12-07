import { LINKS } from "./content";

// SEO-2026-11: the footer is the one block every marketing page shares, so it carries the internal links to the hubs
// and to Notya's first-market branşlar. No "yapay zekâ" (Kaan, 2026-11-20); brand line "Hekimlerin Akıllı Meslektaşı".
// No /demo link here: the demo buttons follow NEXT_PUBLIC_DEMO_BOOKING_URL (NOTYA-DEMO-01) and /demo never links to itself.
// Content-driven so the SAME footer serves every vertical (doktor default, mali injects its own columns) — görünüm
// paritesi, never a fork.
export type FooterSutun = { baslik: string; baglantilar: readonly { ad: string; href: string }[] };
export type FooterIcerik = {
  tagline: string;
  sutunlar: readonly FooterSutun[];
  /** Wordmark text (default "notya"); a vertical injects its own. */
  marka?: string;
  /** Logo image shown in place of the wordmark text (a vertical injects its own full lockup). */
  logoSrc?: string;
};

const DOKTOR_SUTUNLAR: FooterSutun[] = [
  {
    baslik: "Notya",
    baglantilar: [
      { ad: "Branşlar", href: "/branslar" },
      { ad: "Özellikler", href: "/ozellikler" },
      { ad: "Rehber", href: "/rehber" },
      { ad: "Videolar", href: "/videolar" },
      { ad: "Notya Klinik", href: "/notya-klinik" },
      { ad: "Fiyat", href: "/doktor#fiyat" },
    ],
  },
  {
    baslik: "Branşlar",
    baglantilar: [
      { ad: "Pediatri", href: "/branslar/pediatri" },
      { ad: "Kadın Hastalıkları ve Doğum", href: "/branslar/kadin-hastaliklari-dogum" },
      { ad: "Dermatoloji", href: "/branslar/dermatoloji" },
      { ad: "Aile Hekimliği", href: "/branslar/aile-hekimligi" },
      { ad: "Tüm branşlar", href: "/branslar" },
    ],
  },
  {
    baslik: "Özellikler",
    baglantilar: [
      { ad: "Muayene notu", href: "/ozellikler/muayene-notu" },
      { ad: "Aşı takibi", href: "/ozellikler/asi-takibi" },
      { ad: "Büyüme eğrileri", href: "/ozellikler/buyume-egrileri" },
      { ad: "Hasta portalı", href: "/ozellikler/hasta-portali" },
      { ad: "KVKK ve güvenlik", href: "/ozellikler/kvkk-ve-guvenlik" },
    ],
  },
  {
    baslik: "Hesap",
    baglantilar: [
      { ad: "Giriş", href: LINKS.login },
      { ad: "Ücretsiz deneyin", href: LINKS.signup },
      { ad: "KVKK", href: LINKS.kvkk },
      { ad: "Kullanım Koşulları", href: LINKS.kosullar },
      { ad: "Gizlilik", href: LINKS.gizlilik },
      { ad: "Tüm yasal metinler", href: LINKS.yasal },
    ],
  },
];

export const DOKTOR_FOOTER: FooterIcerik = {
  tagline: "Hekimlerin Akıllı Meslektaşı.",
  sutunlar: DOKTOR_SUTUNLAR,
};

export function SiteFooter({ c = DOKTOR_FOOTER }: { c?: FooterIcerik } = {}) {
  return (
    <footer className="border-t border-line bg-paper">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 lg:grid-cols-5">
        <div>
          {c.logoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.logoSrc} alt={c.marka ?? "Notya"} className="h-14 w-auto" />
          ) : (
            <p className="font-display text-3xl italic">{c.marka ?? "notya"}</p>
          )}
          <p className="mt-2 max-w-xs font-outfit text-sm leading-relaxed text-ink-muted">{c.tagline}</p>
        </div>
        {c.sutunlar.map((s) => (
          <nav key={s.baslik} aria-label={s.baslik} className="font-outfit text-sm">
            <p className="text-xs uppercase tracking-[0.18em] text-ink-muted">{s.baslik}</p>
            <ul className="mt-3 flex flex-col gap-2">
              {s.baglantilar.map((b) => (
                <li key={b.href}>
                  <a href={b.href} className="text-ink-2 hover:text-ink">
                    {b.ad}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="mx-auto flex max-w-7xl flex-col gap-2 border-t border-line px-5 py-6 font-outfit text-xs uppercase tracking-[0.14em] text-ink-muted sm:flex-row sm:justify-between sm:px-8">
        <p>© {new Date().getFullYear()} Notya</p>
        <p>KVKK · AES-256 · Türkçe</p>
      </div>
    </footer>
  );
}
