-- 228 MALI-BANKA-SATIR-STORE-01 (Kaan, 2026-12-06)
-- Persisted bank/POS statement line store for the Notya Mali reconciliation (area #3).
-- Müşavir-scoped; one row per statement line, idempotent on (musavir_id, line_key) so re-uploading
-- the same statement does not duplicate. RLS enabled with NO policy (mirrors migration 094/227):
-- the service role (server route) is unaffected; anon/authenticated keys denied. The route enforces
-- musavir_id isolation. NOT YET APPLIED to prod — matching works without it (persistence is
-- best-effort); apply via the documented Supabase path, then verify + record.
do $$
begin
  create table if not exists public.mali_ekstre_satirlari (
    id           uuid primary key default gen_random_uuid(),
    musavir_id   uuid not null,
    musteri_id   uuid,
    donem        text,
    banka        text,
    line_key     text not null,
    tarih        date,
    aciklama     text,
    tutar_kurus  bigint,
    bakiye_kurus bigint,
    referans     text,
    dosya_ozeti  text,
    created_at   timestamptz not null default now()
  );
  create unique index if not exists mali_ekstre_satir_uq on public.mali_ekstre_satirlari (musavir_id, line_key);
  create index if not exists mali_ekstre_satir_donem_idx on public.mali_ekstre_satirlari (musavir_id, donem);
end $$;

alter table public.mali_ekstre_satirlari enable row level security;
