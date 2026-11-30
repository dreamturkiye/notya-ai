-- 221 — PAZARLAMA-TAKIP-2-3 (2026-11-29): follow-up emails 2 (deepen demo/trial) and 3
-- (last window) on yuksek-7gun and standart-15gun. Drops leftover draft steps 4–5 so
-- email 3 is actually the last send. Isolated outreach CRM only — not a doctor-app
-- core change. Does NOT set gonderim_acik, does NOT ingest the TPK list, does NOT send.
-- Idempotent. Throttle 10/h lives in PR #723 / migration 220 — this file does not touch it.

begin;
set local lock_timeout = '4s';

update public.pazarlama_sequences
   set ad = 'Yüksek kalite 7 gün · 3 dokunuş',
       aciklama = 'Gün 0 A/B; gün 2 deneme (15 gün, kart yok); gün 5 son bakış. Adımlar 4–5 düşürüldü.'
 where slug = 'yuksek-7gun';

update public.pazarlama_sequences
   set ad = 'Standart 15 gün · 3 dokunuş',
       aciklama = 'Gün 0 A/B; gün 5 deneme (15 gün, kart yok); gün 12 son bakış. Adımlar 4–5 düşürüldü.'
 where slug = 'standart-15gun';

-- Email 2 — deepen (trial primary, demo secondary). Same copy on both tracks; timing differs.
update public.pazarlama_sequence_steps s
   set delay_hours = case q.slug when 'yuksek-7gun' then 48 else 120 end,
       subject_template = 'Kendiniz deneyin — 15 gün, kart yok',
       video_id = null,
       a_b_variant = 'A',
       body_template = $takip2${{selamlama}},

Notu akşama bırakmamak için iki yol var: ses ve kâğıt not fotoğrafı. İkisini aynı muayenede de kullanabilirsiniz.

Akıllı Meslektaşınız Ayşe Kaya, Muayene Notu'nu taslak olarak yazar. Siz bakmadan, siz onaylamadan dosyaya geçmez. Fısıltı, gelen aşıyı ve kontrol tarihini hatırlatır.

Bunu kendi odanızda denemenizi istiyorum. 15 gün tam erişim, kredi kartı gerekmez. Pediatri ekranı kayıt olur olmaz açılır.

{{kayit}}

Dr. Gökhan Mamur

Önce 30 dakikada canlı bakmak isterseniz: {{demo}}

Bu e-postaları almak istemiyorsanız: {{unsub}}$takip2$
  from public.pazarlama_sequences q
 where q.id = s.sequence_id
   and q.slug in ('yuksek-7gun', 'standart-15gun')
   and s.sira = 2;

-- Email 3 — last window (demo primary, trial still open).
update public.pazarlama_sequence_steps s
   set delay_hours = case q.slug when 'yuksek-7gun' then 120 else 288 end,
       subject_template = 'Bu dizinin son notu — yerler sınırlı',
       video_id = null,
       a_b_variant = 'A',
       body_template = $takip3${{selamlama}},

Bu, bu dizideki son notum. Yeni bir konu açmıyorum.

Akıllı Meslektaşınız Ayşe Kaya ve Muayene Notu'nu kendi odanızda görmek için iki yol duruyor. Demoları kendim yürüttüğüm için grup bakış yerleri her hafta sınırlı — 30 dakika, 3–10 meslektaş aynı saatte:

{{demo}}

Kart gerekmeden 15 gün denemek hâlâ açık:

{{kayit}}

Dr. Gökhan Mamur

Bu e-postaları almak istemiyorsanız: {{unsub}}$takip3$
  from public.pazarlama_sequences q
 where q.id = s.sequence_id
   and q.slug in ('yuksek-7gun', 'standart-15gun')
   and s.sira = 3;

-- Email 3 is the last window: drop leftover draft steps 4–5 (and any A/B rows at those sira).
delete from public.pazarlama_ab_tests t
 using public.pazarlama_sequence_steps s
 join public.pazarlama_sequences q on q.id = s.sequence_id
 where t.step_id = s.id
   and q.slug in ('yuksek-7gun', 'standart-15gun')
   and s.sira >= 4;

delete from public.pazarlama_sequence_steps s
 using public.pazarlama_sequences q
 where s.sequence_id = q.id
   and q.slug in ('yuksek-7gun', 'standart-15gun')
   and s.sira >= 4;

insert into schema_migrations (version, filename, checksum, applied_at, backfilled, note)
values (
  '221',
  '221_pazarlama_takip_2_3.sql',
  null,
  now(),
  false,
  'PAZARLAMA-TAKIP-2-3: emails 2+3 (deepen + last window) on yuksek-7gun D2/D5 and standart-15gun D5/D12; drop steps 4–5. gonderim_acik untouched.'
)
on conflict (version) do nothing;

commit;
