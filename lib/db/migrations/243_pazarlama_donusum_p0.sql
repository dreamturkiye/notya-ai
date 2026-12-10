-- 243 — PAZARLAMA-DONUSUM-P0 (2026-12-10)
-- /kayit funnel events (counts-only on /kurucu). Day 0 A subject+trim (stays variant A).
-- FU2 video-first (90 saniye) with intro video_id. Control B untouched.
-- Does NOT set gonderim_acik. Does NOT change saatlik_tavan.
-- Pending queue HTML is NOT rewritten; sendCalistir re-renders from these templates.
-- Isolated outreach CRM only. Idempotent.

begin;
set local lock_timeout = '4s';

create table if not exists public.pazarlama_funnel_events (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid references public.pazarlama_contacts(id) on delete set null,
  adim text not null check (adim in ('gorunum', 'odak', 'gonder', 'hata', 'basari')),
  kaynak text not null default 'kayit' check (kaynak in ('kayit', 'demo')),
  utm_kampanya text,
  utm_icerik text,
  hata text,
  created_at timestamptz not null default now()
);

create index if not exists pazarlama_funnel_adim_idx
  on public.pazarlama_funnel_events (adim, created_at desc);
create index if not exists pazarlama_funnel_contact_idx
  on public.pazarlama_funnel_events (contact_id, created_at desc)
  where contact_id is not null;

alter table public.pazarlama_funnel_events enable row level security;
revoke all on table public.pazarlama_funnel_events from public, anon, authenticated;
grant select, insert, update, delete on table public.pazarlama_funnel_events to service_role;

-- Day 0 A: benefit subject, ~140 words, stays a_b_variant A.
update public.pazarlama_sequence_steps s
   set subject_template = $konu$Muayeneden sonra not sizi beklemesin$konu$,
       video_id = '7q7HCNkEot0',
       body_template = $gun0a${{selamlama}},

Yıllarca muayenehanede çalışmış bir çocuk hekimi olarak, muayene sonrası kayıt, eski dosya ve tetkik işinin günde bir-iki saati yediğini biliyorum.

Geliştirilmesinde yer aldığım Notya'yı 15 gün, kart ve taahhüt olmadan denemenizi istiyorum. Muayene sırasında konuşmanız veya el yazısı notunuzun fotoğrafını çekmeniz yeterli. Akıllı Meslektaşınız Ayşe Kaya, Muayene Notu'nu taslak yazar; siz bakmadan, siz onaylamadan dosyaya geçmez. Eski tahliller, büyüme değerleri ve aşılar elinizin altındadır. Aileler uygulama indirmeden Sağlığım sayfasında aşı karnesini görür.

Notya'yı ücretsiz deneyin:
{{kayit}}

90 saniyede görün: {{video}}

Bu e-postayı yanıtlayarak benimle kısa bir demo da yapabilirsiniz.

Sevgi ve saygılarımla,

Dr. Gökhan Mamur
Çocuk Sağlığı ve Hastalıkları Uzmanı
Notya — Klinik Geliştirme

Bu e-postaları almak istemiyorsanız: {{unsub}}$gun0a$
  from public.pazarlama_sequences q
 where s.sequence_id = q.id
   and q.slug in ('yuksek-7gun', 'standart-15gun')
   and s.sira = 1
   and s.a_b_variant = 'A';

-- FU2: video primary, trial second. Same variant A template on both tracks.
update public.pazarlama_sequence_steps s
   set video_id = '7q7HCNkEot0',
       body_template = $fu2${{selamlama}},

Notu akşama bırakmamak için 90 saniye yeter. Ses veya kâğıt not fotoğrafı — Akıllı Meslektaşınız Ayşe Kaya Muayene Notu'nu taslak yazar.

90 saniyede görün:
{{video}}

15 gün, kart yok — kendi odanızda deneyin:
{{kayit}}

Önce 30 dakikada canlı bakmak isterseniz: {{demo}}

Dr. Gökhan Mamur

Bu e-postaları almak istemiyorsanız: {{unsub}}$fu2$
  from public.pazarlama_sequences q
 where s.sequence_id = q.id
   and q.slug in ('yuksek-7gun', 'standart-15gun')
   and s.sira = 2;

insert into schema_migrations (version, filename, checksum, applied_at, backfilled, note)
values (
  '243',
  '243_pazarlama_donusum_p0.sql',
  null,
  now(),
  false,
  'PAZARLAMA-DONUSUM-P0: kayit funnel table + Day 0 A trim + FU2 video-first. gonderim_acik and saatlik_tavan untouched.'
)
on conflict (version) do nothing;

commit;
