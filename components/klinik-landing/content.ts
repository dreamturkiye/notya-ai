/**
 * NOTYA-KLINIK-01 — /notya-klinik landing copy and data, in one place like doktor-landing/content.ts.
 *
 * NOTYA-LANDING-2026-10 (Kaan, 2026-10-05): no integration claims, no demos, outcomes not
 * mechanisms, and only capabilities confirmed on main. Lines from the brief that main could not
 * back up (team roles, seans takvimi, işlem sonrası vade listesi, kayıt/onam kontrol listesi) are
 * left out; see docs/LANDING-REFRESH-2026-10.md before adding any back.
 */

export const LINKS = {
  signup: "/kayit",
  signupKlinik: "/kayit?plan=klinik",
  login: "/giris",
  kvkk: "/kvkk",
  home: "/home",
  doktor: "/doktor",
  // HUKUK-01: yasal metinler
  kosullar: "/kullanim-kosullari",
  gizlilik: "/gizlilik",
  yasal: "/yasal",
} as const;

export const NAV = [
  { href: "#portal", label: "Hasta portalı", index: "01" },
  // SEO-2026-11: the public Özel Branşlar pages (/ozel-branslar is the signed-in tools area, disallowed in robots.txt).
  { href: "/branslar#ozel-branslar", label: "Özel Branşlar", index: "02" },
  { href: "#fiyat", label: "Fiyat", index: "04" },
] as const;

export const HERO = {
  eyebrow: "Notya Klinik",
  title: "Kliniğiniz ve hastanız",
  titleItalic: "aynı sayfada.",
  lede:
    "Notya kliniğinizin dalına göre kurulur ve her hastanıza, uygulama indirmeden açılan şifreli bir sayfa verir.",
} as const;

export const PORTAL = {
  eyebrow: "01 — Hasta portalı",
  title: "Hastanıza özel,",
  titleItalic: "şifreli bir sayfa.",
  body: "Bakım talimatları ve klinikle mesajlaşma tek bağlantıda. Uygulama indirmek gerekmez.",
} as const;

/** In the owner's order. Product slugs live in lib/specialties/klinikDikey.ts; hrefs are the public pages (SEO-2026-11). */
export const DALLAR = [
  { ad: "Saç ekimi", href: "/branslar/sac-ekimi" },
  { ad: "Medikal estetik", href: "/branslar/medikal-estetik" },
  { ad: "Estetik cerrahi", href: "/branslar/estetik-cerrahi" },
  { ad: "Dermatoloji", href: "/branslar/dermatoloji-merkezi" },
  { ad: "Fizyoterapi", href: "/branslar/fizyoterapi" },
  { ad: "Ergoterapi", href: "/branslar/ergoterapi" },
  { ad: "Diyetisyen", href: "/branslar/diyetisyen" },
  { ad: "Klinik psikolog", href: "/branslar/klinik-psikoloji" },
  { ad: "Odyoloji", href: "/branslar/odyoloji" },
  { ad: "Longevity", href: "/branslar/longevity" },
] as const;

export const GUVEN_SATIRI = "Notya kayıt ve takip aracıdır; tanı ve tedavi kararı hekime aittir.";

/** NOTYA-FATURA-LANDING-01 — capability block only; no vendor/integration names (rule: competitive discretion). */
export const FATURA = {
  eyebrow: "03 — Faturalama ve Tahsilat",
  title: "Faturalama da",
  titleItalic: "kliniğinizle birlikte.",
  body: "Kliniğinizin tüm hekimleri için hizmet ve fiyat kataloğu, e-belge ve tahsilat tek sistemde.",
  bullets: [
    "Her hekim kendi hizmet ve fiyatını tanımlar",
    "e-Belge, hizmeti veren hekimin kendi kimliğiyle kesilir",
    "Kart bilgisi hiçbir zaman Notya'da tutulmaz",
    "Ay sonu raporu mali müşavirinize tek tıkla",
  ],
} as const;
