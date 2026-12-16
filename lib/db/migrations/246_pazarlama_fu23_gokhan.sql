-- 246 — PAZARLAMA-POST-CLICK follow-up (2026-12-16)
-- FU2 + FU3: Gökhan 15-dk Cal.com 1:1 letters (single variant, both sequences).
-- Video token retired from these steps (primary CTA is the 1:1 booking). Day 0 A/B
-- untouched. Does NOT set gonderim_acik. Does NOT change saatlik_tavan.
-- Isolated outreach CRM only. Idempotent.

begin;
set local lock_timeout = '4s';

update public.pazarlama_sequence_steps s
   set subject_template = $konu2$Notları Ayşe yazsın — 15 dakikada göstereyim$konu2$,
       video_id = null,
       body_template = $fu2$Merhaba Dr. {{ad}},

Geçen gün yazmıştım: Akıllı Meslektaşınız Ayşe Kaya Muayene Notu'nu, reçete taslağını ve hasta özetini sizin yerinize hazırlıyor. En sık gelen soru şu: "Kendi hastamda gerçekten işe yarar mı?"

Bunu en iyi birlikte görürüz — 15 dakika, birebir, kendi bir vakanızla.

Gökhan ile demo ayarla:
{{demo}}

Dr. Gökhan Mamur
Çocuk Sağlığı ve Hastalıkları · Notya

Vakit ayırmak zorsa, 15 gün ücretsiz kendiniz deneyin:
{{kayit}}

Bu e-postaları almak istemiyorsanız: {{unsub}}$fu2$
  from public.pazarlama_sequences q
 where s.sequence_id = q.id
   and q.slug in ('yuksek-7gun', 'standart-15gun')
   and s.sira = 2;

update public.pazarlama_sequence_steps s
   set subject_template = $konu3$Son bir not, Dr. {{ad}}$konu3$,
       video_id = null,
       body_template = $fu3$Merhaba Dr. {{ad}},

Sizi meşgul etmeyeyim — bu son hatırlatmam olsun. Akıllı Meslektaşınız Ayşe Kaya ile Notya'yı iki yoldan görebilirsiniz:

• 15 dakikalık birebir demo, benimle:
{{demo}}

• ya da kendiniz, 15 gün ücretsiz:
{{kayit}}

Hekim hekime; hangisi size uyuyorsa.

Dr. Gökhan Mamur
Çocuk Sağlığı ve Hastalıkları · Notya

Bu e-postaları almak istemiyorsanız: {{unsub}}$fu3$
  from public.pazarlama_sequences q
 where s.sequence_id = q.id
   and q.slug in ('yuksek-7gun', 'standart-15gun')
   and s.sira = 3;

insert into schema_migrations (version, filename, checksum, applied_at, backfilled, note)
values (
  '246',
  '246_pazarlama_fu23_gokhan.sql',
  null,
  now(),
  false,
  'PAZARLAMA-POST-CLICK: FU2/FU3 Gökhan 15-dk letters; video retired. gonderim_acik and saatlik_tavan untouched.'
)
on conflict (version) do nothing;

commit;
