-- 230 MALI-MUSTERI-DOSYASI-01 (Kaan, 2026-12-06)
-- Müşteri Dosyası + otomasyon kontrol düzlemi for the Notya Mali vertical.
-- Müşavir (SMMM/YMM) tenant = musavir_id; mükellef (client) = musteri_id. Strict müşavir/mükellef
-- isolation is the DIRECT analogue of patient isolation: every table carries musavir_id, routes
-- scope every query by it, and sub-rows also verify musteri ownership.
--
-- RLS: enabled with NO policy (mirrors migrations 094 and 227) — the service role (server routes)
-- is unaffected; the anon/authenticated keys are denied. Routes enforce musavir_id/musteri_id.
--
-- SAFETY (built into the schema): mali_musteri_kimlik stores ciphertext ONLY (kimlik_enc); the
-- plaintext credential never lands here. mali_islem_log.detay is id/count/hash only — never a secret.
-- Automation is gated on an explicit mali_musteri_yetki (client KVKK authorization) row.
--
-- NOT YET APPLIED to prod at write time — see docs/OPEN-COMMITMENTS.md (apply via the documented
-- Supabase path AFTER migration 229, then verify via information_schema and record the dated result).
do $$
begin
  -- 1) Extend the existing Müşteri Dosyası with connection/automation state.
  alter table public.mali_musteriler add column if not exists muhasebe_sistemi      text;  -- parasut|orka|logo_go|logo_tiger|logo_isbasi|mikro|zirve|luca|dia|bizim_hesap|kolaybi|eta|netsis|akinsoft|...
  alter table public.mali_musteriler add column if not exists baglanti_tipi         text;  -- api | web | rdp
  alter table public.mali_musteriler add column if not exists son_baglanti_durumu   text;  -- bagli | baglanti_bekliyor | hata | hic
  alter table public.mali_musteriler add column if not exists son_baglanti_at       timestamptz;
  alter table public.mali_musteriler add column if not exists son_basarili_islem_at timestamptz;

  -- 2) Credential vault reference — CIPHERTEXT ONLY.
  create table if not exists public.mali_musteri_kimlik (
    id               uuid primary key default gen_random_uuid(),
    musavir_id       uuid not null,
    musteri_id       uuid not null,
    muhasebe_sistemi text not null,
    baglanti_tipi    text not null,            -- api | web | rdp
    kimlik_enc       text not null,            -- envelope(IV||ciphertext||tag); decrypt ONLY in the worker, in memory
    maske            jsonb not null default '{}'::jsonb,  -- display-safe hints only (****1234 / [set]); never plaintext
    aktif            boolean not null default true,
    created_at       timestamptz not null default now(),
    updated_at       timestamptz not null default now()
  );
  create index if not exists mali_kimlik_musavir_idx on public.mali_musteri_kimlik (musavir_id);
  create index if not exists mali_kimlik_musteri_idx on public.mali_musteri_kimlik (musavir_id, musteri_id);

  -- 3) Authorization / KVKK consent record — automation is gated on an active row.
  create table if not exists public.mali_musteri_yetki (
    id                uuid primary key default gen_random_uuid(),
    musavir_id        uuid not null,
    musteri_id        uuid not null,
    onam_metni        text not null,
    onam_surumu       text not null default 'v1',
    yetki_veren       text,                    -- the client contact who authorized
    kapsam            text[] not null default '{}',  -- e.g. {fatura_cek, z_raporu, banka_karsilastir, taslak_yaz}
    gecerli_baslangic timestamptz not null default now(),
    gecerli_bitis     timestamptz,             -- null = süresiz; worker checks now() < bitis
    aktif             boolean not null default true,
    iptal_at          timestamptz,
    created_at        timestamptz not null default now()
  );
  create index if not exists mali_yetki_musteri_idx on public.mali_musteri_yetki (musavir_id, musteri_id);

  -- 4) Worker job model (Phase 2 control-plane side; the worker claims from here).
  create table if not exists public.mali_worker_isleri (
    id              uuid primary key default gen_random_uuid(),
    musavir_id      uuid not null,
    musteri_id      uuid not null,
    tur             text not null,             -- fatura_cek | z_raporu | banka_karsilastir | eksik_tespit | taslak_yaz | mizan_muavin
    oncelik         int  not null default 50,  -- lower = sooner; isTipleri.ts maps type → priority
    durum           text not null default 'kuyrukta',  -- kuyrukta|calisiyor|tamamlandi|hata|mudahale_gerekli|iptal
    tetik           text not null default 'manual',    -- manual|scheduled|periodic
    params          jsonb not null default '{}'::jsonb,
    sonuc_ozet      jsonb,
    hata            text,
    deneme          int  not null default 0,
    idempotency_key text not null,
    claimed_at      timestamptz,
    claimed_by      text,                      -- worker instance id
    scheduled_at    timestamptz,
    created_at      timestamptz not null default now(),
    updated_at      timestamptz not null default now()
  );
  create unique index if not exists mali_is_idem_uq   on public.mali_worker_isleri (musavir_id, idempotency_key);
  create index        if not exists mali_is_kuyruk_idx on public.mali_worker_isleri (durum, oncelik, created_at);
  create index        if not exists mali_is_musteri_idx on public.mali_worker_isleri (musavir_id, musteri_id);

  -- 5) Approval queue — agent drafts land here; müşavir onayla/düzelt/reddet.
  create table if not exists public.mali_onay_kuyrugu (
    id          uuid primary key default gen_random_uuid(),
    musavir_id  uuid not null,
    musteri_id  uuid not null,
    is_id       uuid,
    tur         text not null,                 -- taslak_fis | taslak_belge | fark | uyari
    ozet        text not null,
    taslak      jsonb not null default '{}'::jsonb,
    durum       text not null default 'bekliyor',  -- bekliyor|onaylandi|duzeltildi|reddedildi
    onaylayan   uuid,
    onay_at     timestamptz,
    created_at  timestamptz not null default now()
  );
  create index if not exists mali_onay_musavir_idx on public.mali_onay_kuyrugu (musavir_id, durum);
  create index if not exists mali_onay_musteri_idx on public.mali_onay_kuyrugu (musavir_id, musteri_id);

  -- 6) Results model — agent output surfaced to the office.
  create table if not exists public.mali_is_sonuclari (
    id          uuid primary key default gen_random_uuid(),
    musavir_id  uuid not null,
    musteri_id  uuid not null,
    is_id       uuid,
    tur         text not null,                 -- cekilen_belge | fark | taslak_kayit | uyari
    baslik      text not null,
    veri        jsonb not null default '{}'::jsonb,
    durum       text not null default 'yeni',  -- yeni | onay_bekliyor | kesinlesti | reddedildi
    kaynak_hash text,                          -- sha256 of the source artefact (idempotency/traceability)
    created_at  timestamptz not null default now()
  );
  create index if not exists mali_sonuc_musteri_idx on public.mali_is_sonuclari (musavir_id, musteri_id);

  -- 7) Append-only audit log — id/count/hash ONLY, never secrets.
  create table if not exists public.mali_islem_log (
    id          uuid primary key default gen_random_uuid(),
    musavir_id  uuid not null,
    musteri_id  uuid,
    is_id       uuid,
    eylem       text not null,                 -- is_kuyruga | is_claim | yetki_dogrula | kimlik_coz | sonuc_yaz | onay | red | baglanti_kes ...
    detay       jsonb not null default '{}'::jsonb,  -- ids/counts/hashes ONLY
    created_at  timestamptz not null default now()
  );
  create index if not exists mali_log_musteri_idx on public.mali_islem_log (musavir_id, musteri_id, created_at);
end $$;

alter table public.mali_musteri_kimlik enable row level security;
alter table public.mali_musteri_yetki  enable row level security;
alter table public.mali_worker_isleri  enable row level security;
alter table public.mali_onay_kuyrugu   enable row level security;
alter table public.mali_is_sonuclari   enable row level security;
alter table public.mali_islem_log      enable row level security;
