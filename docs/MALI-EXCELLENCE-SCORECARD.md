# Notya Mali — Excellence Scorecard (SMMM / "Derya" product)

Date: 2026-12-06 · Branch: `feat/mali-excellence-trio` · Owner: Claude (for Kaan)

Scores are **verified against the repo on current `origin/main`** (önce doğrula), not from assumption.
Each area: score NOW `/10`, the gaps to 10/10, the concrete time the müşavir saves, and what this PR
added. Scope: the mali vertical is **Türkiye-only** (SMMM profession, VUK/KDV/GVK/KVK/SGK/GİB/Tek Düzen)
and is **not** part of the 6 country doctor builds — exempt from country parity (nothing to carry).
Classification: all mali work is **mali-vertical** (its own product surface under `app/mali*`,
`app/dashboard/mali*`, `lib/mali/*`); it is NOT a doctor-branş change and nothing leaks into the 40
doctor branches.

> Honesty: OCR/vision + AI classification route through the existing `lib/ingestion/pipeline.ts` →
> `lib/ai/cagir.ts` per `ai-model-politikasi`. The KVKK overseas-model exposure is real and labelled
> (MALI-OCR-KVKK-01) — no claim of TR-resident processing that is not built. e-Beyan submission, GİB
> format push, Orka posting and Defter-Beyan are gated on external deps (see **MUST-GATE** at the
> bottom and `docs/OPEN-COMMITMENTS.md`); they ship as real scaffolds in a labelled "bağlantı
> bekliyor" state, never a faked integration. No invented numbers/customers; sample data is "Örnek".

---

## Summary table

| # | Area | NOW | After this PR | Headline gap to 10/10 |
|---|------|-----|---------------|------------------------|
| 1 | **Z Raporu** | 5 | **8** | bulk UI polish; Orka/DBS posting (gated) |
| 2 | **Fiş / gider belgesi** | 5 | **8** | more learned-account evidence; e-SMM/tevkifat depth |
| 3 | **Banka ekstresi mutabakat** | 6 | **8** | per-bank header packs; persisted line store |
| 4 | Belge toplama + müşteri portalı | 6 | **7** | portal missing-doc UI + auto-reminder scheduler |
| 5 | Beyan takvimi + e-beyan taslak | 5 | **6.5** | full beyanname drafts; GİB push (gated) |
| 6 | Bordro + SGK | 4 | **6.5** | APHB/e-bildirge XML; verified 2026 params |
| 7 | Uyum / MASAK / mevzuat | 5 | **6.5** | proactive mevzuat feed (gated); MASAK e-filing |
| 8 | **Derya (AI)** | 6 | **8.5** | Ayşe memory **ported 1:1**; revision-field map follow-up |

Prioritised build order (executed in this PR): **1 → 3 → 2** (the magic trio) → **8** (Derya's brain) →
4/5/6/7 depth. Remaining depth is logged, dated, in `docs/OPEN-COMMITMENTS.md`.

---

## 1. Z Raporu — NOW 5 → 8

**Verified current state.** `lib/ingestion/pipeline.ts` extracts Z-report fields (ÖKC type, date, Z no,
per-rate KDV, nakit/kart) via the AI path, validates KDV arithmetic (`validateMali`), scores
confidence and self-corrects. **Gap:** no Z→fiş/yevmiye taslağı, dip-toplam only checked KDV
arithmetic (not Σ-rows = total, not nakit+kart = total), no bulk exception surfacing.

**Added.** `lib/mali/muhasebe/zRaporu.ts` — `zRaporuDogrula` (full dip-toplam: per-rate matrah+KDV
foots to the reported total, nakit+kart = total, legal-rate check, per-rate KDV arithmetic);
`zRaporuFisTaslagi` (balanced sales voucher: debit Kasa + 108 POS, credit 600/391 **per rate**, throws
`FisDengeHatasi` on imbalance, reuses the #738 money + voucher types); `zRaporuGirdiHazirla` (maps the
pipeline's loose JSON → strict kuruş/bp). Wired in `/api/mali/fis-taslak` + the Sihirli Üçlü page +
Derya's batch exception summary ("14 Z raporu geldi, 12'sini işledim, 2'si eksik"). Tests:
`zRaporu.test.ts` (12).

**Time saved.** ~8 dk/Z raporu (manual KDV split + voucher keying) → seconds. A kafe with 26 days ≈
**3.5 saat/ay/mükellef**.

**To 10/10.** Bulk review UI; auto-post to the ledger once Orka/Defter-Beyan posting is live (gated).

## 2. Fiş / gider belgesi — NOW 5 → 8

**Verified.** Pipeline reads slips with thermal/low-quality tolerance (`kagit_fatura` prompt) + a
second correction pass. **Gap:** no learned hesap-kodu suggestion, no auto purchase voucher, no KKEG
wiring from the read text.

**Added.** `lib/mali/muhasebe/hesapKoduOgrenme.ts` (learns the expense account from the office's own
approved history, Turkish-folded supplier match, earned confidence, returns null rather than guess);
`lib/mali/muhasebe/giderFisi.ts` (purchase voucher via the #738 `fisMotoru`, account from the learned
suggestion, binek-araç KKEG applied only when a **registered plate** is found in the text, a confidence
gate that leaves low-confidence drafts for the müşavir). Store: migration `227` adds
`mali_hesap_kodu_ogrenme`; `/api/mali/hesap-kodu` (GET suggest / POST learn),
`/api/mali/fis-taslak`. Tests: `hesapKoduOgrenme.test.ts` (6), `giderFisi.test.ts` (7).

**Time saved.** ~4 dk/fiş → seconds for the confident ones; the rest arrive pre-drafted.

**To 10/10.** More learned evidence over time; e-SMM stopaj codes + the open tevkifat scenarios
(already logged under the #738 commitments).

## 3. Banka ekstresi mutabakat — NOW 6 → 8

**Verified.** `lib/mali/muhasebe/ekstre.ts` is a genuinely strong parser (MT940 + Turkish-header
Excel/CSV, signed kuruş, balance-direction check, per-line idempotency, reject-unknown).
`/api/mali/mutabakat` reconciles Z-vs-banka **by day**. **Gap:** no line classification, no
line→document matching, no "mükellefe sor", no line-level report.

**Added.** `lib/mali/muhasebe/bankaEslesme.ts` — `satiriSiniflandir` (POS tahsilat, komisyon, kira,
maaş, SGK, vergi, stopaj, faiz, EFT/havale, masraf, nakit çekim), `satiriEslestir` (amount+date match,
direction-aware, T+1..T+3 POS window, `coklu` when ambiguous), `mutabakatRaporu` (full report, farklar
flagged, komisyon/masraf correctly NOT treated as a gap, "mükellefe sor" list). Wired in
`/api/mali/banka-eslesme` + the Sihirli Üçlü page (red fark rows). Tests: `bankaEslesme.test.ts` (11).

**Time saved.** ~6 dk/ekstre of manual line-by-line cross-check → seconds.

**To 10/10.** Per-bank header packs for odd exports; a persisted parsed-line store so matches survive.

## 4. Belge toplama + müşteri portalı — NOW 6 → 7

**Verified.** `musteriPortalEngine` (secure per-mükellef token), `/portal/mali/[token]`, intake,
`whatsappEngine`, `portalRateLimit`. **Gap:** missing-doc detection + smart, Derya-written reminders.

**Added.** `lib/mali/muhasebe/eksikBelge.ts` — expected monthly doc set per işletme type vs received →
missing list + a Derya-written reminder for the mükellef (incl. sparse-daily-Z detection). Tests:
`eksikBelge.test.ts` (4). **To 10/10:** portal UI surface + an auto-reminder scheduler (logged).

## 5. Beyan takvimi + e-beyan taslak — NOW 5 → 6.5

**Verified.** `beyanTakvimiEngine` (per-mükellef upcoming KDV/Muhtasar/Kurumlar + critical flags),
`eBeyanEngine` (GİB token/gönder/sorgula — **live fetch scaffold, needs the integrator agreement**).
**Gap:** a pre-submission format gate; full beyanname drafts.

**Added.** `lib/mali/muhasebe/beyanDogrula.ts` — `kdvBeyanDogrula` (VKN, period format + not-future,
non-negative figures, net arithmetic, payable cross-check, 26th-of-next-month hint). Submission stays
with the müşavir. Tests: `beyanDogrula.test.ts` (4). **To 10/10:** draft every beyanname type; GİB push
(gated — MUST-GATE).

## 6. Bordro + SGK — NOW 4 → 6.5

**Verified.** `bordroEngine` (single employee, in-repo 2026 params), `parseExcelPuantaj`. **Gap:**
puantaj→payroll run, SGK bildirim-level totals.

**Added.** `lib/mali/muhasebe/bordroToplu.ts` — `topluBordro` rolls a whole puantaj run up to
APHB-level totals (SGK matrah/işçi/işveren, muhtasar GV, damga, net, employer cost), flags eksik-gün
employees without guessing a code (reuses `hesaplaBordro`, no re-typed params). Tests:
`bordroToplu.test.ts` (3). **To 10/10:** APHB/e-bildirge XML; a dated 2026 parameter table verified
against the official sources.

## 7. Uyum / MASAK / mevzuat — NOW 5 → 6.5

**Verified.** `masakEngine` (30.000 TL threshold, monthly check, bildirim dates). **Gap:**
cross-transaction suspicious patterns; proactive mevzuat-change alerts.

**Added.** `lib/mali/muhasebe/masakDesen.ts` — `masakDesenBul` (structuring/bölme, round-amount
clustering, repeated sub-threshold cash; flags for the müşavir, never files). Tests:
`masakDesen.test.ts` (4). **To 10/10:** a proactive mevzuat feed (external, gated) and MASAK e-filing.

## 8. Derya (AI) — NOW 6 → 8.5

**Verified.** Voice path is **LOCKED + strong** (SES-OMURGA-V2); `maliPersonaEngine` had only a light
`sessionsCompleted>=5` learned block — NOT the doctor-side Ayşe brain.

**Added — Derya's brain = Ayşe's brain, 1:1.** `lib/mali/derya/beyin.ts` **reuses** the shared,
domain-neutral Ayşe memory/colleague engines from `lib/doktor/hafiza.ts` + `lib/doktor/ogrenme/*`
(re-exported unchanged: `asamaBul` — meslektaş at session 10, ortak at 30; `ivmeHesapla`,
`rutinTuret`, `duzeltmeAnaliz`, `karsilamaSecimi`) and **injects the mali domain** (müşavir = the
doctor analog, mükellef = the patient analog, VUK/KDV/GVK/KVK/SGK/MASAK anchors + expert-SMMM rules).
It is NOT a fork — the stage/learning engines are the same code. Mali-worded stage rules keep the
Ayşe honesty rule (no fake familiarity when nothing has been learned). Wired into
`maliPersonaEngine.buildMaliSystemPromptParcalari` and the (unlocked) `/api/asistan/mali-chat` route,
which now loads the relationship + memory via the shared `hafizaYukle`/`seansIsle` keyed by the
müşavir id (best-effort: Derya still works if memory is unreachable). Plus `lib/mali/derya/otomasyon.ts`
(colleague exception summary) + `zamanKazanci.ts` (time-saved model). The LOCKED voice engine was NOT
touched (`ses-kilit.json` stays 42/unchanged). Tests: `beyin.test.ts` (8), `otomasyon.test.ts` (8).

**To 10/10.** Map the shared revision-learning field taxonomy (SOAP-named) onto mali note fields
(MALI-DERYA-REVIZYON-01), and surface the colleague memory in the mali console UI.

---

## MUST-GATE / OPEN TO DISCUSS (cannot be completed without Kaan / an external dep / a founder decision)

1. **MALI-OCR-KVKK-01** — OCR/vision + AI document reading goes to an overseas model (OpenRouter).
   TR-resident processing is NOT built. Options to discuss: a TR-resident OCR/vision provider, or an
   explicit KVKK açık rıza + aydınlatma flow. Until decided, the exposure stays labelled, not hidden.
2. **MALI-ENTEGRATOR-01 (GİB e-Beyan push + format)** — `eBeyanEngine` posts to `ebeyan.gib.gov.tr`
   but needs a real **özel entegratör / GİB** agreement + credentials. Built to the edge; submission is
   drafted + format-checked only (`beyanDogrula`), "bağlantı bekliyor". Needs Kaan's provider choice.
3. **MALI-ORKA-01 (Orka posting)** — the fiş taslakları are generated and reviewable but not posted to
   Orka; the connector scaffold is in a connection-pending state. Needs Orka API access.
4. **MALI-DBS-01 (Defter-Beyan Sistemi)** — basit usul / işletme defteri posting needs DBS access.
5. **227 migration apply** — `lib/db/migrations/227_mali_sihirli_uclu.sql` (learned-account table +
   fiş draft columns) is written but NOT applied to prod. The fiş drafts persist in `analiz_json`
   today (works without it); the **learning store** needs the table. Apply via the documented Supabase
   path + verify, then flip MALI-SIHIRLI-UCLU-01 to applied.
6. **Verified 2026 SGK / gelir-vergisi parameters** — `bordroEngine` holds in-repo figures; confirm the
   current year's asgari ücret, SGK tavan/taban, GV dilimleri and damga against the official sources
   (none fabricated here — I reused what is in the repo).
7. **FOUNDER-LOCK note** — nothing in this work required a locked (`ses-kilit.json`) file; the voice
   engine and `mali-signed-url` route were untouched. If Derya's brain is ever to drive the VOICE
   reply path (not just text), that touches locked files → stop and get Kaan's written "go".
