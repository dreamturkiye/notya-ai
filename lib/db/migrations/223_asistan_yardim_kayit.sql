-- 223 — NOTYA-YARDIM-01 (Kaan GO 2026-12-04): Ayşe'nin aynı sohbet içindeki uygulama rehberi
-- yeteneğinin KVKK-GÜVENLİ öğrenme kaydı. Yalnız DESEN tutulur: ham metin YOK, hasta verisi YOK,
-- tanımlayıcı serbest metin YOK (pattern = kontrollü uygulama sözlüğünden sıralı token kümesi,
-- lib/asistan/yardim/kayit.ts). Kayıt doktora kapsanır (doctor_id = hekim; hasta değil).
--
-- Kümeleme / zayıf-soru analizi ayrı bir iştir (docs/OPEN-COMMITMENTS.md YARDIM-01). Bu tablo yalnız
-- yazma yolunu besler. ADDITIVE, idempotent. Üretim verisi değişmez.
--
-- İzolasyon: yazım API'de service-role ile ve doctor_id'ye kapsanarak yapılır (hasta-izolasyon deseni).
-- RLS ikinci savunma hattı: anon/authenticated yalnız kendi satırını görür; yazım yalnız service-role.

create table if not exists public.asistan_yardim_kayit (
  id          uuid primary key default gen_random_uuid(),
  doktor_id   uuid not null,
  created_at  timestamptz not null default now(),
  profession  text not null,
  specialty   text,
  locale      text not null default 'tr',
  intent      text not null default 'yardim',
  pattern     text not null,
  matched_kb_id text,
  score       real,
  resolved    boolean
);

comment on table public.asistan_yardim_kayit is
  'NOTYA-YARDIM-01 KVKK-safe help learning log: only normalized app-vocabulary patterns, never raw text or patient data. Scoped to doctor_id.';

create index if not exists idx_asistan_yardim_kayit_doktor on public.asistan_yardim_kayit (doktor_id, created_at desc);
create index if not exists idx_asistan_yardim_kayit_matched on public.asistan_yardim_kayit (matched_kb_id);

alter table public.asistan_yardim_kayit enable row level security;

-- Defense-in-depth: a direct anon/authenticated reader may see ONLY its own rows. Writes go through the
-- service-role route only (no anon/authenticated INSERT policy = denied for them).
drop policy if exists asistan_yardim_kayit_select_own on public.asistan_yardim_kayit;
create policy asistan_yardim_kayit_select_own on public.asistan_yardim_kayit
  for select to authenticated
  using (doktor_id = auth.uid());

revoke all on public.asistan_yardim_kayit from anon;
