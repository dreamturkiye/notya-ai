-- 232 MALI-DERYA-EYLEM-01 (Türkiye only) — Derya'nın eylem katmanı: taslak öneri + onay kaydı.
-- Doktor tarafındaki eylem_onerileri / eylem_kayitlari modelinin mali (mükellef-ortak) karşılığı.
-- İlişki modeli: Derya HAZIRLAR (taslak), müşavir ONAYLAR (API: /api/mali/eylem onayla).
--
-- İzolasyon: diğer mali tablolar gibi RLS AÇIK, POLİTİKA YOK → anon/authenticated tümden reddedilir;
-- yalnız service-role (sunucu kodu) erişir ve izolasyon uygulama kodunda `musavir_id` ile zorlanır
-- (bkz. migration 094 ve app/api/mali/eylem). Böylece doktor/avukat ile aynı mali RLS deseni korunur.

do $$
begin
  -- 1) Taslak öneriler — model bir eylem önerir; satır 'taslak' olarak düşer, onay anına kadar hiçbir şey yazılmaz.
  create table if not exists public.mali_eylem_onerileri (
    id              uuid primary key default gen_random_uuid(),
    musavir_id      uuid not null,
    musteri_id      uuid,                                 -- musteri_olustur için null (mükellefi o yaratır)
    eylem_anahtar   text not null,
    veri            jsonb not null default '{}'::jsonb,
    alan_kaynaklari jsonb not null default '{}'::jsonb,   -- alan → { kaynak, alinti }
    eksik_alanlar   text[] not null default '{}',
    kademe          text not null default 'T1',           -- T1 | T2
    durum           text not null default 'taslak',       -- taslak | onaylandi | vazgecildi | suresi_doldu
    grup_id         uuid,                                 -- toplu kart (birden çok öneri bir onay)
    yuzey           text not null default 'sohbet',       -- sohbet | not
    uyarilar        text[] not null default '{}',
    mesaj_id        text,
    created_at      timestamptz not null default now(),
    karar_at        timestamptz
  );
  create index if not exists mali_eylem_oneri_musavir_idx on public.mali_eylem_onerileri (musavir_id, durum, created_at desc);
  create index if not exists mali_eylem_oneri_musteri_idx on public.mali_eylem_onerileri (musavir_id, musteri_id);

  -- 2) Onay kayıtları — yalnız müşavirin dokunuşuyla yazılan gerçek kayıtların denetim izi (hazırlayan Derya, onaylayan müşavir).
  create table if not exists public.mali_eylem_kayitlari (
    id              uuid primary key default gen_random_uuid(),
    oneri_id        uuid not null,
    musavir_id      uuid not null,
    musteri_id      uuid,
    eylem_anahtar   text not null,
    hedef_tablo     text not null,
    hedef_id        text not null,
    once            jsonb,
    sonra           jsonb,
    kaynak          text not null default 'derya_oneri',
    mesaj_id        text,
    geri_alindi_at  timestamptz,
    created_at      timestamptz not null default now()
  );
  create index if not exists mali_eylem_kayit_musavir_idx on public.mali_eylem_kayitlari (musavir_id, created_at desc);
  create index if not exists mali_eylem_kayit_oneri_idx   on public.mali_eylem_kayitlari (oneri_id);
end $$;

alter table public.mali_eylem_onerileri enable row level security;
alter table public.mali_eylem_kayitlari enable row level security;
-- Politika eklenmez: service-role dışında erişim yok; izolasyon uygulama kodunda musavir_id ile (094 deseni).
