-- 229 MALI-MEVZUAT-HATIRLATMA-01 (Kaan, 2026-12-06)
-- (1) mali_mevzuat_kayit — snapshot of seen regulation items per public source, so the mevzuat cron
--     can diff and alert only on NEW items. Unique on (kaynak_kod, item_id).
-- (2) mali_hatirlatma_log — records sent reminders so the reminder cron does not double-send.
-- RLS enabled with NO policy (mirrors 094/227/228): service role (server routes/cron) unaffected,
-- anon/authenticated denied. NOT YET APPLIED to prod — both features are best-effort-safe without the
-- tables (the cron still computes + returns diffs/plan); apply via the Supabase path, then verify.
do $$
begin
  create table if not exists public.mali_mevzuat_kayit (
    id          uuid primary key default gen_random_uuid(),
    kaynak_kod  text not null,
    item_id     text not null,
    baslik      text,
    tarih       text,
    url         text,
    ilk_gorulme timestamptz not null default now()
  );
  create unique index if not exists mali_mevzuat_kayit_uq on public.mali_mevzuat_kayit (kaynak_kod, item_id);

  create table if not exists public.mali_hatirlatma_log (
    id            uuid primary key default gen_random_uuid(),
    musavir_id    uuid not null,
    musteri_id    uuid,
    donem         text,
    seviye        text,
    kanal         text,
    mesaj_ozet    text,
    gonderildi_at timestamptz not null default now()
  );
  create index if not exists mali_hatirlatma_log_idx on public.mali_hatirlatma_log (musavir_id, musteri_id, donem, seviye);
end $$;

alter table public.mali_mevzuat_kayit enable row level security;
alter table public.mali_hatirlatma_log enable row level security;
