# Mali (müşavir) vertical — Erguvan requirements gap analysis

**Date:** 2026-12-06 · **Author:** Claude (Opus 4.8) · **Branch:** `feat/mali-gap-kapatma`

## What this is

Dr. Gökhan's "Erguvan" document (`/mnt/user-data/uploads/...PROMPT.md`, ~812 lines) is a full
functional spec for a Turkish **mali müşavir** (SMMM/YMM accounting-office) SaaS. It happens to
describe a standalone .NET 10 / React stack; **that stack is ignored**. This analysis treats the
document purely as a *requirements* spec and maps every capability onto Notya's existing **mali**
vertical (`notya.io/mali`, `lib/mali/*`, `app/mali*`, `app/dashboard/mali/*`), which is built in
Notya's own Next.js/TS + Supabase shared architecture.

Status legend — verified against the actual repo code and behaviour (önce-doğrula), never assumed:

- **Var** — exists and works in the mali vertical today (file proof given).
- **Kısmi** — partially present; the gap is named.
- **Yok** — not present in the mali vertical.

Priority — **P0** foundational (other features depend on it), **P1** high-value, **P2** later.

> Scope note on classification (`cross-specialty-parity` / `specialty-doktor-araclari`): every item
> here is **mali-vertical-specific**. None of it is a core doctor-application change and none of it
> touches the 30 medical branches or 10 Özel Branşlar. Mali tools live only under `/mali-tools` and
> `lib/mali/*`; they never render in a medical branch, and medical tools never render in mali. The
> "base vs branş" classification in `specialty-doktor-araclari` is about the *doctor* tool registry
> (`ORTAK_DOKTOR_ARACLARI` / `BRANS_DOKTOR_ARACLARI`), which is a separate vertical from mali.

> Country-parity note: Erguvan is a Türkiye-market mali müşavir product. Almost all of it is
> **Türkiye-only regulatory mechanics** (GİB, UBL-TR, Defter-Beyan, KDV/tevkifat/KKEG, Orka). Per
> `.cursor/rules/ulke-paritesi-duzeltme.mdc` those are EXEMPT from six-country parity, and per the
> country carry-over queue rule core/shared changes ship to Türkiye (`main`) first with a queue
> entry. Mali is not offered in the us/gb/ca/au/nz/uz builds, so nothing here ports to them.

---

## §1 Product / §4 architecture

The spec's product sentence is: collect taxpayers' e-Fatura/e-Arşiv/e-SMM/bank statements/expense
receipts/Z-reports → read → map to chart of accounts → turn into a **double-entry accounting
voucher (muhasebe fişi)** → push to the office's accounting program (Orka) or GİB Defter-Beyan;
plus risk analysis and reporting.

| Capability | Notya mali status | Proof / recommendation | Pri |
|---|---|---|---|
| Multi-tenant office (müşavir) isolation (RLS) | **Var** | `lib/db/migrations/094_rls_mali_avukat_kilidi.sql`; every mali row keys on `musavir_id`. The Erguvan "office = tenant" model maps to Notya's `musavir_id`. | — |
| Document ingestion (collect → read) | **Kısmi** | `lib/ingestion/pipeline.ts` does AI OCR/extraction (z_raporu, efatura, kağıt fatura, banka, kira, puantaj) → `mali_belgeler` + `normalized_transactions` with confidence scoring + self-correct. Gap: no chart-of-accounts mapping and no voucher output (see §8). | — |
| Map to chart of accounts → voucher (fiş) | **Yok** | No `cari`, no `hesap kodu`, no double-entry voucher anywhere in `lib/mali`/`app/*/mali`. This is the heart of Erguvan and the biggest real gap. Build a voucher engine. | **P0** |
| Push to accounting program (Orka) | **Yok** | No `IAccountingConnector`, no Orka client. Build a typed connector scaffold (official API only). | **P0** |
| Integer-kuruş decimal money math | **Var (reusable)** | `lib/accounting/ledger/money.ts` (assertKurus/addKurus/roundKurus, "1.234,56 ₺"). Reuse it for the voucher engine — do not re-implement. | — |

---

## §5 Users, roles, menu / §6 modules & screens

| Capability | Status | Proof / recommendation | Pri |
|---|---|---|---|
| Müşavir login + session | **Var** | `app/giris/mali`, `app/session/mali`, portal token auth (`lib/portal/toolsUi`). | — |
| Taxpayer (müşteri) management | **Var** | `app/dashboard/mali/musteriler`, `app/dashboard/mali/musteri-ekle`, `app/api/mali/musteriler`. | — |
| Taxpayer card: VKN(10)/TCKN(11) algorithmic validation | **Yok** | No VKN/TCKN validator exists (`grep` finds only `assertNoTckn` for pseudonymization). Add pure validators. | **P0** |
| Firma türü (bilanço/işletme/serbest meslek/basit usul/Defter-Beyan) field | **Yok** | Not on the müşteri record. Add as taxpayer attribute (drives Defter-Beyan + voucher defaults). | **P1** |
| Vehicle (araç) registry per taxpayer + binek plate flag | **Yok** | No vehicle concept. Needed for KKEG auto-detection (§15.3). Add. | **P1** |
| Chart of accounts (hesap planı, Tek Düzen) import/search | **Yok** | None. Add default Tek Düzen Hesap Planı (overridable), later Excel/CSV import. | **P0** |
| Cari (current-account) selection order | **Yok** | None. The voucher engine needs at least a basic cari resolution (VKN match → default). | **P1** |
| Invoice-processing (fişleştirme) screen | **Yok** | `app/dashboard/mali/review` is a *confidence* review of extracted fields, not a voucher form. Build voucher preview (P0 engine first, UI later). | P2 (UI) |
| Mali Araçları tiles | **Var** (static list) | `app/mali-tools/page.tsx` — a hardcoded `TOOLS` array (Bordro, Beyan Takvimi, MASAK, GİB e-Beyan, e-Devlet, Portal, Enflasyon, Vergi Cezası). Not the doctor classify registry. Add missing mali tools here (e.g. KKEG). | **P1** |
| Ctrl+K search, help assistant | **Var** (assistant) | `app/asistan/mali`, Derya persona (`lib/mali/maliPersonaEngine.ts`). | — |

---

## §7 Document sources

| Capability | Status | Proof / recommendation | Pri |
|---|---|---|---|
| Özel entegratör collection (`IInvoiceSourceConnector`) | **Yok** | No integrator source connector in mali. (`lib/accounting/ebelge/*` is the *doctor's own e-belge issuing* side, not müşavir collection.) Add a vendor-agnostic source interface; adapters only on verified official APIs. | **P1** |
| GİB sources (e-Fatura/e-Arşiv/e-SMM/e-Müstahsil pull) | **Yok** | None. Türkiye-only regulatory; requires official auth chain + ADR. Scaffold + record what's needed. | P2 |
| UBL-TR XML upload | **Kısmi** | `pipeline.ts::parseEFaturaXML` is a *regex* extractor (IssueDate/PayableAmount/TaxAmount/UUID) — not GİB XSD + schematron validation, no ZIP batch, no ETTN duplicate guard, assumed ProfileID mapping. Harden later. | **P1** |
| Bank statement (banka ekstresi) | **Kısmi** | `pipeline.ts` "banka" prompt turns a statement *image* into period totals via AI. No structured MT940/Excel/CSV line parsing, no IBAN/currency/balance validation, no per-line idempotency. Add a real parser. | **P1** |
| Expense receipt / Z-report (görsel/PDF) | **Var** | `pipeline.ts` handles z_raporu + kağıt_fatura with per-field confidence + self-correction. | — |
| ÖKC akaryakıt fişleri (plate-based GİB pull) | **Yok** | None; Türkiye-only GİB service, auth unverified. Record. | P2 |

---

## §8 Voucher generation & transfer

| Capability | Status | Proof / recommendation | Pri |
|---|---|---|---|
| Voucher engine (matrah/KDV/iskonto/tevkifat/stopaj/KKEG/rounding; **borç = alacak** or reject) | **Yok** | None. **Core build.** Pure engine over integer-kuruş money. | **P0** |
| Tek Düzen defaults (153/7xx+191+320 alış; 120+600+391 satış; 689 KKEG), overridable | **Yok** | Add as reference constants, not hard-coded in logic. | **P0** |
| Document state machine (Gelen→İşlendi→Onaylandı→Kuyrukta→Aktarıldı) | **Kısmi** | `normalized_transactions.mutabakat_durumu` + `onaylandi` are ad-hoc flags; no explicit state machine with guarded transitions + audit. Add. | **P1** |
| Transfer queue (idempotent, retry, no-retry-on-auth) | **Yok** | None (depends on Orka connector). | P2 |
| Yevmiye Excel export (agent-less first value) | **Kısmi** | `lib/accounting/reports/musavirExport.*` exists for the *doctor* billing side, not mali vouchers. Add a mali yevmiye export once the voucher engine lands. | **P1** |
| Defter-Beyan transfer | **Yok** | Türkiye-only; needs DBS "Dış Sistem Kullanıcısı" API KEY/SECRET + ADR. Scaffold + record. | P2 |

---

## §9 Accounting programs & Orka

| Capability | Status | Proof / recommendation | Pri |
|---|---|---|---|
| `IAccountingConnector` common interface | **Yok** | Add (connection test, company list, chart pull, account/cari create, voucher write w/ idempotency key, status read; **no delete** — Orka has no delete endpoint). | **P0** |
| Orka adapter (official HTTP+JSON API, §9.2) | **Yok** | Build a **typed client scaffold** against the documented endpoints (`/Auth/Login`, `GetCompanyCodes`, `SetCompanyCode`, `AddDetailedReceipts`, …) with an explicit **"connection pending"** state — never fabricate a live result. Notya has no Windows desktop agent, so adapt to a server-side connector (base URL + encrypted credentials via `lib/accounting/vault.ts` pattern). Record credential/partnership needs. | **P0** scaffold |
| Duplicate-write guard (`TransferKey`) | **Yok** | Design into the connector/queue (idempotency: ETTN + voucher-hash + target). | P2 |

---

## §10 Bank

| Capability | Status | Proof / recommendation | Pri |
|---|---|---|---|
| Bank accounts per taxpayer (IBAN mod-97, currency, 102.xx) | **Yok** | Add (IBAN validator is the dependency). | **P1** |
| Statement parsing (MT940 / Excel .xlsx+.xls / CSV; Turkish-header detection; IBAN/currency/balance checks; reject unknown) | **Yok** | Build a real structured parser (the `xlsx` dep is already present). | **P1** |
| Line idempotency (file SHA-256 + `line_key`) | **Yok** | Add in the parser. | **P1** |
| Counter-account suggestion + open-invoice match | **Kısmi** | `app/api/mali/mutabakat` reconciles Z-total vs banka-total per day — not line→invoice matching. Different feature; keep it, add matching later. | P2 |

---

## §11 Analysis robot (detectors)

| Capability | Status | Proof / recommendation | Pri |
|---|---|---|---|
| Duplicate-invoice detector | **Yok** | Add (same ETTN; or same satıcı+tutar+gün). | **P1** |
| Invalid-KDV-rate detector **with rounding tolerance** | **Kısmi** | `pipeline.ts::validateMali` flags non-{1,10,20} rates at ingest with **no tolerance** (so 20.02% rounding noise false-positives). Add a tolerant detector. | **P1** |
| Tevkifat-inconsistency detector | **Yok** | Add (flagged tevkifat but amount 0, or vice-versa). | **P1** |
| MASAK 30.000 TL cash threshold | **Var** | `lib/mali/masakEngine.ts`, `/mali-tools/masak`. | — |
| Z-vs-POS/bank reconciliation | **Var** | `app/api/mali/mutabakat`. | — |
| SMİYB (fake-document) list, bulk-cancel, invoice-sequence gap | **Yok** | Türkiye-only sources unverified. Record. | P2 |
| Internal-control detectors (post-close edits, segregation of duties) | **Yok** | Depends on a month-close list (§13.4). Record. | P2 |

---

## §12 Reports

| Capability | Status | Proof / recommendation | Pri |
|---|---|---|---|
| KDV summary / report | **Var** | `app/api/mali/kdv-ozet`. | — |
| Monthly taxpayer report | **Var** | `app/api/mali/aylik-rapor`, `app/dashboard/mali/aylik-rapor`. | — |
| İndirilecek KDV list (İVD upload format) | **Yok** | Add once voucher engine lands (needs account-mapped alış lines). | P2 |
| Yevmiye (general-journal Excel) | **Kısmi** | see §8. | **P1** |

---

## §13 Differentiators

| Capability | Status | Proof / recommendation | Pri |
|---|---|---|---|
| Declaration calendar / son-tarih takvimi | **Kısmi (Var-ish)** | `lib/mali/beyanTakvimiEngine.ts`, `/mali-tools/takvim` cover upcoming KDV/Muhtasar/kurumlar dates. Month-close checklist + task mgmt not built. | P2 |
| Customer portal | **Var** | `lib/mali/musteriPortalEngine.ts`, `app/portal/mali/[token]`, `/mali-tools/portal`. | — |
| Multi-channel intake (e-mail/WhatsApp) | **Kısmi** | `lib/mali/whatsappEngine.ts` + `app/api/mali/whatsapp`; e-mail/folder-watch not built. | P2 |
| Bordro / payroll | **Var** | `lib/mali/bordroEngine.ts`, `/mali-tools/bordro`. | — |
| Inflation accounting, tax-penalty calc | **Var** | `/mali-tools/enflasyon`, `/mali-tools/vergi-cezasi`. | — |
| Bank reconciliation worksheet, period-end adjustments, financial statements, audit file | **Yok** | Depend on reading the accounting program's trial balance (Orka §18 O9). Record. | P2 |

---

## §15 Domain rules

| Capability | Status | Proof / recommendation | Pri |
|---|---|---|---|
| Date-ranged KDV/tevkifat/stopaj tables (not hard-coded) | **Kısmi** | Rates are hard-coded as prose in `pipeline.ts` DERYA_SYSTEM and `lib/accounting/stopaj.ts` (kira/SM %20 etc.). Add date-ranged reference tables for the voucher engine. | **P1** |
| VKN/TCKN/IBAN/plaka validation | **Yok** | Add pure validators. | **P0** |
| **Binek araç KKEG (%30, from 2020-01-01)** — GVK 40/1-5, KVK 11/1-b, 7194 | **Yok** | Build a date-ranged `kkeg` table + registered-plate-in-invoice detection + apply to matrah **and** KDV; "Otomatik (%30)" with plate+reason. High-value, self-contained, clinically-cited domain feature. | **P1** |

---

## Executive summary

**What Notya's mali vertical already covers well.** It is a real, shipped SMMM assistant product:
multi-tenant müşavir isolation (RLS), taxpayer management, an AI document-ingestion pipeline that
reads Z-reports / invoices / receipts / bank-statement images / payroll sheets into
`normalized_transactions` with confidence scoring and a self-correction pass, a Z-vs-POS/bank
reconciliation, KDV and monthly reports, a customer portal, a WhatsApp channel, and a set of
calculators (Bordro, Beyan Takvimi, MASAK, inflation, tax-penalty, e-Beyan/e-Devlet guides). It also
already has a reusable integer-kuruş money library (`lib/accounting/ledger/money.ts`).

**The biggest real gaps** are the accounting *core* that makes Erguvan an accounting-office product
rather than an assistant: (1) there is **no chart of accounts, no cari, and no double-entry voucher
(muhasebe fişi) engine** — the pipeline normalises transactions but never produces balanced
debit/credit vouchers; (2) there is **no accounting-program connector** (no `IAccountingConnector`,
no Orka client); (3) there are **no VKN/TCKN/IBAN/plate validators**; (4) there is **no binek-araç
KKEG** mechanism; (5) bank-statement handling and UBL-TR handling are AI-approximate, not structured
parsers.

**Recommended build order (this job closes the P0 + self-contained P1 foundation).**
1. **P0 — domain validators** (`lib/mali/muhasebe/dogrulama.ts`): VKN, TCKN, IBAN mod-97, plaka.
2. **P0 — chart of accounts defaults** (`hesapPlani.ts`): Tek Düzen defaults, overridable.
3. **P0 — voucher engine** (`fisMotoru.ts`): matrah/KDV/iskonto/tevkifat/stopaj/KKEG lines,
   Tek Düzen defaults, borç = alacak or reject, over the reused kuruş money lib.
4. **P1 — binek KKEG** (`kkeg.ts`): date-ranged %30-from-2020 table + plate detection + apply to
   matrah & KDV; surfaced as a Mali Araçları tile `/mali-tools/kkeg`.
5. **P1 — bank statement parser** (`ekstre.ts`): MT940 + Turkish-header Excel/CSV, IBAN/currency/
   balance validation, line idempotency, reject-unknown.
6. **P1 — analiz robotu detectors** (`analizRobotu.ts`): duplicate invoice, tolerant invalid-KDV,
   tevkifat inconsistency.
7. **P0 scaffold — Orka connector** (`connectors/`): `IAccountingConnector` +
   `IInvoiceSourceConnector` interfaces and a typed Orka client in an explicit **connection-pending**
   state (official API only, never fabricated), with the exact credential/partnership needs recorded
   for Kaan.

Everything beyond this foundation — full fişleştirme UI, GİB/entegratör live pulls, Defter-Beyan
transfer, transfer queue, İndirilecek-KDV export, financial statements/audit file — is **P2** and
logged in `docs/OPEN-COMMITMENTS.md` as dated, owned deferrals, not silently dropped.
