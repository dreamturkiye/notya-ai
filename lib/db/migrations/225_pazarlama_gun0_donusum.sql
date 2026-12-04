-- 225 — PAZARLAMA-GUN0-DONUSUM (2026-12-04): Day 0 A/B — one CTA (demo), 130–170 words,
-- {{video}} = public intro 7q7HCNkEot0. Pending queue HTML is NOT rewritten here; sendCalistir
-- re-renders from these templates at send and stamps /ac /tik.
-- Isolated outreach CRM only. Does NOT set gonderim_acik, does NOT change saatlik_tavan.
-- Idempotent.

begin;
set local lock_timeout = '4s';

update public.pazarlama_sequence_steps s
   set subject_template = 'Veliler hangi pediatristi tavsiye ediyor?',
       video_id = '7q7HCNkEot0',
       body_template = $gun0a$Sayın Dr. {{soyad}},

Veliler bir pediatristi arkadaşına genellikle üç sebeple tavsiye eder: her şeyi hatırlıyor, aşıları hiç kaçırmıyor, sorduğumda cevabı hazır. Yoğun bir günde bu üçünü her hastada tutmak zor; not ve tarama günde iki saate kadar gidiyor.

Ben Dr. Gökhan Mamur. Şişli Memorial'de Yenidoğan Yoğun Bakım Ünitesi'ni kurdum ve bölüm başkanlığını yaptım. Notya, Türk pediatrisine özel Akıllı Meslektaşınız Ayşe Kaya. Muayeneyi dinler ya da kâğıt notunuzun fotoğrafını okur; ikisini aynı bakışta da kullanabilirsiniz. Muayene Notu pediatri alanlarıyla hazır gelir. Hasta dosyasındaki yaklaşık altı aylık kaydı on saniyede sorarsınız. Fısıltı, gelen aşıyı ve kontrol tarihini unutturmaz. Kaynağı Sağlık Bakanlığı takvimi ve Türk hekimlerin kullandığı kılavuzlardır. Veli, uygulama indirmeden, Sağlığım sayfasında aşı karnesini ve büyüme eğrisini sizin adınızla görür. Siz zaman kazanırsınız; bakım kalitesi yükselir.

Kısa bakış: {{video}}

30 dakikada canlı göstereyim — yerler sınırlı: {{demo}}

Dr. Gökhan Mamur

Bu e-postaları almak istemiyorsanız: {{unsub}}$gun0a$
  from public.pazarlama_sequences q
 where s.sequence_id = q.id
   and q.slug in ('yuksek-7gun', 'standart-15gun')
   and s.sira = 1
   and s.a_b_variant = 'A';

update public.pazarlama_sequence_steps s
   set subject_template = 'Muayene biter, not hazırdır',
       video_id = '7q7HCNkEot0',
       body_template = $gun0b$Sayın Dr. {{soyad}},

Gün içinde muayene, akşam not, aşı karnesi, persentil; arada da velilerden "aşısı ne zaman?" mesajları. Bu döngü günde iki saate kadar gidiyor; her şeyi hatırlamak zorlaşıyor.

Ben Dr. Gökhan Mamur. Şişli Memorial'de Yenidoğan Yoğun Bakım Ünitesi'ni kurdum ve bölüm başkanlığını yaptım. Notya bu döngüyü kırıyor. Türk pediatrisine özel Akıllı Meslektaşınız Ayşe Kaya, Muayene Notu'nu sesinizden veya kâğıt not fotoğrafından yazar; ikisini aynı bakışta da kullanabilirsiniz. Hasta dosyasındaki yaklaşık altı aylık kaydı on saniyede sorarsınız. Fısıltı, gelen aşıyı ve kontrol tarihini unutturmaz. Kaynağı Sağlık Bakanlığı takvimi ve Türk hekimlerin kullandığı kılavuzlardır. Veli, uygulama indirmeden, Sağlığım sayfasında aşı karnesini ve büyüme eğrisini sizin adınızla görür. Siz zaman kazanırsınız; bakım kalitesi yükselir.

Kısa bakış: {{video}}

30 dakikada canlı göstereyim — yerler sınırlı: {{demo}}

Dr. Gökhan Mamur

Bu e-postaları almak istemiyorsanız: {{unsub}}$gun0b$
  from public.pazarlama_sequences q
 where s.sequence_id = q.id
   and q.slug in ('yuksek-7gun', 'standart-15gun')
   and s.sira = 1
   and s.a_b_variant = 'B';

insert into schema_migrations (version, filename, checksum, applied_at, backfilled, note)
values (
  '225',
  '225_pazarlama_gun0_donusum.sql',
  null,
  now(),
  false,
  'PAZARLAMA-GUN0-DONUSUM: Day 0 one CTA + video + 130-170 words. gonderim_acik and saatlik_tavan untouched.'
)
on conflict (version) do nothing;

commit;
