/**
 * SEO-2026-11 — guards for the public marketing site (Kaan, 2026-11-29):
 *  1. no "AI" / "yapay zekâ" / "YZ" / "SOAP" (and no "Notya AI", "Dream Türkiye", overclaims) in public metadata or copy;
 *  2. every sitemap URL resolves to a real page, and no noindex page is in the sitemap;
 *  3. every marketing page renders exactly ONE <h1>, a title ≤ 60 characters ending with the brand, a 140–155
 *     character description and a canonical on www.notya.io, and no hreflang;
 *  4. every JSON-LD block parses, has a schema.org @context, and never carries Review / AggregateRating;
 *  5. testimonials render only from consented entries (none today); articles name no doctor before a review.
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import * as React from "react";
import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Metadata } from "next";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";

import { ACIKLAMA_ALT_SINIR, ACIKLAMA_UST_SINIR, BASLIK_UST_SINIR, SITE_URL, sayfaMetadata } from "./site";
import { BRANS_SAYFALARI, BRANSLAR_HUB } from "./branslar";
import { OZELLIK_SAYFALARI, OZELLIKLER_HUB } from "./ozellikler";
import { REHBER_HUB, REHBER_YAZILARI, rehberDizinlenir } from "./rehber";
import { VIDEOLAR, TANITIM_VIDEOSU, videoGomme } from "./videolar";
import { HEKIM_GORUSLERI, yayinlanabilirGorusler } from "./hekimGorusleri";
import { DOKTOR_SSS, SABIT_META } from "./anaSayfa";
import { bransAraclari, bransAsistanAdi } from "./bransVerisi";
import { pazarlamaYollari } from "./yollar";
import { siteHaritasiSayfalari } from "./siteHaritasi";
import { doktorYapisalVeri } from "@/lib/seo/doktor";
import { INDIVIDUAL_PLANS } from "@/components/doktor-landing/content";

import DoktorSayfasi from "@/app/doktor/page";
import KlinikSayfasi from "@/app/notya-klinik/(vitrin)/page";
import DemoSayfasi from "@/app/demo/page";
import * as BranslarHub from "@/app/(pazarlama)/branslar/page";
import * as BransDetay from "@/app/(pazarlama)/branslar/[slug]/page";
import * as OzelliklerHub from "@/app/(pazarlama)/ozellikler/page";
import * as OzellikDetay from "@/app/(pazarlama)/ozellikler/[slug]/page";
import * as RehberHub from "@/app/(pazarlama)/rehber/page";
import * as RehberDetay from "@/app/(pazarlama)/rehber/[slug]/page";
import * as Videolar from "@/app/(pazarlama)/videolar/page";
import { HekimGorusleri } from "@/components/pazarlama/HekimGorusleri";

const KOK = process.cwd();
// The app compiles JSX with the classic runtime under tsx (tsconfig "jsx": "preserve"): pages expect a global React.
(globalThis as unknown as { React: typeof React }).React = React;

/** Public copy must never contain these (case-insensitive where it makes sense). */
const YASAK: { ad: string; re: RegExp }[] = [
  { ad: "yapay zekâ", re: /yapay\s+zek[aâ]/i },
  { ad: "AI (word)", re: /(^|[^A-Za-z0-9])AI([^A-Za-z0-9]|$)/ },
  { ad: "YZ", re: /(^|[^A-Za-zÇĞİÖŞÜçğıöşü])YZ([^A-Za-zÇĞİÖŞÜçğıöşü]|$)/ },
  { ad: "SOAP", re: /soap/i },
  { ad: "Notya AI", re: /notya\s*ai\b/i },
  { ad: "Dream Türkiye", re: /dream\s*t[uü]rkiye/i },
  { ad: "dünyaca ünlü", re: /dünyaca\s+ünlü/i },
  { ad: "tanı al", re: /tanı\s+al(ın|ır)?\b/i },
  { ad: "2 saat figure", re: /\b2\s*saat|~\s*2\s*saat|4 ek hasta/i },
  { ad: "usage claim badge", re: /en çok tercih/i },
];

function yasakKontrol(metin: string, nerede: string) {
  for (const y of YASAK) assert.doesNotMatch(metin, y.re, `${nerede}: contains banned wording "${y.ad}"`);
}

/** Page HTML without JSON-LD / script bodies, for H1 counting. */
const SAHTE_YONLENDIRICI = { push() {}, replace() {}, refresh() {}, prefetch() {}, back() {}, forward() {} };
function ciz(Bilesen: ComponentType<any>, props: Record<string, unknown> = {}): string {
  // Client components that call useRouter() (the landing's sign-up form) need the App Router context to render.
  return renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: SAHTE_YONLENDIRICI as never }, createElement(Bilesen, props)));
}

function jsonLdBloklari(html: string): unknown[] {
  const out: unknown[] = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) out.push(JSON.parse(m[1]));
  return out;
}

function tipler(v: unknown, acc: string[] = []): string[] {
  if (Array.isArray(v)) v.forEach((x) => tipler(x, acc));
  else if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    if (typeof o["@type"] === "string") acc.push(o["@type"]);
    Object.values(o).forEach((x) => tipler(x, acc));
  }
  return acc;
}

type Sayfa = { yol: string; html: string; meta: Metadata };

function metaOf(m: Metadata | undefined): Metadata {
  assert.ok(m, "missing metadata");
  return m;
}

function sayfalar(): Sayfa[] {
  const s: Sayfa[] = [
    { yol: "/doktor", html: ciz(DoktorSayfasi), meta: sayfaMetadata(SABIT_META.doktor) },
    { yol: "/notya-klinik", html: ciz(KlinikSayfasi), meta: sayfaMetadata(SABIT_META.notyaKlinik) },
    { yol: "/demo", html: ciz(DemoSayfasi), meta: sayfaMetadata(SABIT_META.demo) },
    { yol: BRANSLAR_HUB.yol, html: ciz(BranslarHub.default), meta: metaOf(BranslarHub.metadata) },
    { yol: OZELLIKLER_HUB.yol, html: ciz(OzelliklerHub.default), meta: metaOf(OzelliklerHub.metadata) },
    { yol: REHBER_HUB.yol, html: ciz(RehberHub.default), meta: metaOf(RehberHub.metadata) },
    { yol: "/videolar", html: ciz(Videolar.default), meta: metaOf(Videolar.metadata) },
  ];
  for (const { slug } of BransDetay.generateStaticParams())
    s.push({ yol: `/branslar/${slug}`, html: ciz(BransDetay.default, { params: { slug } }), meta: BransDetay.generateMetadata({ params: { slug } }) });
  for (const { slug } of OzellikDetay.generateStaticParams())
    s.push({ yol: `/ozellikler/${slug}`, html: ciz(OzellikDetay.default, { params: { slug } }), meta: OzellikDetay.generateMetadata({ params: { slug } }) });
  for (const { slug } of RehberDetay.generateStaticParams())
    s.push({ yol: `/rehber/${slug}`, html: ciz(RehberDetay.default, { params: { slug } }), meta: RehberDetay.generateMetadata({ params: { slug } }) });
  return s;
}

const SAYFALAR = sayfalar();

function baslikMetni(m: Metadata): string {
  const t = m.title;
  if (typeof t === "string") return t;
  if (t && typeof t === "object" && "absolute" in t && typeof t.absolute === "string") return t.absolute;
  throw new Error("title missing");
}

describe("SEO-2026-11 · banned wording in public metadata and copy", () => {
  it("rendered marketing pages (visible text, alt text, links and JSON-LD) carry none of the banned words", () => {
    for (const s of SAYFALAR) yasakKontrol(s.html, s.yol);
  });

  it("titles, descriptions and Open Graph texts carry none of the banned words", () => {
    for (const s of SAYFALAR) yasakKontrol(`${baslikMetni(s.meta)} ${s.meta.description} ${JSON.stringify(s.meta.openGraph)}`, `${s.yol} metadata`);
  });

  it("the root layout default title/description and the PWA manifest are clean too", () => {
    const kok = readFileSync(join(KOK, "app/layout.tsx"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    const metaBlok = kok.slice(kok.indexOf("export const metadata"), kok.indexOf("export default"));
    yasakKontrol(metaBlok, "app/layout.tsx metadata");
    const manifest = JSON.parse(readFileSync(join(KOK, "public/manifest.json"), "utf8"));
    yasakKontrol(JSON.stringify({ n: manifest.name, s: manifest.short_name, d: manifest.description, k: manifest.shortcuts }), "public/manifest.json");
  });

  it("the marketing URLs themselves are clean", () => {
    for (const y of pazarlamaYollari()) yasakKontrol(y.yol.replace(/-/g, " "), y.yol);
  });

  it("the shared OG card text is clean", () => {
    const og = readFileSync(join(KOK, "app/og-notya.png/route.tsx"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    yasakKontrol(og, "app/og-notya.png");
  });
});

describe("SEO-2026-11 · titles, descriptions, canonical, one H1", () => {
  it("every marketing page has exactly one <h1>", () => {
    for (const s of SAYFALAR) {
      const n = (s.html.match(/<h1[\s>]/g) || []).length;
      assert.equal(n, 1, `${s.yol} has ${n} <h1>`);
    }
  });

  it(`title ≤ ${BASLIK_UST_SINIR} characters with the brand at the end; description ${ACIKLAMA_ALT_SINIR}–${ACIKLAMA_UST_SINIR}`, () => {
    for (const s of SAYFALAR) {
      const t = baslikMetni(s.meta);
      assert.ok(t.length <= BASLIK_UST_SINIR, `${s.yol} title is ${t.length} chars: ${t}`);
      assert.match(t, /\| Notya$/, `${s.yol} title must end with "| Notya": ${t}`);
      const d = String(s.meta.description ?? "");
      assert.ok(d.length >= ACIKLAMA_ALT_SINIR && d.length <= ACIKLAMA_UST_SINIR, `${s.yol} description is ${d.length} chars: ${d}`);
    }
  });

  it("titles and descriptions are unique across pages", () => {
    const t = SAYFALAR.map((s) => baslikMetni(s.meta));
    const d = SAYFALAR.map((s) => String(s.meta.description));
    assert.equal(new Set(t).size, t.length, "duplicate title");
    assert.equal(new Set(d).size, d.length, "duplicate description");
  });

  it("canonical is the page's own www.notya.io URL; no hreflang is emitted", () => {
    for (const s of SAYFALAR) {
      assert.equal(s.meta.alternates?.canonical, `${SITE_URL}${s.yol}`, s.yol);
      assert.equal(s.meta.alternates?.languages, undefined, `${s.yol} emits hreflang`);
      const og = s.meta.openGraph as { images?: unknown[] } | undefined;
      assert.ok(og?.images?.length, `${s.yol} has no og:image`);
    }
  });
});

describe("SEO-2026-11 · sitemap", () => {
  const appSayfalari = new Set<string>();
  const gez = (d: string) => {
    for (const ad of readdirSync(d)) {
      const yol = join(d, ad);
      if (statSync(yol).isDirectory()) gez(yol);
      else if (ad === "page.tsx" || ad === "page.ts") {
        const rota = "/" + relative(join(KOK, "app"), d).split(sep).filter((p) => !/^\(.*\)$/.test(p)).join("/");
        appSayfalari.add(rota === "/" ? "/" : rota.replace(/\/$/, ""));
      }
    }
  };
  gez(join(KOK, "app"));
  const dinamik = new Map<string, Set<string>>([
    ["/branslar/[slug]", new Set(BransDetay.generateStaticParams().map((p) => p.slug))],
    ["/ozellikler/[slug]", new Set(OzellikDetay.generateStaticParams().map((p) => p.slug))],
    ["/rehber/[slug]", new Set(RehberDetay.generateStaticParams().map((p) => p.slug))],
  ]);
  const cozulur = (yol: string): boolean => {
    if (appSayfalari.has(yol)) return true;
    const parcalar = yol.split("/");
    const kalip = [...parcalar.slice(0, -1), "[slug]"].join("/");
    return appSayfalari.has(kalip) && !!dinamik.get(kalip)?.has(parcalar[parcalar.length - 1]);
  };

  it("every sitemap URL resolves to a page in app/ (static file or a generated slug)", () => {
    const liste = siteHaritasiSayfalari();
    assert.ok(liste.length >= 60, `sitemap unexpectedly small (${liste.length})`);
    for (const s of liste) assert.ok(cozulur(s.yol), `${s.yol} is in the sitemap but no page renders it`);
  });

  it("no duplicates, no noindex page, no redirecting root, fixed lastmod dates", () => {
    const liste = siteHaritasiSayfalari();
    assert.equal(new Set(liste.map((s) => s.yol)).size, liste.length);
    assert.ok(!liste.some((s) => s.yol === "/"), '"/" redirects to /doktor and must not be listed');
    const noindex = new Set(pazarlamaYollari().filter((y) => !y.dizine).map((y) => y.yol));
    for (const s of liste) {
      assert.ok(!noindex.has(s.yol), `${s.yol} is noindex but listed`);
      assert.match(s.tarih, /^\d{4}-\d{2}-\d{2}$/);
    }
    for (const s of SAYFALAR) {
      const robots = s.meta.robots as { index?: boolean } | undefined;
      if (robots?.index === false) assert.ok(!liste.some((x) => x.yol === s.yol), `${s.yol} noindex but in sitemap`);
    }
  });

  it("all 40 branş pages and every feature page are listed", () => {
    const yollar = new Set(siteHaritasiSayfalari().map((s) => s.yol));
    assert.equal(BRANS_SAYFALARI.length, 40);
    for (const b of BRANS_SAYFALARI) assert.ok(yollar.has(`/branslar/${b.slug}`), b.slug);
    for (const o of OZELLIK_SAYFALARI) assert.ok(yollar.has(`/ozellikler/${o.slug}`), o.slug);
  });
});

describe("SEO-2026-11 · JSON-LD", () => {
  it("every block on every page parses, has a schema.org @context, and no Review / AggregateRating", () => {
    for (const s of SAYFALAR) {
      const bloklar = jsonLdBloklari(s.html);
      for (const b of bloklar) {
        assert.equal((b as Record<string, unknown>)["@context"], "https://schema.org", s.yol);
        for (const t of tipler(b)) assert.ok(!/Review|Rating/.test(t), `${s.yol}: ${t} is not allowed`);
      }
      if (s.yol !== "/doktor" && s.yol !== "/notya-klinik" && s.yol !== "/demo")
        assert.ok(bloklar.some((b) => (b as Record<string, unknown>)["@type"] === "BreadcrumbList"), `${s.yol} has no BreadcrumbList`);
    }
  });

  it("FAQPage only where the same questions are on the page", () => {
    for (const s of SAYFALAR) {
      for (const b of jsonLdBloklari(s.html) as Record<string, unknown>[]) {
        if (b["@type"] !== "FAQPage") continue;
        for (const q of b.mainEntity as { name: string }[]) {
          const gorunen = q.name.replace(/'/g, "&#x27;");
          assert.ok(s.html.includes(`${gorunen}</summary>`), `${s.yol}: FAQ "${q.name}" is not visible on the page`);
        }
      }
    }
    assert.ok(DOKTOR_SSS.length >= 4);
  });

  it("VideoObject wherever a video is embedded, with the required fields", () => {
    const videoluSayfalar = SAYFALAR.filter((s) => s.html.includes("youtube") || s.html.includes("i.ytimg.com"));
    assert.ok(videoluSayfalar.some((s) => s.yol === "/doktor"), "intro video missing on /doktor");
    for (const s of SAYFALAR.filter((x) => x.html.includes(`/vi/${TANITIM_VIDEOSU.id}/`))) {
      const v = (jsonLdBloklari(s.html) as Record<string, unknown>[]).find((b) => b["@type"] === "VideoObject");
      assert.ok(v, `${s.yol} embeds a video without VideoObject`);
      for (const k of ["name", "description", "thumbnailUrl", "embedUrl", "contentUrl"]) assert.ok(v![k], `${s.yol} VideoObject.${k}`);
      if (TANITIM_VIDEOSU.yuklemeTarihi) assert.equal(v!.uploadDate, TANITIM_VIDEOSU.yuklemeTarihi);
    }
    for (const v of VIDEOLAR) {
      assert.match(v.id, /^[A-Za-z0-9_-]{11}$/);
      assert.match(v.yuklemeTarihi ?? "", /^\d{4}-\d{2}-\d{2}$/, `${v.id} has no upload date`);
      const sayfalar = SAYFALAR.filter((x) => x.html.includes(`/vi/${v.id}/`));
      assert.ok(sayfalar.some((x) => x.yol === v.sayfa), `${v.id} is not shown on its page ${v.sayfa}`);
      for (const x of sayfalar) {
        const vo = (jsonLdBloklari(x.html) as Record<string, unknown>[]).find((b) => b["@type"] === "VideoObject" && b.embedUrl === videoGomme(v.id));
        assert.ok(vo, `${x.yol} embeds ${v.id} without its VideoObject`);
        assert.equal(vo!.uploadDate, v.yuklemeTarihi);
      }
    }
  });

  it("first paint has no YouTube iframe (click-to-load facade only)", () => {
    for (const s of SAYFALAR) assert.doesNotMatch(s.html, /<iframe[^>]+youtube/, `${s.yol} paints a YouTube iframe`);
  });

  it("SoftwareApplication offers mirror the real price table", () => {
    const graf = (doktorYapisalVeri()["@graph"] as Record<string, unknown>[]).find((g) => g["@type"] === "SoftwareApplication")!;
    assert.equal(graf.applicationCategory, "MedicalApplication");
    const teklifler = graf.offers as { name: string; price: string; priceCurrency: string }[];
    assert.equal(teklifler.length, INDIVIDUAL_PLANS.length);
    for (const p of INDIVIDUAL_PLANS) {
      const t = teklifler.find((x) => x.name === p.name)!;
      assert.equal(t.price, p.price.replace(/\./g, ""));
      assert.equal(t.priceCurrency, "TRY");
    }
  });
});

describe("SEO-2026-11 · honesty guards", () => {
  it("testimonials: none today, the section renders nothing, and only consented entries could ever show", () => {
    assert.equal(HEKIM_GORUSLERI.length, yayinlanabilirGorusler().length, "an entry without consent fields");
    if (!HEKIM_GORUSLERI.length) assert.equal(ciz(HekimGorusleri), "");
    assert.equal(
      yayinlanabilirGorusler([{ metin: "x", ad: "Dr. Y", brans: "Pediatri", onayTarihi: "", onayKaydi: "" }]).length,
      0,
      "an unconsented quote must never render",
    );
  });

  it("articles: no doctor named before a recorded review; unreviewed articles are noindex and say so", () => {
    for (const r of REHBER_YAZILARI) {
      const veri = JSON.stringify(r);
      if (r.inceleme.durum !== "tamam") {
        assert.doesNotMatch(veri, /Gökhan|Mamur/i, `${r.slug} names Dr. Gökhan before his review`);
        assert.equal(rehberDizinlenir(r), false);
        const s = SAYFALAR.find((x) => x.yol === `/rehber/${r.slug}`)!;
        assert.equal((s.meta.robots as { index?: boolean }).index, false, `${r.slug} must be noindex`);
        assert.match(s.html, /hekim incelemesinden geçmemiştir/);
      }
      assert.ok(r.kaynaklar.length >= 1, `${r.slug} has no source`);
    }
    const hub = SAYFALAR.find((x) => x.yol === REHBER_HUB.yol)!;
    assert.equal((hub.meta.robots as { index?: boolean }).index, REHBER_YAZILARI.some(rehberDizinlenir));
  });

  it("branş pages: the assistant name comes from the persona registry (Ayşe Kaya only in Pediatri), no academic title", () => {
    assert.equal(bransAsistanAdi("pediatri"), "Ayşe Kaya");
    for (const b of BRANS_SAYFALARI) {
      const ad = bransAsistanAdi(b.anahtar);
      assert.doesNotMatch(ad, /Prof\.|Dr\.|Uzm\./);
      if (b.slug !== "pediatri") assert.notEqual(ad, "Ayşe Kaya", `${b.slug} must not show Ayşe Kaya`);
      if (b.derin) assert.ok(b.giris.includes(ad), `${b.slug} intro names the wrong assistant`);
      const s = SAYFALAR.find((x) => x.yol === `/branslar/${b.slug}`)!;
      assert.ok(s.html.includes(`asistanınız: ${ad}`), `${b.slug} page does not show ${ad}`);
    }
  });

  it("branş pages list only tools that exist for that branş in the product catalog", () => {
    for (const b of BRANS_SAYFALARI.filter((x) => !x.derin)) {
      const araclar = bransAraclari(b);
      assert.ok(araclar.length >= 3, `${b.slug}: only ${araclar.length} branş tools`);
      const s = SAYFALAR.find((x) => x.yol === `/branslar/${b.slug}`)!;
      for (const a of araclar) assert.ok(s.html.includes(a.replace(/&/g, "&amp;").replace(/'/g, "&#x27;")), `${b.slug}: ${a} not rendered`);
    }
  });

  it("no integration claim: Notya prepares text for e-Nabız / MBYS / Medula, never 'entegre' / 'otomatik gönderir'", () => {
    for (const s of SAYFALAR) {
      const metin = s.html.replace(/<[^>]+>/g, " ");
      assert.doesNotMatch(metin, /(e-?Nabız|MBYS|Medula|HBYS)[^.]{0,40}(entegrasyon(u|umuz)?\s+(var|hazır|canlı)|ile entegredir|otomatik (olarak )?gönderir)/i, s.yol);
    }
  });

  it("every internal link on the marketing pages points to a page that exists", () => {
    const bilinen = new Set([...SAYFALAR.map((s) => s.yol), ...siteHaritasiSayfalari().map((s) => s.yol), "/kayit", "/giris", "/giris/doktor", "/asistan", "/home"]);
    for (const s of SAYFALAR) {
      for (const m of s.html.matchAll(/href="(\/[^"#?]*)/g)) {
        const yol = m[1].replace(/\/$/, "") || "/";
        assert.ok(bilinen.has(yol), `${s.yol} links to unknown ${yol}`);
      }
    }
  });
});

describe("SEO-2026-11 · files", () => {
  it("the pages that import the landing stylesheet are in tailwind.doktor.config.js content", () => {
    const cfg = readFileSync(join(KOK, "tailwind.doktor.config.js"), "utf8");
    assert.match(cfg, /\[\(\]pazarlama\[\)\]/);
    assert.match(cfg, /components\/pazarlama/);
    assert.ok(existsSync(join(KOK, "app/(pazarlama)/layout.tsx")));
  });
});
