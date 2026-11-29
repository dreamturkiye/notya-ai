# SEO audit — public routes of notya.io (2026-11-29)

Scope: every route of the Türkiye deployment (main) a logged-out visitor or a crawler can open, read from the code on
`origin/main` at `ccf6d2ac` (before SEO-2026-11) and after it. Canonical host: `https://www.notya.io` (the apex
308-redirects to www; checked with curl 2026-11-29). Country builds (release/*) are not served from this repo's main
build and were not touched.

## 1. Route inventory (before → after)

| Route | Indexed? | Title (before) | Title (after) | Description | H1 | Canonical / OG |
|---|---|---|---|---|---|---|
| `/` | — | 307 → /doktor | unchanged | — | — | not in sitemap (redirect) |
| `/doktor` | yes | "Notya — Hekimler için yapay zekâ klinik asistanı" | "Hekimlerin Akıllı Meslektaşı: Muayene Notu Hazır \| Notya" | rewritten, 152 chars, no "yapay zekâ" | was "Günde 2 saat size kalsın." → "Muayene biter, muayene notunuz hazırdır." | canonical yes; OG image was the /doktor file card with "yapay zekâ" → shared /og-notya.png; hreflang to 6 country homes **removed** (see §3) |
| `/notya-klinik` | yes | "Notya Klinik — Kliniğiniz ve hastanız aynı sayfada" (brand first, no canonical, no OG) | "Notya Klinik: Özel Branş Klinikleri için Sistem \| Notya" | rewritten, 149 chars | "Kliniğiniz ve hastanız aynı sayfada." (one H1, unchanged) | canonical + OG added |
| `/demo` | yes | "Demo planla — Notya" (desc 70 chars) | "Demo Planlayın: 30 Dakikalık Görüntülü Görüşme \| Notya" | 149 chars | "Demo planla" | canonical + OG added |
| `/kvkk` | yes | "KVKK Aydınlatma Metni — Notya AI" | "KVKK Aydınlatma Metni \| Notya" | unchanged | unchanged | — |
| `/klinik-karar-destegi` | yes | "Yapay Zekâ ve Klinik Karar Desteği — Notya" | "Klinik Karar Desteği Bildirimi — Notya" | "yapay zekâ" removed from the description; legal body unchanged | unchanged (legal) | — |
| `/gizlilik`, `/kullanim-kosullari`, `/veri-isleme`, `/cerez-politikasi`, `/iade-ve-iptal`, `/telif-hakki`, `/yasal` | yes | "… — Notya" | unchanged | unchanged (short, legal) | via YasalKabuk | — |
| `/home` | was indexable | root default ("Notya AI — Yapay Zekâ Uzman Asistanı") | **noindex**, title "Notya" | — | legacy multi-vertical page | — |
| `/avukat`, `/mali` | were indexable | root default | **noindex** (legacy verticals outside doktor + Notya Klinik scope) | — | own | — |
| `/giris*`, `/kayit` | disallowed in robots.txt | root default | "Giriş \| Notya", "Ücretsiz Deneme Kaydı \| Notya", noindex | — | — | — |
| `/dogrula` | noindex (already) | — | unchanged | — | — | — |
| `/ozel-branslar/*` | disallowed (signed-in tools) | — | unchanged; public Özel Branş pages now live under `/branslar/*` | — | — | — |
| **new** `/branslar` + 40 × `/branslar/[slug]` | yes | — | e.g. "Pediatri için Muayene Notu, Aşı ve Büyüme Takibi \| Notya" | 140–155 each, unique | one H1 each | canonical, OG, BreadcrumbList |
| **new** `/ozellikler` + 10 × `/ozellikler/[slug]` | yes | — | e.g. "Muayene Notu: Muayene Biter, Not Hazırdır \| Notya" | 140–155, unique | one H1 | canonical, OG, BreadcrumbList, FAQPage where shown |
| **new** `/rehber` + 7 × `/rehber/[slug]` | **noindex** until a doctor review is recorded | — | e.g. "Çocuk Aşı Takvimi 2026: SB Ulusal Aşı Takvimi \| Notya" | 140–155 | one H1 | canonical, OG, Article + BreadcrumbList; out of sitemap while noindex |
| **new** `/videolar` | yes | — | "Notya Videoları: Tanıtım ve Nasıl Yapılır \| Notya" | 155 | one H1 | VideoObject + BreadcrumbList |
| **new** `/og-notya.png` | asset | — | shared 1200×630 social card, built once (force-static) | — | — | — |

Before SEO-2026-11 the sitemap had 12 URLs (`lastModified: new Date()` on every build); after: 65 indexable URLs (the 8 /rehber URLs join once reviewed) with
fixed content dates (`lib/pazarlama/siteHaritasi.ts`).

## 2. Banned wording found in public copy (all fixed unless marked)

| Where (before) | Text | Fix |
|---|---|---|
| `app/layout.tsx` root metadata (default for every page without its own) | "Notya AI — Yapay Zekâ Uzman Asistanı"; "Doktorun cebindeki dünyaca ünlü uzman … tanı al, reçete yaz" | "Notya \| Hekimlerin Akıllı Meslektaşı"; factual description |
| `app/layout.tsx` apple-web-app title, `public/manifest.json` | "Notya AI", "AI Uzman Asistan — Konuş, Biz Yazalım", shortcut "AI Asistan" / "Prof. Elif ile konuş" | "Notya", "Hekimlerin Akıllı Meslektaşı", "Asistan" / "Asistanınızla konuşun" |
| `lib/seo/doktor.ts` + `app/doktor/opengraph-image.tsx` | "Hekimler için yapay zekâ klinik asistanı" (title, OG alt, OG card) | new title; OG card replaced by `/og-notya.png` (Lora subset so Ş/Ğ/İ/ı render) |
| Hero eyebrow | "Türkiye'deki hekimler için yapay zekâ klinik asistanı" | "Notya \| Hekimlerin Akıllı Meslektaşı" |
| Hero H1 / lede / strip | "Günde 2 saat size kalsın"; "yaklaşık 2 saat kazandırır … günde 4 ek hasta"; "Günde ~2 saat tasarruf" | **not measured → removed.** H1 "Muayene biter, muayene notunuz hazırdır."; lede ends "Not yazmaya giden saatler size kalsın."; strip "Muayene notu, seans biter bitmez" |
| Pricing item, conversation bullet, learning image alt | "SOAP + reçete/rapor taslağı", "SOAP notu, seans biter bitmez", "SOAP notları" | "Muayene notu …" |
| Footer | "Hekimler için yapay zekâ klinik asistanı. İstanbul." | "Hekimlerin Akıllı Meslektaşı." ("İstanbul" dropped: the operator is Notya LLC, Baltimore — one consistent NAP) |
| Pricing badge (doktor + Notya Klinik) | "En çok tercih" (a usage claim, no data) | "Önerilen" |
| Pricing note | "Kredi kartı gerekmez" next to plan buttons that open Stripe Checkout (card collected) | "Kredi kartı olmadan denemek için plan seçmeden kaydolun." (plain /kayit trial is card-free — verified `lib/billing/referans.ts`) |
| Safety heading | "o asla susmaz" (absolute) | "güvenlik ağı hep açık" |
| Conversation | "Prof. Ayşe" | "Ayşe" / "Ayşe Kaya" (the assistant is software; no academic title on public pages) |
| `/kvkk` | title "— Notya AI"; back link "← Notya AI" | "\| Notya"; "← Notya" |
| `/klinik-karar-destegi` | title "Yapay Zekâ ve …" | "Klinik Karar Desteği Bildirimi" |
| **Not changed — legal body text** (flag for Kaan / lawyer): `/kvkk` body ("Notya AI hizmetini…", "Notya AI ise veri işleyen", "Yapay zekâ metin işleme: Anthropic, OpenAI", contact **kvkk@notya.ai**), `/klinik-karar-destegi` body ("Yapay zekâ çıktıları…") | Legal disclosure of processors / AI use is a KVKK transparency duty; edited only with Kaan's go. Note the `kvkk@notya.ai` address: the brand domain is notya.io — confirm the mailbox exists. |
| **Not changed — legacy pages now noindex**: `/home` ("Türkçe yapay zekâ uzmanı", "© 2026 Notya AI"), `/avukat`, `/mali` ("Notya AI", "AI mali müşavir", "Ayda 72 saat = … 9 ek müşteri") | Outside the doctor + Notya Klinik scope; noindex so they do not rank. Rewrite or retire = Kaan's call. |
| Product UI (signed-in) | e.g. Doktor Araçları descriptions "yapay zekâ tanısı yok", portal labels "Nörolojimm", "Ürolojimm" (typos) | not public marketing; out of scope. The two typos were corrected on the public pages ("Nörolojim", "Ürolojim") and are reported for an in-app fix. |

## 3. Technical findings

- **hreflang was one-sided.** `/doktor` pointed to six country homes, but `lib/ulke/seo/siteler.ts` on every
  `release/*` branch has no Türkiye entry (no return link), the two lists disagreed on the Uzbek URL
  (`uz.notya.io/uzbek` vs `notya.io/uzbek`), four of the six sites are frozen, and the country homes are not
  translations of /doktor. Google ignores non-reciprocal pairs. → removed; canonical only. Re-add only when a country
  page is a true alternate AND lists the Türkiye URL back.
- **Sitemap lastmod changed on every build** (`new Date()`) → fixed content dates.
- **No canonical / OG** on /notya-klinik and /demo → added via `sayfaMetadata()`.
- **Internal linking**: the nav was in-page anchors only; the branş list on /doktor was plain text; the Notya Klinik
  nav/footer linked "Özel Branşlar" to `/ozel-branslar` (signed-in tools, disallowed in robots.txt) and "Notya" to
  `/home` → nav: Branşlar · Özellikler · Rehber · Videolar · Fiyat on every page; footer with four link columns; every
  branş name on /doktor and every Özel Branş on /notya-klinik links to its page; breadcrumbs on all sub-pages.
- **Structured data**: Organization / WebSite / SoftwareApplication existed (category BusinessApplication, no offers)
  → applicationCategory MedicalApplication (+ BusinessApplication sub-category), offers from the real price table,
  logo, slogan; FAQPage on /doktor, the 3 deep branş pages and 6 feature pages (same questions visible on the page);
  VideoObject on /doktor, /videolar, /branslar/pediatri, /ozellikler/muayene-notu; BreadcrumbList on all sub-pages;
  Article on /rehber/*. No Review / AggregateRating anywhere (guarded by test).
- **YouTube**: not used anywhere before. Now a click-to-load facade (thumbnail + button; the youtube-nocookie iframe
  is created only on click → no player JS on first paint); `frame-src` in the middleware CSP allows
  `https://www.youtube-nocookie.com` only.
- **One H1 per page** verified by rendering every marketing page in the test suite.
- **Images**: all landing images already had descriptive Turkish alt text; the only alt with banned wording ("SOAP
  notları") fixed. Video thumbnails are decorative inside a labelled button (`aria-label="Videoyu oynat: …"`).
- **robots.txt**: sane (app, API, tokens, portal disallowed); content pages added to the allow list; noindex is set
  with meta robots, never via Disallow, so crawlers can read it.
