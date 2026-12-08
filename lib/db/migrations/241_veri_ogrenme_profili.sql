-- ============================================================
-- Migration 241: VERI-OGRENME-PROFILI — "Veri Yönetimi" self-learning profili (doctor-scoped)
-- ============================================================
-- Veri Yönetimi özelliğinin kendi kendine öğrenen profili: her hekim için bir satır. Hekimin
-- içe aktardığı hasta dosyalarının Excel kolon eşlemesini (excel_mapping), öğrenilen form
-- şablonlarını (form_sablonlari) ve el yazısı tanıma güven katsayısını (el_yazisi_guven) tutar.
--
-- NUMARA NOTU: ana oturum bunu sözlü olarak "migration 240" diye andı; repoda 240 numarası zaten
-- 240_pazarlama_gokhan_davet.sql tarafından kullanıldığından (238/239 ardışık NNN_ düzeni) bu ayna
-- dosyası bir sonraki boş numarayla, 241, yazıldı. Ayrıca supabase/migrations/20261208_
-- veri_ogrenme_profili.sql adında daha zayıf (NOT NULL yok, politika adı farklı, WITH CHECK yok)
-- eski bir kopya var; prod'a uygulanan ve DOĞRULANAN sürüm aşağıdakidir.
--
-- ISOLATION: birincil anahtar doctor_id (auth.users(id)); her satır yalnız kendi hekimine aittir,
-- hasta-izolasyon omurgasıyla aynı ruh. Hasta verisi YAZILMAZ — yalnız hekimin kendi içe aktarım
-- eşlemesi/şablonları ve bir güven sayısı.
--
-- RLS: FOR ALL politikası; USING + WITH CHECK doctor_id = (select auth.uid()). (select auth.uid())
-- sarmalı Supabase'in önerdiği performans biçimidir (satır başına yeniden değerlendirme olmaz).
--
-- APPLIED + VERIFIED on prod (ana oturum tarafından uygulandı ve doğrulandı). Idempotent yazıldı
-- (create table if not exists + drop policy if exists) — out-of-band uygulandığı için yeniden
-- koşturmak güvenli olsun.
-- ============================================================

create table if not exists public.veri_ogrenme_profili (
  doctor_id uuid primary key references auth.users(id) on delete cascade,
  excel_mapping jsonb,
  form_sablonlari jsonb not null default '[]'::jsonb,
  el_yazisi_guven numeric not null default 0.5,
  updated_at timestamptz not null default now()
);

alter table public.veri_ogrenme_profili enable row level security;

drop policy if exists "doktor kendi veri ogrenme profili" on public.veri_ogrenme_profili;
create policy "doktor kendi veri ogrenme profili" on public.veri_ogrenme_profili
  for all
  using (doctor_id = (select auth.uid()))
  with check (doctor_id = (select auth.uid()));
