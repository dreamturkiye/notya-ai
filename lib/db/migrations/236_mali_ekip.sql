-- ============================================================
-- Migration 236: MALI-EKIP-01 — büro kullanıcıları (office staff) for the Notya Mali vertical
-- ============================================================
-- The müşavir/mükellef analogue of the doctor's `personel` (migration 008/172). A mali müşavirlik
-- office can now add staff accounts — sekreter, ofis asistanı, muhasebe elemanı, stajyer — each with a
-- role and (optionally) a restricted mükellef scope. The owner müşavir invites, sets the role and scope,
-- deactivates and removes; the permission matrix lives in lib/mali/personel/yetki.ts.
--
-- ISOLATION: every row carries musavir_id (the office/tenant scope), exactly like mali_musteriler. A
-- staff member is their own auth.users row, linked to exactly one müşavir via mali_personel.user_id.
-- lib/mali/personel/oturum.ts resolves which müşavir a logged-in staff member acts for; routes scope by
-- musavir_id in application code against the service role (the first line of defense).
--
-- RLS: enabled with NO policy (mirrors migrations 094, 227, 230) — the service role (server routes) is
-- unaffected; the anon/authenticated keys are denied. Application code enforces musavir_id isolation.
--
-- SAFETY: no credential ever lands here (the credential vault is mali_musteri_kimlik, owner-only). Staff
-- management events are audited in mali_islem_log (id/count/enum/hash only) via lib/mali/personel/gunluk.ts.
--
-- NOT YET APPLIED to prod at write time — Claude applies it via the Supabase MCP (production project),
-- then verifies via information_schema / pg_class and records the dated result here and in
-- docs/OPEN-COMMITMENTS.md. Türkiye only (mali is not in the country builds). Idempotent.

do $$
begin
  -- 1) Office staff accounts (müşavir-scoped).
  create table if not exists public.mali_personel (
    id                     uuid primary key default gen_random_uuid(),
    musavir_id             uuid not null references auth.users(id) on delete cascade,
    -- NULL until the invite is accepted — the accept flow fills this with the new auth user's id.
    user_id                uuid references auth.users(id) on delete cascade,
    ad                     text,
    soyad                  text,
    ad_soyad               text not null,
    email                  text not null,
    rol                    text not null default 'sekreter'
                             check (rol in ('sekreter', 'ofis_asistani', 'muhasebe_elemani', 'stajyer')),
    aktif                  boolean not null default true,
    -- true = the staff member reaches every mükellef of the office; false = only the ids in
    -- mali_personel_musteri (least privilege — a staff member may be scoped to a subset of clients).
    tum_musteriler         boolean not null default true,
    davet_token_hash       text unique,
    davet_expires_at       timestamptz,
    davet_kabul_edildi_at  timestamptz,
    created_at             timestamptz not null default now(),
    unique (musavir_id, email)
  );
  create index if not exists mali_personel_musavir_idx on public.mali_personel (musavir_id);
  create index if not exists mali_personel_user_idx    on public.mali_personel (user_id);
  create index if not exists mali_personel_davet_idx   on public.mali_personel (davet_token_hash);

  -- 2) Per-staff mükellef allow-list (only consulted when tum_musteriler = false).
  create table if not exists public.mali_personel_musteri (
    id          uuid primary key default gen_random_uuid(),
    musavir_id  uuid not null,
    personel_id uuid not null references public.mali_personel(id) on delete cascade,
    musteri_id  uuid not null,
    created_at  timestamptz not null default now(),
    unique (personel_id, musteri_id)
  );
  create index if not exists mali_personel_musteri_idx on public.mali_personel_musteri (musavir_id, personel_id);
end $$;

alter table public.mali_personel         enable row level security;
alter table public.mali_personel_musteri enable row level security;

insert into schema_migrations (version, filename, checksum, applied_at, backfilled, note)
values ('236', '236_mali_ekip.sql', null, now(), false,
  'MALI-EKIP-01: mali_personel (sekreter/ofis_asistani/muhasebe_elemani/stajyer) + mali_personel_musteri scope, musavir_id isolation, RLS enabled no policy (service-role)')
on conflict (version) do nothing;

-- Rollback (manual; only while no staff rows exist):
--   drop table if exists public.mali_personel_musteri;
--   drop table if exists public.mali_personel;
