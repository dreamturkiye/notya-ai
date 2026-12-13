-- 244 — NOTYA-DENE-02 (2026-12-13, Kaan approved): wire the public no-login hands-on sample
-- (/dene) into the TPK sequence as the lowest-friction FIRST rung, ahead of /kayit and /demo.
-- Adds the {{dene}} CTA to Day 0 A, Day 0 B, FU2 and FU3, keeping every existing CTA below it.
-- The {{dene}} line is IDENTICAL in Day 0 A and Day 0 B, so the only A/B difference stays the
-- subject/body. Mirrored 1:1 in the seed lib/pazarlama/tohum.ts (sendCalistir re-renders from
-- these templates at send, so both must match).
-- Does NOT touch subjects, delays, a_b_variant, saatlik_tavan or gonderim_acik. video_id untouched.
-- Pending queue HTML is NOT rewritten here; sendCalistir re-renders from these templates at send
-- and stamps /ac /tik (the {{dene}} CTA is wrapped through /api/pazarlama/tik, hedef=dene — a
-- DISTINCT click metric, never folded into the demo funnel).
-- UPDATE-only, non-destructive, idempotent. Türkiye/main first; country carry queued.

begin;
set local lock_timeout = '4s';

-- Day 0 A (Gökhan trial letter) — {{dene}} first, then the existing {{kayit}} / {{video}} CTAs.
update public.pazarlama_sequence_steps s
   set body_template = $gun0a${{selamlama}},

Yıllarca muayenehanede çalışmış bir çocuk hekimi olarak, muayene sonrası kayıt, eski dosya ve tetkik işinin günde bir-iki saati yediğini biliyorum.

Geliştirilmesinde yer aldığım Notya'yı 15 gün, kart ve taahhüt olmadan denemenizi istiyorum. Muayene sırasında konuşmanız veya el yazısı notunuzun fotoğrafını çekmeniz yeterli. Akıllı Meslektaşınız Ayşe Kaya, Muayene Notu'nu taslak yazar; siz bakmadan, siz onaylamadan dosyaya geçmez. Eski tahliller, büyüme değerleri ve aşılar elinizin altındadır. Aileler uygulama indirmeden Sağlığım sayfasında aşı karnesini görür.

Kayıt olmadan, 90 saniyede kendiniz deneyin: {{dene}}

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

-- Day 0 B (control) — same {{dene}} line, placed before the existing {{video}} / {{demo}} CTAs.
update public.pazarlama_sequence_steps s
   set body_template = $gun0b$Sayın Dr. {{soyad}},

Gün içinde muayene, akşam not, aşı karnesi, persentil; arada da velilerden "aşısı ne zaman?" mesajları. Bu döngü günde iki saate kadar gidiyor; her şeyi hatırlamak zorlaşıyor.

Ben Dr. Gökhan Mamur. Şişli Memorial'de Yenidoğan Yoğun Bakım Ünitesi'ni kurdum ve bölüm başkanlığını yaptım. Notya bu döngüyü kırıyor. Türk pediatrisine özel Akıllı Meslektaşınız Ayşe Kaya, Muayene Notu'nu sesinizden veya kâğıt not fotoğrafından yazar; ikisini aynı bakışta da kullanabilirsiniz. Hasta dosyasındaki yaklaşık altı aylık kaydı on saniyede sorarsınız. Fısıltı, gelen aşıyı ve kontrol tarihini unutturmaz. Kaynağı Sağlık Bakanlığı takvimi ve Türk hekimlerin kullandığı kılavuzlardır. Veli, uygulama indirmeden, Sağlığım sayfasında aşı karnesini ve büyüme eğrisini sizin adınızla görür. Siz zaman kazanırsınız; bakım kalitesi yükselir.

Kayıt olmadan, 90 saniyede kendiniz deneyin: {{dene}}

Kısa bakış: {{video}}

30 dakikada canlı göstereyim — yerler sınırlı: {{demo}}

Dr. Gökhan Mamur

Bu e-postaları almak istemiyorsanız: {{unsub}}$gun0b$
  from public.pazarlama_sequences q
 where s.sequence_id = q.id
   and q.slug in ('yuksek-7gun', 'standart-15gun')
   and s.sira = 1
   and s.a_b_variant = 'B';

-- FU2 — {{dene}} above the existing video / kayıt CTAs.
update public.pazarlama_sequence_steps s
   set body_template = $fu2${{selamlama}},

Notu akşama bırakmamak için 90 saniye yeter. Ses veya kâğıt not fotoğrafı — Akıllı Meslektaşınız Ayşe Kaya Muayene Notu'nu taslak yazar.

Önce kayıt olmadan 90 saniyede deneyin: {{dene}}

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

-- FU3 — {{dene}} as the low-friction first option alongside the existing demo / kayıt CTAs.
update public.pazarlama_sequence_steps s
   set body_template = $fu3${{selamlama}},

Bu, bu dizideki son notum. Yeni bir konu açmıyorum.

Akıllı Meslektaşınız Ayşe Kaya ve Muayene Notu'nu kendi odanızda görmenin en hızlı yolu — kayıt bile gerekmez, 90 saniyede kendiniz deneyin:

{{dene}}

Dilerseniz 30 dakikada canlı da gösteririm; demoları kendim yürüttüğüm için yerler sınırlı:

{{demo}}

Kart gerekmeden 15 gün denemek hâlâ açık:

{{kayit}}

Dr. Gökhan Mamur

Bu e-postaları almak istemiyorsanız: {{unsub}}$fu3$
  from public.pazarlama_sequences q
 where s.sequence_id = q.id
   and q.slug in ('yuksek-7gun', 'standart-15gun')
   and s.sira = 3;

insert into schema_migrations (version, filename, checksum, applied_at, backfilled, note)
values (
  '244',
  '244_pazarlama_dene_cta.sql',
  null,
  now(),
  false,
  'NOTYA-DENE-02: {{dene}} no-login sample CTA as the lowest-friction first rung in Day 0 A/B, FU2, FU3. Subjects, delays, variant, saatlik_tavan and gonderim_acik untouched.'
)
on conflict (version) do nothing;

commit;
