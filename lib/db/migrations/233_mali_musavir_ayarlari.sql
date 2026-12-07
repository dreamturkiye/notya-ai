-- 233 MALI-AYARLAR-01 (Türkiye only) — müşavir ayarları (profil, Derya/asistan, bildirim, KVKK).
-- Doktor Ayarlar hub'ına paralel; tek satır/müşavir, jsonb bölümler. Diğer mali tablolar gibi
-- RLS AÇIK, POLİTİKA YOK → yalnız service-role; izolasyon uygulama kodunda musavir_id ile.

do $$
begin
  create table if not exists public.mali_musavir_ayarlari (
    musavir_id  uuid primary key,
    profil      jsonb not null default '{}'::jsonb,   -- unvan, lisans_tipi (smmm|ymm), buro_adi, oda, ruhsat_no, telefon, eposta, adres
    asistan     jsonb not null default '{}'::jsonb,   -- ses_acik, tek_beyin, proaktif_fisilti
    bildirim    jsonb not null default '{}'::jsonb,   -- beyan_hatirlatma_gun, kanal, gunluk_ozet
    kvkk        jsonb not null default '{}'::jsonb,   -- aydinlatma_onay, veri_saklama_ay
    updated_at  timestamptz not null default now()
  );
end $$;

alter table public.mali_musavir_ayarlari enable row level security;
-- Politika eklenmez: service-role dışında erişim yok; izolasyon uygulama kodunda musavir_id ile (094 deseni).
