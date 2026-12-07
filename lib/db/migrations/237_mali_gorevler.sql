-- ============================================================
-- Migration 237: MALI-GOREV-01 — büro görev (human/office task) sistemi for the Notya Mali vertical
-- ============================================================
-- Müşteri-Dosyası-centric office backbone, Faz 1. The HUMAN/office task model — distinct from the
-- AGENT job queue `mali_worker_isleri` (migration 230, which a worker claims and runs), but LINKABLE to
-- it. A görev is a thing a PERSON in the office does: arama (call the mükellef), portal linki gönder,
-- belge topla, Z raporu iste, fiş/ekstre/mutabakat, or a free genel task. The sekreter görev
-- otomasyonu (eksik belge / yaklaşan beyan riski) and Derya's commands both land rows here.
--
-- ISOLATION: every row carries musavir_id (the office/tenant scope), exactly like mali_musteriler and
-- the migration-230 tables. musteri_id is nullable (a genel task need not bind to a mükellef). A görev
-- may be assigned to a staff member (atanan_personel_id → mali_personel.id); NULL = the müşavir owns it.
-- Routes scope every query by musavir_id (first line of defense); a staff member additionally sees only
-- görevler assigned to them within their mükellef scope (lib/mali/gorev/sunucu.ts + lib/mali/personel).
--
-- RLS: enabled with NO policy (mirrors migrations 094, 227, 230, 236) — the service role (server
-- routes) is unaffected; the anon/authenticated keys are denied. Application code enforces isolation.
--
-- SAFETY: no credential ever lands here. taslak_mesaj is a Derya-drafted mükellef message (free text,
-- not a secret). Görev lifecycle events are audited in mali_islem_log (id/count/enum/hash only) via
-- lib/mali/musteri-dosyasi/denetimKaydi.ts (the same sanitizer the rest of the vertical uses).
--
-- IDEMPOTENT auto-creation: `otomatik_anahtar` (nullable) + a partial UNIQUE index let the sekreter
-- otomasyonu re-run without piling up duplicate görevler — one open auto-görev per (müşavir, anahtar).
--
-- NOT YET APPLIED to prod at write time — Claude applies it via the Supabase MCP (production project),
-- then verifies via information_schema / pg_class and records the dated result in docs/OPEN-COMMITMENTS.md.
-- Türkiye only (mali is not in the country builds — nothing to carry to us/gb/ca/au/nz/uz). Idempotent.

do $$
begin
  create table if not exists public.mali_gorevler (
    id                 uuid primary key default gen_random_uuid(),
    musavir_id         uuid not null references auth.users(id) on delete cascade,
    -- NULL for a genel/office task not bound to a single mükellef.
    musteri_id         uuid references public.mali_musteriler(id) on delete cascade,
    tur                text not null default 'genel'
                         check (tur in ('ara', 'portal_link_gonder', 'belge_topla', 'z_raporu',
                                        'fis', 'ekstre', 'mutabakat', 'genel')),
    baslik             text not null,
    aciklama           text,
    -- NULL = the müşavir (owner) does it; otherwise a mali_personel row (the office staff member).
    atanan_personel_id uuid references public.mali_personel(id) on delete set null,
    kaynak             text not null default 'manual'
                         check (kaynak in ('manual', 'otomatik', 'derya')),
    oncelik            int  not null default 50,  -- lower = sooner (mirrors mali_worker_isleri.oncelik)
    durum              text not null default 'bekliyor'
                         check (durum in ('bekliyor', 'yapildi', 'gecikti', 'iptal')),
    son_tarih          date,
    -- Derya-drafted short Turkish message the sekreter sends the mükellef (portal/WhatsApp); never a secret.
    taslak_mesaj       text,
    -- Idempotency key for auto-created görevler (NULL for manual/derya rows). Partial-unique per müşavir.
    otomatik_anahtar   text,
    tamamlandi_at      timestamptz,
    created_at         timestamptz not null default now(),
    updated_at         timestamptz not null default now()
  );
  create index if not exists mali_gorev_musavir_idx  on public.mali_gorevler (musavir_id, durum, son_tarih);
  create index if not exists mali_gorev_musteri_idx  on public.mali_gorevler (musavir_id, musteri_id);
  create index if not exists mali_gorev_atanan_idx   on public.mali_gorevler (musavir_id, atanan_personel_id, durum);
  -- One OPEN auto-görev per (müşavir, anahtar): the sekreter otomasyonu upserts on this.
  create unique index if not exists mali_gorev_otomatik_uq
    on public.mali_gorevler (musavir_id, otomatik_anahtar)
    where otomatik_anahtar is not null and durum in ('bekliyor', 'gecikti');
end $$;

alter table public.mali_gorevler enable row level security;

insert into schema_migrations (version, filename, checksum, applied_at, backfilled, note)
values ('237', '237_mali_gorevler.sql', null, now(), false,
  'MALI-GOREV-01: mali_gorevler (human/office task; tur ara|portal_link_gonder|belge_topla|z_raporu|fis|ekstre|mutabakat|genel, kaynak manual|otomatik|derya, durum bekliyor|yapildi|gecikti|iptal), musavir_id isolation + atanan_personel scope, RLS enabled no policy (service-role), idempotent auto-create via otomatik_anahtar')
on conflict (version) do nothing;

-- Rollback (manual; only while no görev rows are relied upon):
--   drop table if exists public.mali_gorevler;
