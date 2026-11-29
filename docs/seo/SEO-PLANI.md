# Notya SEO plan — Turkish physicians (SEO-2026-11, 2026-11-29)

Goal (Kaan, 2026-11-29): rank notya.io far better organically for Turkish physicians. Audit of the starting point:
`docs/seo/SEO-DENETIM-2026-11.md`. Everything below is on `main`; the guards live in `lib/pazarlama/pazarlama.test.ts`.

## 1. Standing rules this plan obeys

- No "AI" / "yapay zekâ" / "YZ" in public copy, titles, metadata, alt text, schema or URLs. Brand line
  "Notya | Hekimlerin Akıllı Meslektaşı"; "Notya", never "Notya AI", in public titles.
- "Muayene notu", never "SOAP". Assistant names per branş from `lib/asistan/bransAsistanPersonasi.ts` (Ayşe Kaya only
  in Pediatri), shown without an academic title and described as a software assistant.
- No overclaiming, no integration claims (Notya prepares text that the doctor copies into e-Nabız / MBYS / Medula),
  no usage numbers, no fabricated testimonials, no Review / AggregateRating schema.
- The unmeasured "günde 2 saat / 4 ek hasta" figures are gone. The promise stays without a number: hero lede ends
  "Not yazmaya giden saatler size kalsın." Put a number back only after a real measurement (e.g. from the beta
  doctors' session timings), with its method written next to it.
- /rehber articles stay noindex with a visible "hekim incelemesi bekleniyor" note until a doctor's review is recorded
  in `lib/pazarlama/rehber.ts` (`inceleme: { durum: "tamam", hekim, tarih }`). No doctor is named before that.

## 2. Keyword map (Turkish, by page and search intent)

Intent: **T** transactional (wants software / trial), **C** commercial investigation (compares, wants features),
**I** informational (wants an answer; enters through /rehber, converts later).

| Page | Primary keyword | Secondary keywords | Intent |
|---|---|---|---|
| `/doktor` | muayene notu programı | hekim asistanı, muayenehane yazılımı, doktor not programı, sesli muayene notu, muayenehane programı | T |
| `/notya-klinik` | klinik yönetim sistemi özel branş | saç ekimi klinik yazılımı, estetik klinik programı, diyetisyen programı, fizyoterapi klinik yazılımı | T |
| `/branslar` | branşa özel muayenehane programı | 40 branş, özel branş klinik yazılımı | C |
| `/branslar/pediatri` | pediatri muayene programı | çocuk doktoru programı, aşı takip programı, büyüme eğrisi programı, persentil hesaplama, veli portalı | T / C |
| `/branslar/kadin-hastaliklari-dogum` | gebelik takip programı | kadın doğum muayene programı, jinekoloji yazılımı, gebelik haftası hesaplama, DÖBYR izlem | T / C |
| `/branslar/dermatoloji` | dermatoloji muayene programı | lezyon takibi, PASI hesaplama, izotretinoin takibi, fototerapi takip, yama testi takvimi | T / C |
| `/branslar/<other 27 medical>` | "<branş> muayene programı" | the branş's own tools as named on the page (e.g. SCORE2 hesaplama, KDIGO evreleme, IPSS skoru, DAS28) | C |
| `/branslar/<10 Özel Branşlar>` | "<dal> klinik yazılımı / takip programı" | e.g. saç ekimi greft hesaplama, diyetisyen danışan takip, fizyoterapi seans takibi, odyoloji eşik kaydı | T / C |
| `/ozellikler` | muayenehane programı özellikleri | — | C |
| `/ozellikler/muayene-notu` | muayene notu | muayene notu yazma, sesli not, otomatik muayene notu, dikte programı doktor | C |
| `/ozellikler/asi-takibi` | aşı takip programı | aşı takvimi takibi, aşı karnesi dijital, aşı telafi planı | C |
| `/ozellikler/buyume-egrileri` | büyüme eğrisi | persentil hesaplama, Neyzi büyüme eğrisi, WHO persentil, hedef boy hesaplama | C / I |
| `/ozellikler/recete-ve-mbys` | Medula reçete | e-reçete taslak, MBYS veri girişi, e-Nabız muayene girişi | C |
| `/ozellikler/hasta-portali` | hasta portalı | hasta takip uygulaması, doktor hasta iletişimi, online randevu | C |
| `/ozellikler/konsultasyon` | konsültasyon istemi | doktorlar arası konsültasyon | C |
| `/ozellikler/belge-ekleme` | tahlil sonucu muayene notu | hasta belgesi yükleme, laboratuvar sonucu takibi | C |
| `/ozellikler/randevu-ve-hasta-bilgi-formu` | hasta bilgi formu | muayenehane randevu programı, online randevu sistemi doktor, randevu hatırlatma | C |
| `/ozellikler/el-notu` | el yazısı notu dijitale aktarma | kâğıt muayene notu, el yazısı tanıma | C |
| `/ozellikler/kvkk-ve-guvenlik` | KVKK uyumlu muayenehane programı | hasta verisi güvenliği, sağlık verisi şifreleme | C |
| `/rehber/muayene-notu-nasil-yazilir` | muayene notu nasıl yazılır | anamnez nasıl alınır, fizik muayene notu örneği | I |
| `/rehber/cocuk-asi-takvimi-2026` | çocuk aşı takvimi 2026 | SB aşı takvimi, 6'lı karma aşı, bebek aşı takvimi | I |
| `/rehber/turk-buyume-egrileri-persentil` | Türk büyüme eğrileri | persentil nedir, Neyzi persentil, z-skor, hedef boy formülü | I |
| `/rehber/hasta-bilgi-formu` | hasta bilgi formu | hasta bilgi formu örneği, KVKK hasta onam formu | I |
| `/rehber/kvkk-hekim-hasta-verisi` | KVKK hekim | muayenehane KVKK, hasta verisi KVKK, sağlık verisi yurt dışı aktarım | I |
| `/rehber/pediatride-zaman-yonetimi` | pediatri muayenehane yönetimi | çocuk doktoru zaman yönetimi | I |
| `/rehber/gebelik-izlemi-dobyr-2026` | doğum öncesi bakım yönetim rehberi 2026 | gebelik izlem takvimi, gebelikte tarama haftaları | I |
| `/videolar` | Notya video | muayene notu programı video, Notya nasıl kullanılır | C |

## 3. What shipped (SEO-2026-11)

Pages (all at `https://www.notya.io`):
- Hubs: `/branslar`, `/ozellikler`, `/rehber` (noindex until a review), `/videolar`.
- Deep branş pages: `/branslar/pediatri`, `/branslar/kadin-hastaliklari-dogum`, `/branslar/dermatoloji` — workflows
  verified in code, FAQ, intro video on Pediatri, CTAs to /kayit and /demo.
- 27 shorter medical branş pages + 10 Özel Branş pages at `/branslar/<slug>` — branş tool list read from the product
  catalogs at build time, the branş's own Sağlığım section, the assistant's name from the persona registry.
- 10 feature pages under `/ozellikler/`: muayene-notu, asi-takibi, buyume-egrileri, recete-ve-mbys, hasta-portali,
  konsultasyon, belge-ekleme, randevu-ve-hasta-bilgi-formu, el-notu, kvkk-ve-guvenlik (facts true today; no Türkiye
  hosting claim — the BurtiNET move is not live).
- 7 articles under `/rehber/` (noindex, editorial-review flag): muayene-notu-nasil-yazilir, cocuk-asi-takvimi-2026
  (table rendered from `lib/asi/ulusalAsiTakvimi.ts`), turk-buyume-egrileri-persentil, hasta-bilgi-formu,
  kvkk-hekim-hasta-verisi, pediatride-zaman-yonetimi, gebelik-izlemi-dobyr-2026.

Technical: per-page metadata via `lib/pazarlama/site.ts` (`sayfaMetadata`: title ≤ 60 with "| Notya", 140–155
description, canonical, OG + Twitter with `/og-notya.png`, robots); no hreflang (one-sided pairs removed); sitemap of
all indexable pages with fixed lastmod; robots.txt allow list; JSON-LD Organization / WebSite / SoftwareApplication
(MedicalApplication, offers from the price table) / FAQPage / VideoObject / BreadcrumbList / Article; click-to-load
YouTube facade (no iframe on first paint); nav + footer + contextual links + breadcrumbs; testimonial section that
renders only consented entries (empty today); legacy `/home`, `/avukat`, `/mali` noindex.

## 4. Next on-site steps (Claude, after the owner items below)

1. When Kaan sends the "Notya Nasıl Yapılır?" video IDs: add them to `lib/pazarlama/videolar.ts` with their pages
   (one per feature page) — VideoObject follows automatically.
2. When a doctor reviews an article: record it in `rehber.ts`; the page becomes indexable and joins the sitemap.
3. When real, consented testimonials arrive: add them to `lib/pazarlama/hekimGorusleri.ts` (with consent date and
   where it is filed) — the section appears on /doktor and the branş page.
4. After 4–6 weeks of Search Console data: extend the pages that get impressions without clicks (title/description
   tests), and add articles for the queries Search Console shows (not guessed ones).
5. Deepen the next branşlar the same way as the first three, in the order Kaan's outreach goes.

## 5. Off-page / owner checklist (Kaan)

All logged in `docs/OPEN-COMMITMENTS.md` → **SEO-2026-11** with date and owner.

1. **Google Search Console**: add the Domain property `notya.io` (DNS TXT at Namecheap) with Kaan's Google account,
   submit `https://www.notya.io/sitemap.xml`, request indexing for /doktor, /branslar/pediatri,
   /branslar/kadin-hastaliklari-dogum, /branslar/dermatoloji. Claude can add the DNS record if Kaan pastes the token.
2. **Bing Webmaster Tools**: import from Search Console (one click once GSC is verified), submit the same sitemap.
3. **Google Business Profile**: only if Notya has a real address that can be verified and shown — the operator is
   Notya LLC, Baltimore; do not create a Türkiye listing without a real Türkiye address (Google suspends fake ones).
4. **YouTube**: channel "About" → link to `https://www.notya.io/doktor`; each video description's first line links to
   the matching page (intro → /doktor or /videolar; how-to videos → their /ozellikler page); send Claude the channel ID
   (UC…) and the how-to video IDs; consider a handle without "AI" when one is free. Confirm the intro video's upload
   date (YouTube Studio) so VideoObject can carry `uploadDate` (needed for the video rich result).
5. **Backlinks (the biggest lever for a new domain)**: ask every tıbbi dernek / kongre that accepts Dr. Gökhan's talk
   or webinar to list it with a link to notya.io (speaker bio + sponsor/partner line); Dr. Gökhan's profiles
   (LinkedIn, doktortakvimi-type listings, university/hospital pages, his own site) link to notya.io; LinkedIn and
   Instagram company pages link to /doktor. No paid link schemes.
6. **Testimonials**: collect written, consented quotes from the beta doctors (their own words, name/title/city as
   they approve, consent kept by e-mail) and send them to Claude.
7. **Doctor review of the 7 /rehber articles** (Dr. Gökhan or another doctor): a dated "reviewed" per article; until
   then they stay noindex.
8. **Legal text** (not changed by SEO-2026-11): `/kvkk` body still says "Notya AI" and gives `kvkk@notya.ai` as the
   contact — confirm the mailbox or switch to a notya.io address; "Yapay zekâ" in the legal bodies stays unless Kaan
   says otherwise (it is the processor disclosure).
