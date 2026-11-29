/**
 * SEO-2026-11 — product data shown on the branş pages, read from the product's own registries at build time so the
 * public page can never drift from the app:
 *  - the branş-only tool titles (lib/doktor/doktorAraclari.ts / lib/klinik/klinikAraclari.ts);
 *  - the assistant's name (lib/asistan/bransAsistanPersonasi.ts — Ayşe Kaya only in Pediatri).
 * Server-only (imported by server components; nothing here reaches the browser bundle).
 */
import { doktorAraclariListesi } from "@/lib/doktor/doktorAraclari";
import { klinikAraclariListesi } from "@/lib/klinik/klinikAraclari";
import { bransAsistanPersonasiBul } from "@/lib/asistan/bransAsistanPersonasi";
import type { BransSayfasi } from "./branslar";

/** Tools every Özel Branş has (portal, package, KVKK checklist, e-Nabız, istem list, dose calculator) — not branş-specific. */
const OZEL_ORTAK_ROTALAR = new Set([
  "/ozel-branslar/hasta-portali",
  "/ozel-branslar/hasta-alani-paketi",
  "/ozel-branslar/kayit-kvkk",
  "/ozel-branslar/enabiz",
  "/ozel-branslar/istem-listesi",
  "/ozel-branslar/doz-hesap",
]);

/** Titles of the tools only this branş sees, in catalog order. */
export function bransAraclari(b: Pick<BransSayfasi, "anahtar" | "grup">): string[] {
  if (b.grup === "ozel") {
    return klinikAraclariListesi(b.anahtar)
      .filter((a) => !OZEL_ORTAK_ROTALAR.has(a.route))
      .map((a) => a.title);
  }
  return doktorAraclariListesi(b.anahtar)
    .filter((a) => a.branslar !== null)
    .map((a) => a.title);
}

const UNVAN = /^(?:(?:Prof|Doç|Op|Uzm|Dr|Dyt|Fzt|Psk|Ody)\.\s*)+/;

/**
 * The assistant's name without an academic title: the persona is software, and a "Prof. Dr." on a public page
 * could read as a human professor (standing rule: never present the assistant as a person).
 */
export function bransAsistanAdi(anahtar: string): string {
  return bransAsistanPersonasiBul(anahtar).tamAd.replace(UNVAN, "").trim();
}
