-- 219 — PAZARLAMA-GUN0-AB (2026-11-29): Kaan-approved Day 0 A/B (50/50) on yuksek-7gun and
-- standart-15gun. Isolated outreach CRM only — not a doctor-app core change.
-- Does NOT set gonderim_acik, does NOT ingest the TPK list, does NOT send.
-- Idempotent.

begin;
set local lock_timeout = '4s';

-- Allow two Day 0 rows (A and B) at the same sira.
do $$
declare c name;
begin
  select conname into c
    from pg_constraint
   where conrelid = 'public.pazarlama_sequence_steps'::regclass
     and contype = 'u'
     and pg_get_constraintdef(oid) like '%sequence_id%'
     and pg_get_constraintdef(oid) like '%sira%'
     and pg_get_constraintdef(oid) not like '%a_b_variant%';
  if c is not null then
    execute format('alter table public.pazarlama_sequence_steps drop constraint %I', c);
  end if;
end $$;

update public.pazarlama_sequence_steps
   set a_b_variant = 'A'
 where a_b_variant is null;

alter table public.pazarlama_sequence_steps
  alter column a_b_variant set default 'A';

alter table public.pazarlama_sequence_steps
  alter column a_b_variant set not null;

alter table public.pazarlama_sequence_steps
  drop constraint if exists pazarlama_sequence_steps_sequence_id_sira_variant_key;

alter table public.pazarlama_sequence_steps
  add constraint pazarlama_sequence_steps_sequence_id_sira_variant_key
  unique (sequence_id, sira, a_b_variant);

-- Later-step greeting uses the interpolator fallback (Değerli Meslektaşım).
update public.pazarlama_sequence_steps
   set body_template = replace(body_template, 'Sayın {{unvan}} {{ad_soyad}}', '{{selamlama}}')
 where body_template like 'Sayın {{unvan}} {{ad_soyad}}%';

-- Day 0 A — yüksek
update public.pazarlama_sequence_steps s
   set subject_template = 'Veliler hangi pediatristi tavsiye ediyor?',
       video_id = null,
       a_b_variant = 'A',
       body_template = $gun0a$Sayın Dr. {{soyad}},

Veliler bir pediatristi arkadaşına genellikle üç sebeple tavsiye eder: her şeyi hatırlıyor, aşıları hiç kaçırmıyor, sorduğumda cevabı hazır.

Ben Dr. Gökhan Mamur. Şişli Memorial'de Yenidoğan Yoğun Bakım Ünitesi'ni kurdum ve bölüm başkanlığını yaptım. Yoğun bir günde bu üçünü her hastada sağlamanın ne kadar zor olduğunu biliyorum. Notya, yanınızda çalışan Akıllı Meslektaşınız:

- Muayeneyi dinler ya da kâğıt notunuzun fotoğrafını okur; Muayene Notu pediatri alanlarıyla hazır gelir. Akşamları not yazmaya kalmazsınız.
- Sağlık Bakanlığı'nın güncel takvimine göre eksik aşıyı ve telafi planını çıkarır. Neyzi ve WHO eğrisinde z-skor ve hedef boy kendiliğinden gelir.
- Sorularınızı, Sağlık Bakanlığı'nın en güncel protokollerine ve Türk hekimlerin kullandığı kılavuzlara dayanarak, kaynağını göstererek cevaplar.
- Her düzeltmenizden öğrenir; birlikte çalıştıkça size daha çok benzer.

Veli de çocuğunun aşı karnesini ve büyüme eğrisini, uygulama indirmeden, sizin adınızla Sağlığım sayfasında görür. Siz zaman kazanırsınız, hastanız farkı hisseder.

30 dakikada canlı göstereyim: önünüzde örnek bir pediatri muayenesini kaydediyorum, not siz izlerken hazırlanıyor. Aklınızdaki zor bir vakayı da sorun. Demoları kendim yaptığım için haftalık sayım sınırlı: {{demo}}

Dr. Gökhan Mamur

Not: Kendiniz denemek isterseniz 15 gün ücretsiz, kart gerekmez: {{kayit}}

Bu e-postaları almak istemiyorsanız: {{unsub}}$gun0a$
  from public.pazarlama_sequences q
 where q.id = s.sequence_id
   and q.slug = 'yuksek-7gun'
   and s.sira = 1
   and s.a_b_variant = 'A';

-- Day 0 A — standart
update public.pazarlama_sequence_steps s
   set subject_template = 'Veliler hangi pediatristi tavsiye ediyor?',
       video_id = null,
       a_b_variant = 'A',
       body_template = $gun0a$Sayın Dr. {{soyad}},

Veliler bir pediatristi arkadaşına genellikle üç sebeple tavsiye eder: her şeyi hatırlıyor, aşıları hiç kaçırmıyor, sorduğumda cevabı hazır.

Ben Dr. Gökhan Mamur. Şişli Memorial'de Yenidoğan Yoğun Bakım Ünitesi'ni kurdum ve bölüm başkanlığını yaptım. Yoğun bir günde bu üçünü her hastada sağlamanın ne kadar zor olduğunu biliyorum. Notya, yanınızda çalışan Akıllı Meslektaşınız:

- Muayeneyi dinler ya da kâğıt notunuzun fotoğrafını okur; Muayene Notu pediatri alanlarıyla hazır gelir. Akşamları not yazmaya kalmazsınız.
- Sağlık Bakanlığı'nın güncel takvimine göre eksik aşıyı ve telafi planını çıkarır. Neyzi ve WHO eğrisinde z-skor ve hedef boy kendiliğinden gelir.
- Sorularınızı, Sağlık Bakanlığı'nın en güncel protokollerine ve Türk hekimlerin kullandığı kılavuzlara dayanarak, kaynağını göstererek cevaplar.
- Her düzeltmenizden öğrenir; birlikte çalıştıkça size daha çok benzer.

Veli de çocuğunun aşı karnesini ve büyüme eğrisini, uygulama indirmeden, sizin adınızla Sağlığım sayfasında görür. Siz zaman kazanırsınız, hastanız farkı hisseder.

30 dakikada canlı göstereyim: önünüzde örnek bir pediatri muayenesini kaydediyorum, not siz izlerken hazırlanıyor. Aklınızdaki zor bir vakayı da sorun. Demoları kendim yaptığım için haftalık sayım sınırlı: {{demo}}

Dr. Gökhan Mamur

Not: Kendiniz denemek isterseniz 15 gün ücretsiz, kart gerekmez: {{kayit}}

Bu e-postaları almak istemiyorsanız: {{unsub}}$gun0a$
  from public.pazarlama_sequences q
 where q.id = s.sequence_id
   and q.slug = 'standart-15gun'
   and s.sira = 1
   and s.a_b_variant = 'A';

insert into public.pazarlama_sequence_steps (
  id, sequence_id, sira, delay_hours, subject_template, body_template, video_id, a_b_variant, kanal
)
select
  '11111111-1111-4111-8111-1111111111b0',
  q.id, 1, 0,
  'Muayene biter, not hazırdır',
  $gun0b$Sayın Dr. {{soyad}},

Gün içinde muayene, akşam not, aşı karnesi, persentil; arada da velilerden "aşısı ne zaman?" mesajları. Bu döngüyü hepimiz biliyoruz.

Ben Dr. Gökhan Mamur. Şişli Memorial'de Yenidoğan Yoğun Bakım Ünitesi'ni kurdum ve bölüm başkanlığını yaptım. Notya bu döngüyü kırıyor; yanınızda çalışan Akıllı Meslektaşınız:

- Muayeneyi dinler ya da kâğıt notunuzun fotoğrafını okur; Muayene Notu pediatri alanlarıyla hazır gelir. Akşamları not yazmaya kalmazsınız.
- Sağlık Bakanlığı'nın güncel takvimine göre eksik aşıyı ve telafi planını çıkarır. Neyzi ve WHO eğrisinde z-skor ve hedef boy kendiliğinden gelir.
- Sorularınızı, Sağlık Bakanlığı'nın en güncel protokollerine ve Türk hekimlerin kullandığı kılavuzlara dayanarak, kaynağını göstererek cevaplar.
- Her düzeltmenizden öğrenir; birlikte çalıştıkça size daha çok benzer.

Veli de çocuğunun aşı karnesini ve büyüme eğrisini, uygulama indirmeden, sizin adınızla Sağlığım sayfasında görür. Siz zaman kazanırsınız, hastanız farkı hisseder.

30 dakikada canlı göstereyim: önünüzde örnek bir pediatri muayenesini kaydediyorum, not siz izlerken hazırlanıyor. Aklınızdaki zor bir vakayı da sorun. Demoları kendim yaptığım için haftalık sayım sınırlı: {{demo}}

Dr. Gökhan Mamur

Not: Kendiniz denemek isterseniz 15 gün ücretsiz, kart gerekmez: {{kayit}}

Bu e-postaları almak istemiyorsanız: {{unsub}}$gun0b$,
  null, 'B', 'email'
from public.pazarlama_sequences q
where q.slug = 'yuksek-7gun'
on conflict (sequence_id, sira, a_b_variant) do update
  set subject_template = excluded.subject_template,
      body_template = excluded.body_template,
      video_id = excluded.video_id,
      delay_hours = excluded.delay_hours;

insert into public.pazarlama_sequence_steps (
  id, sequence_id, sira, delay_hours, subject_template, body_template, video_id, a_b_variant, kanal
)
select
  '22222222-2222-4222-8222-2222222222b0',
  q.id, 1, 0,
  'Muayene biter, not hazırdır',
  $gun0b$Sayın Dr. {{soyad}},

Gün içinde muayene, akşam not, aşı karnesi, persentil; arada da velilerden "aşısı ne zaman?" mesajları. Bu döngüyü hepimiz biliyoruz.

Ben Dr. Gökhan Mamur. Şişli Memorial'de Yenidoğan Yoğun Bakım Ünitesi'ni kurdum ve bölüm başkanlığını yaptım. Notya bu döngüyü kırıyor; yanınızda çalışan Akıllı Meslektaşınız:

- Muayeneyi dinler ya da kâğıt notunuzun fotoğrafını okur; Muayene Notu pediatri alanlarıyla hazır gelir. Akşamları not yazmaya kalmazsınız.
- Sağlık Bakanlığı'nın güncel takvimine göre eksik aşıyı ve telafi planını çıkarır. Neyzi ve WHO eğrisinde z-skor ve hedef boy kendiliğinden gelir.
- Sorularınızı, Sağlık Bakanlığı'nın en güncel protokollerine ve Türk hekimlerin kullandığı kılavuzlara dayanarak, kaynağını göstererek cevaplar.
- Her düzeltmenizden öğrenir; birlikte çalıştıkça size daha çok benzer.

Veli de çocuğunun aşı karnesini ve büyüme eğrisini, uygulama indirmeden, sizin adınızla Sağlığım sayfasında görür. Siz zaman kazanırsınız, hastanız farkı hisseder.

30 dakikada canlı göstereyim: önünüzde örnek bir pediatri muayenesini kaydediyorum, not siz izlerken hazırlanıyor. Aklınızdaki zor bir vakayı da sorun. Demoları kendim yaptığım için haftalık sayım sınırlı: {{demo}}

Dr. Gökhan Mamur

Not: Kendiniz denemek isterseniz 15 gün ücretsiz, kart gerekmez: {{kayit}}

Bu e-postaları almak istemiyorsanız: {{unsub}}$gun0b$,
  null, 'B', 'email'
from public.pazarlama_sequences q
where q.slug = 'standart-15gun'
on conflict (sequence_id, sira, a_b_variant) do update
  set subject_template = excluded.subject_template,
      body_template = excluded.body_template,
      video_id = excluded.video_id,
      delay_hours = excluded.delay_hours;

delete from public.pazarlama_ab_tests
 where ad in ('yuksek-gun0-konu', 'yuksek-gun0', 'standart-gun0');

insert into public.pazarlama_ab_tests (ad, step_id, varyant)
select 'yuksek-gun0', s.id, s.a_b_variant
  from public.pazarlama_sequence_steps s
  join public.pazarlama_sequences q on q.id = s.sequence_id
 where q.slug = 'yuksek-7gun' and s.sira = 1;

insert into public.pazarlama_ab_tests (ad, step_id, varyant)
select 'standart-gun0', s.id, s.a_b_variant
  from public.pazarlama_sequence_steps s
  join public.pazarlama_sequences q on q.id = s.sequence_id
 where q.slug = 'standart-15gun' and s.sira = 1;

insert into schema_migrations (version, filename, checksum, applied_at, backfilled, note)
values (
  '219',
  '219_pazarlama_gun0_ab.sql',
  null,
  now(),
  false,
  'PAZARLAMA-GUN0-AB: Day 0 A/B 50/50 on yuksek-7gun + standart-15gun; greeting fallback Değerli Meslektaşım. gonderim_acik untouched.'
)
on conflict (version) do nothing;

commit;
