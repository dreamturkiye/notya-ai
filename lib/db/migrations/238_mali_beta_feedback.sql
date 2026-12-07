-- ============================================================
-- Migration 238: MALI-BETA-FEEDBACK-01 — "Derya ile Anlık Beta Feedback" for the Notya Mali vertical
-- ============================================================
-- Beta müşavirlerinin (şu an Derya) uygulama hakkındaki geri bildirimini (hata / öneri / kafa
-- karışıklığı) ve ucuzca yakalanan pasif sinyalleri (sık düzeltilen hesap kodu, tıkanan taslak)
-- TEK satıra kaydeder ve operatöre (Kaan) Telegram'a iletir. Derya müşavire normal cevabını verir;
-- bu kayıt yan-etkidir, sohbeti asla bloklamaz.
--
-- ISOLATION: her satır musavir_id (ofis/tenant kapsamı) taşır — mali_musteriler, mali_gorevler ve
-- migration-230 tabloları gibi. musteri_id yalnız BAĞLAM içindir (nullable) ve on delete SET NULL.
--
-- RLS: açık, POLİTİKA YOK (migrations 094, 227, 230, 236, 237 deseni) — service-role (sunucu
-- rotaları) etkilenmez; anon/authenticated anahtarları reddedilir. İzolasyon uygulama kodunda musavir_id ile.
--
-- KVKK (kritik): bu tabloya YALNIZCA tanımlayıcılar, enum'lar, kodlar, sayılar ve müşavirin KENDİ
-- geri bildirim metni (ozet) yazılır. baglam_json müşteriyi yalnız iç id/kod ile anar; mükellef
-- (müşteri) adı, VKN/TCKN, finansal tutar veya belge içeriği ASLA sistem tarafından eklenmez.
-- Telegram'a giden metin de aynı sınırı korur (lib/mali/feedback/telegram.ts). Mirror of the
-- evidence-log spirit used across the vertical (mali_islem_log / denetimKaydi.ts).
--
-- SEVERITY: kritik=true yalnızca veri kaybı, yanlış hesap/tutar/KDV/vergi, çökme/boş ekran ya da
-- kayıp/eksik veri sinyalinde. Kaan'ın talimatı: TÜM geri bildirim gönderilir (kritik/tekrar filtresi
-- yok); kritik yalnız Telegram mesajındaki "KRİTİK" ön ekini kontrol eder.
--
-- KUYRUK: gonderildi=false + gonderim_denemesi < N satırlar /api/cron/mali-feedback-flush ile tekrar
-- gönderilir. TELEGRAM_BOT_TOKEN veya TELEGRAM_FEEDBACK_CHAT_ID yoksa gönderim atlanır, satır yine
-- kuyruğa yazılır (honest — sessiz başarı yok).
--
-- DEDUP: dedup_anahtar (nullable) pasif sinyallerin kısa bir pencerede tekrar tekrar yazılmasını
-- engeller — dedup app kodunda (son N gün içinde aynı anahtar varsa atla), kalıcı bir DB kısıtı DEĞİL
-- (aylar sonra tekrarlayan bir düzeltme yeniden sinyal verebilsin).
--
-- NOT YET APPLIED to prod at write time — Kaan applies it to Supabase (project anjayzospuurymjmmtim),
-- then verifies via information_schema / pg_class. Türkiye only (mali, ülke build'lerinde değil —
-- us/gb/ca/au/nz/uz'ye taşınacak bir şey yok). Idempotent.

do $$
begin
  create table if not exists public.mali_beta_feedback (
    id                 uuid primary key default gen_random_uuid(),
    -- Ofis/tenant kapsamı. Her sorgu bununla daraltılır (izolasyonun ilk savunma hattı).
    musavir_id         uuid not null references auth.users(id) on delete cascade,
    -- Yalnız BAĞLAM için (hangi mükellef ekranındaydı); silinirse bağlam kopar, kayıt kalır.
    musteri_id         uuid references public.mali_musteriler(id) on delete set null,
    -- Geri bildirimin geldiği ekran/rota ve kaynak akış.
    ekran              text,
    kaynak             text,
    tur                text not null default 'diger'
                         check (tur in ('hata', 'oneri', 'kafa_karisikligi', 'pasif_sinyal', 'diger')),
    kritik             boolean not null default false,
    -- Müşavirin KENDİ sözleriyle geri bildirimi (serbest metin). Sistem buraya mükellef kaydı koymaz.
    ozet               text,
    -- Yalnız tanımlayıcı/enum/kod/sayı bağlamı (müşteri_id, ekran, tespit sinyali vb.) — içerik/sır yok.
    baglam_json        jsonb not null default '{}'::jsonb,
    -- Telegram gönderim durumu (kuyruk).
    gonderildi         boolean not null default false,
    gonderim_denemesi  int not null default 0,
    son_hata           text,
    -- Pasif sinyal dedup anahtarı (manuel/derya satırları için NULL). App kodu son N günü kontrol eder.
    dedup_anahtar      text,
    created_at         timestamptz not null default now()
  );
  -- Kuyruk tarayıcısı (flush) ve müşavir-kapsamlı okumalar için.
  create index if not exists mali_beta_feedback_kuyruk_idx
    on public.mali_beta_feedback (gonderildi, gonderim_denemesi, created_at);
  create index if not exists mali_beta_feedback_musavir_idx
    on public.mali_beta_feedback (musavir_id, created_at desc);
  -- Pasif sinyal dedup aramaları için (son N gün içinde aynı anahtar var mı).
  create index if not exists mali_beta_feedback_dedup_idx
    on public.mali_beta_feedback (musavir_id, dedup_anahtar, created_at desc)
    where dedup_anahtar is not null;
end $$;

alter table public.mali_beta_feedback enable row level security;
-- Politika eklenmez: service-role dışında erişim yok; izolasyon uygulama kodunda musavir_id ile (094 deseni).

insert into schema_migrations (version, filename, checksum, applied_at, backfilled, note)
values ('238', '238_mali_beta_feedback.sql', null, now(), false,
  'MALI-BETA-FEEDBACK-01: mali_beta_feedback (tur hata|oneri|kafa_karisikligi|pasif_sinyal|diger, kritik, ozet=musavir words only, baglam_json ids/enums only, Telegram queue gonderildi/gonderim_denemesi/son_hata, dedup_anahtar), musavir_id isolation, RLS enabled no policy (service-role). KVKK: no client PII/figures ever system-added.')
on conflict (version) do nothing;

-- Rollback (manual; only while no feedback rows are relied upon):
--   drop table if exists public.mali_beta_feedback;
