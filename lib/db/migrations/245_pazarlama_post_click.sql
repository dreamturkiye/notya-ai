-- 245 — PAZARLAMA-POST-CLICK (2026-12-16)
-- Day 0 A/B: Gökhan 15-dk Cal.com 1:1 primary CTA + small /kayit trial. The retired
-- no-login sample token is gone (prod 404). FU2/FU3 lose that token; demo now expands to Cal.com at send.
-- Funnel adim=click allowed. Hard-bounce hygiene: cancel pending + suppress. Does NOT
-- set gonderim_acik. Does NOT change saatlik_tavan. Pending queue HTML is NOT rewritten;
-- sendCalistir re-renders from these templates. Isolated outreach CRM only. Idempotent.

begin;
set local lock_timeout = '4s';

alter table public.pazarlama_funnel_events drop constraint if exists pazarlama_funnel_events_adim_check;
alter table public.pazarlama_funnel_events
  add constraint pazarlama_funnel_events_adim_check
  check (adim in ('gorunum', 'odak', 'gonder', 'hata', 'basari', 'click'));

-- Day 0 A — conventional doctor-to-doctor. Clinical-note acronym in the pasted draft was swapped to Muayene Notu.
update public.pazarlama_sequence_steps s
   set subject_template = $konua$Doktor doktora: Notya'yı 15 dakikada birlikte görelim mi?$konua$,
       video_id = null,
       body_template = $gun0a$Merhaba Dr. {{ad}},

Ben Gökhan Mamur, çocuk hekimiyim. Notya'yı, muayene sırasındaki not ve Muayene Notu yükünü üzerimizden alsın diye hekim gözüyle kurduk: Akıllı Meslektaşınız Ayşe Kaya muayeneyi dinleyip notu, reçete taslağını ve hasta özetini sizin yerinize hazırlıyor.

Anlatmak yerine göstermek isterim. Sizinle birebir, 15 dakikalık kısa bir demo yapalım — kendi bir vakanızdan örnekle, ekranda.

Gökhan ile 15 dakikalık demo ayarla:
{{demo}}

Kolay gelsin,
Dr. Gökhan Mamur
Çocuk Sağlığı ve Hastalıkları · Notya kurucu ortağı

Kendiniz denemek isterseniz 15 günlük ücretsiz deneme:
{{kayit}}

Bu e-postaları almak istemiyorsanız: {{unsub}}$gun0a$
  from public.pazarlama_sequences q
 where s.sequence_id = q.id
   and q.slug in ('yuksek-7gun', 'standart-15gun')
   and s.sira = 1
   and s.a_b_variant = 'A';

-- Day 0 B — bolder hook. Stays variant B (50/50). Same Cal.com 1:1 primary CTA.
update public.pazarlama_sequence_steps s
   set subject_template = $konub$Muayene notlarını bu akşam siz yazmayın$konub$,
       video_id = null,
       body_template = $gun0b$Merhaba Dr. {{ad}},

Günün sonunda sizi bekleyen notlar tanıdık geldi mi? Notya'yı tam da bunun için kurduk: Akıllı Meslektaşınız Ayşe Kaya muayeneyi dinliyor; Muayene Notu'nu, reçete taslağını ve hasta özetini siz daha odadan çıkmadan hazırlıyor.

Ben de bir çocuk hekimiyim — size satış yapmak değil, hekim hekime göstermek istiyorum. 15 dakika ayırın, kendi bir vakanızla canlı deneyelim.

Gökhan ile 15 dakikalık demo:
{{demo}}

Dr. Gökhan Mamur
Çocuk Sağlığı ve Hastalıkları · Notya

Hemen kendiniz denemek için: 15 gün ücretsiz —
{{kayit}}

Bu e-postaları almak istemiyorsanız: {{unsub}}$gun0b$
  from public.pazarlama_sequences q
 where s.sequence_id = q.id
   and q.slug in ('yuksek-7gun', 'standart-15gun')
   and s.sira = 1
   and s.a_b_variant = 'B';

-- FU2 — strip the retired sample token; demo is Cal.com at send.
update public.pazarlama_sequence_steps s
   set body_template = $fu2${{selamlama}},

Notu akşama bırakmamak için 90 saniye yeter. Ses veya kâğıt not fotoğrafı — Akıllı Meslektaşınız Ayşe Kaya Muayene Notu'nu taslak yazar.

90 saniyede görün:
{{video}}

15 gün, kart yok — kendi odanızda deneyin:
{{kayit}}

Önce 15 dakikada canlı bakmak isterseniz: {{demo}}

Dr. Gökhan Mamur

Bu e-postaları almak istemiyorsanız: {{unsub}}$fu2$
  from public.pazarlama_sequences q
 where s.sequence_id = q.id
   and q.slug in ('yuksek-7gun', 'standart-15gun')
   and s.sira = 2;

-- FU3 — strip the retired sample token.
update public.pazarlama_sequence_steps s
   set body_template = $fu3${{selamlama}},

Bu, bu dizideki son notum. Yeni bir konu açmıyorum.

Akıllı Meslektaşınız Ayşe Kaya ve Muayene Notu'nu kendi odanızda görmek için iki yol duruyor. Demoları kendim yürüttüğüm için 15 dakikalık bakış yerleri sınırlı:

{{demo}}

Kart gerekmeden 15 gün denemek hâlâ açık:

{{kayit}}

Dr. Gökhan Mamur

Bu e-postaları almak istemiyorsanız: {{unsub}}$fu3$
  from public.pazarlama_sequences q
 where s.sequence_id = q.id
   and q.slug in ('yuksek-7gun', 'standart-15gun')
   and s.sira = 3;

-- List hygiene: hard bounces stay status=bounced; pending cancelled; unsubscribed_at set
-- so they cannot re-enter the send gate. Does not slow sending (no cap change).
update public.pazarlama_contacts
   set next_action = null,
       unsubscribed_at = coalesce(unsubscribed_at, now()),
       updated_at = now()
 where status = 'bounced';

update public.pazarlama_send_queue q
   set status = 'cancelled', skip_reason = 'bounce'
 where q.status = 'pending'
   and q.contact_id in (select id from public.pazarlama_contacts where status = 'bounced');

insert into schema_migrations (version, filename, checksum, applied_at, backfilled, note)
values (
  '245',
  '245_pazarlama_post_click.sql',
  null,
  now(),
  false,
  'PAZARLAMA-POST-CLICK: Day 0 A/B Cal.com 1:1 + /kayit; sample CTA retired; funnel click; bounce hygiene. gonderim_acik and saatlik_tavan untouched.'
)
on conflict (version) do nothing;

commit;
