-- 227 MALI-SIHIRLI-UCLU-01 (Kaan, 2026-12-06)
-- Magic-trio + learned hesap-kodu support for the Notya Mali vertical.
--   1. mali_hesap_kodu_ogrenme — the office's approved (firma → hesap kodu) history that teaches
--      Derya which expense account to propose. Müşavir-scoped (musavir_id), one row per approval.
--   2. mali_belgeler.fis_taslagi / fis_durumu — the draft voucher Derya builds for a document and
--      its review state (taslak | onaylandi | reddedildi). Posting itself is gated (MALI-ORKA-01).
-- RLS: enabled with NO policy (mirrors migration 094) — the service role (server routes) is
-- unaffected; the anon/authenticated keys are denied. Routes enforce musavir_id isolation.
-- NOT YET APPLIED to prod at write time — see docs/OPEN-COMMITMENTS.md (apply via the documented
-- Supabase path, then verify via information_schema and record the dated result).
do $$
begin
  create table if not exists public.mali_hesap_kodu_ogrenme (
    id          uuid primary key default gen_random_uuid(),
    musavir_id  uuid not null,
    musteri_id  uuid,
    firma_adi   text,
    hesap_kodu  text not null,
    belge_id    uuid,
    onay_tarihi timestamptz not null default now(),
    created_at  timestamptz not null default now()
  );
  create index if not exists mali_hko_musavir_idx on public.mali_hesap_kodu_ogrenme (musavir_id);
  create index if not exists mali_hko_firma_idx   on public.mali_hesap_kodu_ogrenme (musavir_id, firma_adi);

  alter table public.mali_belgeler add column if not exists fis_taslagi jsonb;
  alter table public.mali_belgeler add column if not exists fis_durumu  text; -- taslak | onaylandi | reddedildi
end $$;

alter table public.mali_hesap_kodu_ogrenme enable row level security;
