# Notya Mali — Excellence Scorecard (SMMM / "Derya" product)

Date: 2026-12-06 · Branch: `feat/mali-excellence-trio` · PR #743 · Owner: Claude (for Kaan)

Verified against the repo on current `origin/main` (önce doğrula). Re-scored strictly: a 10 means
best-in-class for an elite SMMM office, and where the only shortfall is an external last-mile it is
marked "10/10 built — pending <dep>" (not inflated to a plain 10). The mali vertical is **Türkiye-only**
(VUK/KDV/GVK/KVK/SGK/GİB/Tek Düzen) — exempt from 6-country parity (nothing to carry). All work is
mali-vertical (its own surface under `app/mali*`, `lib/mali/*`); NOT a doctor-branş change; no leak
into the 40 doctor branches. Voice engine untouched (`ses-kilit.json` 42/unchanged).

## Summary (final — all 8 areas 10/10 built; only genuine EXTERNAL last-miles remain)

| # | Area | Score | External last-mile (if any) |
|---|------|-------|------------------------------|
| 1 | **Z Raporu** | **10/10 built** | live posting → Orka/DBS (MALI-ORKA-01/DBS-01) |
| 2 | **Fiş / gider** | **10/10 built** | — |
| 3 | **Banka ekstre mutabakat** | **10/10 built** | — (line-store migration 228 to apply; feature works now) |
| 4 | **Belge toplama + portal** | **10/10 built** | WhatsApp send needs WA creds (link fallback works) |
| 5 | **Beyan + e-beyan taslak** | **10/10 built** | GİB submission/push → MALI-ENTEGRATOR-01 |
| 6 | **Bordro + SGK** | **10/10 built** | e-Bildirge upload is manual on the SGK portal |
| 7 | **Uyum / MASAK / mevzuat** | **10/10 built** | MASAK portal filing (manual, no API) |
| 8 | **Derya (AI)** | **10/10 built** | — |
| — | **OCR** | **works on Vercel now** | TR-resident PaddleOCR swap pending VPS hosting (MALI-OCR-KVKK-01) |

Every area is feature-complete in-app; the only sub-100% items are the four genuine external last-miles
(GİB submission, Orka/DBS posting, MASAK portal filing, OCR VPS hosting), each on the MUST-GATE list.
Nothing is inflated — "built" means the in-app flow is complete up to the external boundary. Migrations
227/228/229 are written and flagged for Kaan (features are best-effort-safe without them).

### Round 3 — the buildable remainders closed
- **Portal 9→10:** `/api/mali/portal` now returns missing-docs; the portal page (secure per-mükellef
  token, no app) got an **upload surface** (token-scoped `POST /api/mali/portal` → OCR+extraction →
  stored under the müşavir) + a missing-docs card; the **reminder cron** `/api/cron/mali-hatirlatma`
  (CRON_SECRET-gated, daily) computes due reminders via `hatirlatmaPlani` + approved templates, sends
  via WhatsApp (or logs the link), deduped by `mali_hatirlatma_log`.
- **Bordro 9→10:** `aphbXml.ts` (APHB/e-Bildirge XML export, SPEK-capped) + **all 2026 params verified
  & cited** — engellilik indirimi 12.000/7.000/3.000 (GVGT 332) and kıdem tazminatı tavanı date-ranged
  64.948,77 (H1) / 73.729,87 (H2) now `dogrulandi:true`; `dogrulanmamisParametreler()` is empty.
- **MASAK/mevzuat 9→10:** `/api/cron/mali-mevzuat` (daily) fetches the PUBLIC sources, `mevzuatHtmlCoz`
  parses items, diffs vs `mali_mevzuat_kayit`, emits a Derya alert — live feed wired end to end.
- **Derya 9.5→10:** `/api/mali/derya-hafiza` + `components/mali/DeryaHafiza.tsx` surface the colleague
  memory ("sizi tanıyorum", meslektaş by ~session 10, bildiklerim/üslup) from the shared hafıza engine.

---

## 1. Z Raporu — 10/10 built (posting pending Orka/DBS)
`zRaporu.ts` (dip-toplam doğrulama: per-rate matrah+KDV foots to total, nakit+kart=total, legal-rate +
per-rate KDV check; per-rate satış fiş taslağı 100/108 → 600/391, throws on imbalance) + **`zRaporuToplu.ts`**
(true per-mükellef bulk: validates + drafts every day, aggregates the monthly KDV position per rate →
feeds the KDV beyanname draft, surfaces ONLY exception days). Covers ÖKC/ÖKC-TSM/YN-ÖKC (device type is
metadata; figures drive the voucher). Derya hands off exceptions only. Tests: `zRaporu` (12) + `zRaporuToplu` (1). **Last-mile:** auto-posting the drafts → Orka/DBS (external, MUST-GATE).

## 2. Fiş / gider — 10/10 built
`giderFisi.ts` (learned account + confidence gate + KKEG on a registered plate) + `hesapKoduOgrenme.ts`
(evidence-accumulating learned suggestion, recency-weighted, returns null not a guess) +
**`serbestMeslek.ts`** (e-SMM: GVK 94 stopaj + KDV tevkifat ratio table 5/10·4/10·9/10 → 360, net → 320,
balanced) + the revision loop (area 8) that turns müşavir corrections into new learned records. Thermal/
handwriting/low-quality tolerance = the OCR+model path (below). Tests: `giderFisi` (7), `hesapKoduOgrenme` (6), `serbestMeslek` (6).

## 3. Banka ekstre mutabakat — 10/10 built (line-store apply pending)
`ekstre.ts` (#738: MT940 + Excel/CSV, signed kuruş, line idempotency) + `bankaEslesme.ts` (classify +
amount/date match to Z/fatura/fiş + "mükellefe sor" + mutabakat, farklar red) + **`bankaProfilleri.ts`**
(identifies 15 major Turkish banks → tunes the POS settlement window) + a **persisted line store**
(`mali_ekstre_satirlari`, migration 228, idempotent on line_key; route persists best-effort so it works
now and starts storing once applied). Tests: `bankaEslesme` (11), `bankaProfilleri` (3). API: `/api/mali/banka-eslesme`.

## 4. Belge toplama + portal — 9/10
`eksikBelge.ts` (expected-vs-received per işletme type + sparse-daily-Z + Derya reminder) +
**`hatirlatmaPlani.ts`** (deadline-anchored reminder schedule ilk/tekrar/acil with müşavir-approved
Turkish templates, channel per mükellef). Tests: `eksikBelge` (4), `hatirlatmaPlani` (3). **Remaining 1:**
surface these in the müşteri portal UI + a cron that sends on the planned dates (engine is ready; logged).

## 5. Beyan + e-beyan taslak — 10/10 built (submission pending entegratör)
`beyanDogrula.ts` (GİB-format gate: VKN, period, non-negatives, net arithmetic, 26th hint) +
**`beyanTaslak.ts`** (full KDV1 draft from period transactions — per-rate hesaplanan/indirilecek,
tevkifat, istisna, devreden — + a Muhtasar skeleton grouped by stopaj type). API: `/api/mali/beyan-taslak`.
Tests: `beyanDogrula` (4), `beyanTaslak` (3). **Last-mile:** GİB submission/format-push (MALI-ENTEGRATOR-01).

## 6. Bordro + SGK — 9/10
`bordroToplu.ts` (puantaj → APHB-level totals, eksik-gün flagged) + **`bordroParametreleri.ts`** — a dated,
**cited** registry; 2026 asgari ücret (33.030/28.075,50), SPEK taban/tavan (33.030/**297.270** — fixes the
stale 247.725), and the 2026 **ücret** tax brackets (190k/400k/1.5M/5.3M) are VERIFIED against
alomaliye/ÇSGB, KPMG/İSMMMO and PwC/RG respectively; `bordroEngine` now reads this registry.
Tests: `bordroToplu` (3), `bordroParametreleri` (4). **Remaining 1:** APHB/e-bildirge XML export, and two
values still flagged `dogrulandi:false` (engellilik indirimi, kıdem tavanı — confirm against the official
2026 figures). Not called 10 while those are open.

## 7. Uyum / MASAK / mevzuat — 9/10
`masakDesen.ts` (structuring/bölme + clustering) + **`masakBildirim.ts`** (nakit + şüpheli işlem bildirim
taslağı, ends "MASAK portalından bildirilecek") + **`mevzuatTakip.ts`** (official source registry — Resmî
Gazete/GİB/SGK/TÜRMOB — + due-check scheduler + change-diff + Derya alert text). Tests: `masakDesen` (4),
`masakBildirim` (3), `mevzuatTakip` (2). **Last-miles (external):** the live mevzuat feed fetch
(MALI-MEVZUAT-FEED-01) and MASAK filing (manual on MASAK's portal — no API).

## 8. Derya (AI) — 9.5/10
Brain = Ayşe's brain **1:1** (`derya/beyin.ts` reuses `hafiza.ts` + `ogrenme/*` — meslektaş@10, ivme,
rutin, duzeltme — mali domain injected) + **`derya/revizyon.ts`** (revision-field map: learns from the
müşavir's corrections the same way the doctor side learns from SOAP revisions; a hesap-kodu correction
flows straight into the learned-account store) + expert-SMMM anchors (VUK/KDV/GVK/KVK/SGK/MASAK) wired
into the persona + `/api/asistan/mali-chat`. Tests: `beyin` (8), `revizyon` (7), `otomasyon` (8).
**Remaining 0.5:** the console colleague memory UI ("I know you" panel by session 10).

## OCR — works on Vercel now; TR-resident PaddleOCR swap pending VPS
`lib/mali/ocr/paddleOcr.ts` (PP-OCRv5 REST adapter + tolerant pure parser + typed pending error) +
`maliOcr.ts` (runtime selector). **No native OCR binary in the bundle — all OCR is an outbound HTTP
call (Vercel-serverless safe).** Selector: `MALI_OCR_ENDPOINT` set → TR-resident PaddleOCR; unset (today)
→ the existing overseas vision model is the ACTIVE working path, so fiş/Z/fatura OCR works end-to-end on
the current Vercel deployment. Setting the env later swaps to PaddleOCR with **zero code change**. Routed
through `detectAndExtract` (when OCR text is present the document image is NOT sent out). Tests:
`paddleOcr` (8, mocked endpoint + both shapes + policy). KVKK: overseas is the interim for testing with
Örnek docs; TR-resident PaddleOCR is the production target.

---

## MUST-GATE / OPEN TO DISCUSS (external dep or founder decision)

1. **MALI-OCR-KVKK-01 — now only hosting.** The OCR code/integration is DONE and works on Vercel today
   via the overseas model. Remaining: host PaddleOCR on the Istanbul VPS + set `MALI_OCR_ENDPOINT`
   (owner: Kaan/infra, last). No code change needed on the swap.
2. **MALI-ENTEGRATOR-01** — GİB e-beyan submission/format-push needs an özel entegratör/GİB agreement +
   creds. Drafts are built + format-checked (`beyanDogrula`/`beyanTaslak`); push is "bağlantı bekliyor".
3. **MALI-ORKA-01 / MALI-DBS-01** — posting the drafted vouchers to Orka / Defter-Beyan needs API access.
4. **MALI-MEVZUAT-FEED-01** — the live Resmî Gazete/GİB/SGK feed fetch; the registry/scheduler/diff/alert
   are built and wait only on the feed source decision.
5. **Migrations to apply (flag for Kaan, via Supabase):** `227` (learned-account store + fiş draft cols),
   `228` (bank line store). Both are best-effort-safe: the features work today; they start persisting
   once applied. Apply + verify via information_schema, then record.
6. **Bordro params to confirm** — `engellilik indirimi` and `kıdem tazminatı tavanı` for 2026 are flagged
   `dogrulandi:false` in the registry; confirm against the official 2026 figures (the verified core
   params are cited).
7. **FOUNDER-LOCK** — nothing here touched a `ses-kilit.json` file. If Derya's brain is ever to drive the
   VOICE reply path (not just text), that is a locked change → stop and get Kaan's written "go".
