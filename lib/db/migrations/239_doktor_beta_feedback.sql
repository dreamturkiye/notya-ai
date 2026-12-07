-- ============================================================
-- Migration 239: DOKTOR-BETA-FEEDBACK-01 — beta test hekimlerinin açık uygulama geri bildirimi
-- ============================================================
-- Beta test hekimlerinin (A / Ayşe panelindeki açık "Geri bildirim" eylemiyle) uygulama HAKKINDA
-- yazdığı kısa notu TEK satıra kaydeder ve operatöre (Kaan) Telegram'a iletir. Mali "Derya ile Anlık
-- Beta Feedback" sisteminin (migration 238) doktor-tarafı kardeşi: AYNI Telegram botu paylaşılır
-- (TELEGRAM_BOT_TOKEN + TELEGRAM_FEEDBACK_CHAT_ID); mesaj ürün etiketi "DOKTOR" (kritikse
-- "KRİTİK — DOKTOR") ile başlar, böylece Kaan aynı sohbette doktor ile mali geri bildirimini ayırır.
--
-- ISOLATION: her satır doktor_id (hekim/tenant kapsamı) taşır — auth.users(id)'e referans. İzolasyon
-- uygulama kodunda doktor_id ile (hasta-izolasyon omurgasıyla aynı ruh).
--
-- RLS: açık, POLİTİKA YOK (migration 238 ve 094/227/230/236/237 deseni) — service-role (sunucu rotaları)
-- etkilenmez; anon/authenticated anahtarları reddedilir.
--
-- PHI / KVKK (kritik): bu tabloya ASLA hasta verisi yazılmaz — hasta adı, TC kimlik, klinik içerik,
-- SOAP metni veya muayene/seans bağlamından çekilen hiçbir şey. Yalnız: hekimin KENDİ açık geri bildirim
-- metni (ozet), ekran/rota (hasta uuid'leri ":id" ile maskelenir), bir doktor id'si, branş kodu ve
-- baglam_json içindeki enum/id'ler. Tetikleyici AÇIKTIR (bilinçli "Geri bildirim" eylemi) — Ayşe klinik
-- sohbeti ASLA pasif taranmaz. Telegram'a giden metin de aynı sınırı korur
-- (lib/feedback/telegram.ts + lib/doktor/feedback/telegram.ts).
--
-- SEVERITY: kritik=true yalnızca veri kaybı / çökme / boş ekran / kayıp-eksik veri sinyalinde
-- (feedbackSinifla). TÜM açık geri bildirim gönderilir; kritik yalnız Telegram "KRİTİK" ön ekini kontrol eder.
--
-- KUYRUK: gonderildi=false + gonderim_denemesi < N satırlar /api/cron/doktor-feedback-flush ile tekrar
-- gönderilir. TELEGRAM_BOT_TOKEN veya TELEGRAM_FEEDBACK_CHAT_ID yoksa gönderim atlanır, satır yine
-- kuyruğa yazılır (honest — sessiz başarı yok).
--
-- NOT YET APPLIED to prod at write time — Kaan applies it to Supabase (project anjayzospuurymjmmtim),
-- then verifies via information_schema / pg_class. Türkiye (main) önce — ülke build'lerinde (us/gb/ca/au/
-- nz/uz) henüz açılmaz (docs/ULKE-TASIMA-KUYRUGU.md). Idempotent.

do $$
begin
  create table if not exists public.doktor_beta_feedback (
    id                 uuid primary key default gen_random_uuid(),
    -- Hekim/tenant kapsamı. Her sorgu bununla daraltılır (izolasyonun ilk savunma hattı).
    doktor_id          uuid not null references auth.users(id) on delete cascade,
    -- Geri bildirimin geldiği ekran/rota (hasta uuid'leri maskeli) ve kaynak yüzey.
    ekran              text,
    kaynak             text,
    -- Hekimin branş slug'ı (ör. pediatri) — kimlik değil, bağlam.
    brans              text,
    tur                text not null default 'diger'
                         check (tur in ('hata', 'oneri', 'kafa_karisikligi', 'pasif_sinyal', 'diger')),
    kritik             boolean not null default false,
    -- Hekimin KENDİ sözleriyle geri bildirimi (serbest metin). Sistem buraya hasta kaydı koymaz.
    ozet               text,
    -- Yalnız tanımlayıcı/enum/kod/sayı bağlamı (yuzey vb.) — içerik/sır/hasta verisi yok.
    baglam_json        jsonb not null default '{}'::jsonb,
    -- Telegram gönderim durumu (kuyruk).
    gonderildi         boolean not null default false,
    gonderim_denemesi  int not null default 0,
    son_hata           text,
    -- Dedup anahtarı (açık geri bildirim için genelde NULL). App kodu son N günü kontrol eder.
    dedup_anahtar      text,
    created_at         timestamptz not null default now()
  );
  -- Kuyruk tarayıcısı (flush) ve hekim-kapsamlı okumalar için.
  create index if not exists doktor_beta_feedback_kuyruk_idx
    on public.doktor_beta_feedback (gonderildi, gonderim_denemesi, created_at);
  create index if not exists doktor_beta_feedback_doktor_idx
    on public.doktor_beta_feedback (doktor_id, created_at desc);
  -- Dedup aramaları için (son N gün içinde aynı anahtar var mı).
  create index if not exists doktor_beta_feedback_dedup_idx
    on public.doktor_beta_feedback (doktor_id, dedup_anahtar, created_at desc)
    where dedup_anahtar is not null;
end $$;

alter table public.doktor_beta_feedback enable row level security;
-- Politika eklenmez: service-role dışında erişim yok; izolasyon uygulama kodunda doktor_id ile (094/238 deseni).

insert into schema_migrations (version, filename, checksum, applied_at, backfilled, note)
values ('239', '239_doktor_beta_feedback.sql', null, now(), false,
  'DOKTOR-BETA-FEEDBACK-01: doktor_beta_feedback (tur hata|oneri|kafa_karisikligi|pasif_sinyal|diger, kritik, ozet=doctor words only, brans, baglam_json ids/enums only, Telegram queue gonderildi/gonderim_denemesi/son_hata, dedup_anahtar), doktor_id isolation to auth.users, RLS enabled no policy (service-role). Shares the mali Telegram bot; messages prefixed DOKTOR / KRITIK — DOKTOR. PHI/KVKK: no patient data ever stored; explicit trigger only (no Ayse chat scraping).')
on conflict (version) do nothing;

-- Rollback (manual; only while no feedback rows are relied upon):
--   drop table if exists public.doktor_beta_feedback;
