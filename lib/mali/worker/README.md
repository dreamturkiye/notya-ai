# Mali Müşteri Dosyası — Worker (Phase 2)

The automation engine runs on a **dedicated worker** (Kaan's İstanbul VPS), **NOT** on Vercel
serverless. Nothing in this folder is imported by the Next.js app bundle's client code — these are
server/worker-only pure modules + reference recipes. Playwright (headless web) and the RDP client are
installed on the **worker image**, never in the app bundle (Vercel-safe).

## Flow (per job)

```
control plane (Notya) enqueues → mali_worker_isleri (durum=kuyrukta)
worker loop:
  claim job (gecisUygula: kuyrukta → calisiyor, idempotency_key)
  yetkiKapisi(): verify active KVKK consent covering the job's scope — else mudahale_gerekli
  connectorCoz(): resolve API → web → rdp
  kimlikIle(enc, run): decrypt credential in memory for ONE operation, then zeroize (finally)
  open an isolated ephemeral session for THIS client only
  run the vendor recipe steps through elementCoz (anchors → vision/OCR fallback, self-heal)
     - on a blocking control (captcha/bot/2FA/maintenance): engelKarari → api_fallback or mudahale_gerekli; NEVER solved/bypassed
  write results back: sonucEsle → mali_is_sonuclari + mali_onay_kuyrugu (drafts)
  zeroize credential, close session
  gecisUygula: calisiyor → tamamlandi | hata (retry ≤ MAX_DENEME) | mudahale_gerekli (stop + notify)
```

## Resilience (minimize breakage — Kaan's priority)

- **Versioned per-vendor recipes** (`recete/`): a vendor UI change edits only that vendor's recipe
  (`surum` bump). Add a vendor = drop a recipe module + register it; no engine change.
- **Dual element resolution** (`elementCozumleme.ts`): priority-ordered stable anchors
  (test-id > aria > label > css > text) with a **vision+OCR fallback** (reuses the OCR layer) and a
  **self-heal** signal when a non-primary anchor resolves (so the recipe gets updated).
- **Canary health-checks** (`canary.ts`): a read-only probe per vendor runs before client jobs and
  alerts on UI drift (`kayma`) or breakage (`bozuk`) before real jobs fail.
- **Idempotent + resumable** jobs (`isModeli.ts` state machine + `idempotency_key`).
- **Screenshot-on-failure**, **conservative human-paced timing**, strict **rate-limit / timeout /
  auto-kill** (`guvenlikSinirlari.ts` → `WORKER_SINIRLARI`). Timing is for STABILITY, not evasion.

## Hard safety (built in, non-negotiable)

- Authorized access only; **no CAPTCHA/bot-detection defeat** — there is deliberately no such code
  path. Blocking controls → API fallback or `mudahale_gerekli` (`guvenlikSinirlari.ts::engelKarari`).
- Every run gated on `mali_musteri_yetki` consent (`yetki.ts::yetkiKapisi`).
- Credentials: ciphertext at rest; decrypt only in-worker, in memory, one op, then zeroize
  (`kasaCoz.ts::kimlikIle`); never in logs/audit (`denetimKaydi.ts` strips secrets).

## Channels & reference adapters (the proven pattern; more are added as recipes/adapters later)

- **API:** `connectors/parasut.ts` (Paraşüt, official REST — honest baglanti_bekliyor).
- **Web (Playwright):** `recete/web/bizimHesap.ts`.
- **RDP (desktop):** `recete/rdp/logo.ts` (Logo GO/Tiger — background isolated RDP session).

## Deferred to the VPS-worker stage (see docs/OPEN-COMMITMENTS.md)

- The worker runtime (Playwright/RDP) and its deploy on the İstanbul VPS.
- **Live per-vendor testing** with the office's authorized test companies — NOT faked here.
- Full vendor recipe rollout (remaining systems) + the API layer for the remaining API-capable vendors.
