-- 240 — PAZARLAMA-GOKHAN-DAY0-A (2026-12-08): Day 0 A = Gökhan's trial-invite letter
-- ({{kayit}} primary, {{video}}, reply-for-demo). Control B is untouched.
-- FU3 drops the missing 3–10 group-class promise (Cal demo-tr-grup is 404; 1:1 wording).
-- Pending queue HTML is NOT rewritten here; sendCalistir re-renders from these templates
-- at send and stamps /ac /tik.
-- Isolated outreach CRM only. Does NOT set gonderim_acik, does NOT change saatlik_tavan.
-- Idempotent.

begin;
set local lock_timeout = '4s';

update public.pazarlama_sequence_steps s
   set subject_template = $konu$Sizi Notya'yı denemeye davet ediyorum$konu$,
       video_id = '7q7HCNkEot0',
       body_template = $gun0a${{selamlama}},

Yıllarca muayenehanede çalışmış bir çocuk hekimi olarak, hastalarımıza ayırdığımız zaman kadar, muayene sonrasında kayıt tutmaya, eski dosyalara ulaşmaya, tetkikleri değerlendirmeye ve hasta takibine harcadığımız zamanı da çok iyi biliyorum.

Bugün, geliştirilmesinde bizzat yer aldığım Notya'yı sizlerle paylaşmak istiyorum. İki hedefimiz vardı: sunduğumuz sağlık hizmetinin kalitesini artırmak ve biz hekimlerin iş yükünü hafifletmek.

Muayene sırasında konuşmanız veya el yazısı notunuzun fotoğrafını çekmeniz yeterli. Akıllı Meslektaşınız Ayşe Kaya, Muayene Notu'nu taslak olarak yazar; tetkik ve görüntüleme sonuçlarını dosyaya aktarmanıza yardımcı olur. Siz bakmadan, siz onaylamadan dosyaya geçmez. Ayşe, hastanızın geçmiş kayıtlarında aradığınız bilgilere saniyeler içinde ulaşmanızı sağlar — eski tahliller, büyüme değerleri, aşılar ve önceki muayeneler elinizin altındadır.

Sağlığım sayfası sayesinde aileler çocuklarının aşı kayıtlarına, büyüme eğrilerine ve muayene özetlerine uygulama indirmeden ulaşır; sizinle güvenli iletişim kurabilir.

Amacımız her gün bir-iki saatinizi geri kazanmanıza yardımcı olmak. Kazandığınız zamanı ailenize, kendinize veya daha fazla hastaya ayırmak sizin tercihiniz. Zaman, geri kazanamadığımız en değerli kaynağımız.

Sizi Notya'yı 15 gün boyunca, kredi kartı veya taahhüt olmadan denemeye davet ediyorum. Görüşleriniz, eleştirileriniz ve önerileriniz bizim için kıymetli.

Notya'yı ücretsiz deneyin:
{{kayit}}

Kısa bakış: {{video}}

Bu e-postayı yanıtlayarak benimle kısa bir demo da yapabilirsiniz. Sistemi size bizzat tanıtmaktan memnuniyet duyarım.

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

update public.pazarlama_sequence_steps s
   set body_template = $takip3${{selamlama}},

Bu, bu dizideki son notum. Yeni bir konu açmıyorum.

Akıllı Meslektaşınız Ayşe Kaya ve Muayene Notu'nu kendi odanızda görmek için iki yol duruyor. Demoları kendim yürüttüğüm için 30 dakikalık bakış yerleri sınırlı:

{{demo}}

Kart gerekmeden 15 gün denemek hâlâ açık:

{{kayit}}

Dr. Gökhan Mamur

Bu e-postaları almak istemiyorsanız: {{unsub}}$takip3$
  from public.pazarlama_sequences q
 where s.sequence_id = q.id
   and q.slug in ('yuksek-7gun', 'standart-15gun')
   and s.sira = 3;

insert into schema_migrations (version, filename, checksum, applied_at, backfilled, note)
values (
  '240',
  '240_pazarlama_gokhan_davet.sql',
  null,
  now(),
  false,
  'PAZARLAMA-GOKHAN-DAY0-A: Day 0 A trial letter + FU3 1:1 wording. B, gonderim_acik and saatlik_tavan untouched.'
)
on conflict (version) do nothing;

commit;
