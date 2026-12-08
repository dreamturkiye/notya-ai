# Notya Mali — Changelog

Sürümleme: Semantic Versioning (MAJOR.MINOR.PATCH). Yeni özellik → MINOR, düzeltme → PATCH. Her sürüm `main`'de git tag + Mac'e kaynak yedeği.

## [1.1.2] - 2026-12-08
### Duzeltildi
- Asistan konusma ici geri bildirim: brans degistirince (window.location.reload) son geri bildirim tekrar 'Not aldim. Tesekkur ederim.' onayi gosterip Telegram'a TEKRAR gonderiliyordu. Istemci tekillestirme artik icerik hash'i + sessionStorage ile reload-bagisik; sunucu gozlemcisi icerik tabanli dedup_anahtar yaziyor (feedbackYaz 7 gun dedup backstop). Kilitli ses motoru degismedi.

## v1.1.1 — 2026-12-08
- Müttefik reçete kilidi artık SUNUCU tarafında (ÖZEL-BRANS-RECETE-ROUTE-LOCK, 29.03.2025 md.16): PR #775 kilidi yalnız Doktor Araçları kataloğundaydı; müttefik bir hesap (fizyoterapi, klinik-psikolog, diyetisyen, ergoterapi, odyoloji) reçete/tetkik-rapor/SGK-Medula/e-Nabız rotalarına derin bağlantıyla hâlâ ulaşabiliyordu. Yeni saf, birim-testli muhafız `lib/doktor/receteYetkisi.ts` (`receteYoluAcikMi` / `assertReceteYetkili`) hesabın branşını `users.specialty`'den çözüp müttefik slug'larını temiz 403 ile reddeder; hekim-klinik + 30 tıp branşı (ve tıp hekimi `fizik-tedavi`, `fizyoterapi` değil) serbest.
- Kapılanan sunucu rotaları: `araclar/{erecete,ilac-interaksiyon,icd10,enabiz,enabiz/mbys,enabiz/mbys/bildir,sgk-rapor,sgk-rapor/pdf,cocuk-rapor,cozger-takip,cozger-takip/pdf}`, `medula/recete`, ve muayene-sonu reçete yazımının kalıcılaştığı `ilaclar{,/[id],/doz-oner}` (GET okuma açık kalır). Tetkik aracının sunucu rotası yok — istem kâğıdı istemci tarafında yazdırılır. `bransAnahtari`/`SpecialtyKey` değişmedi.
- Bookkeeping: migration `veri_ogrenme_profili` repo aynası `lib/db/migrations/241_veri_ogrenme_profili.sql` (240 doluydu) + ülke taşıma kuyruğu & açık taahhüt kayıtları.
- Ses omurgası kilidi 42/42 sağlam (hiçbir kilitli dosya değişmedi).

## v1.1.0 — 2026-12-08
- Özel Branşlar parite (ÖZEL-BRANS-PARITE-01): 10 Özel Branş artık bir `doktor` hesabında gerçek Doktor uygulamasını açıyor — branş seçince çok-hekimli Notya Klinik YÖNETİM kabuğuna düşme hatası giderildi (`BransDegistir` + saf `bransGecisHedefi`). notya-klinik yalnız gerçek klinik/müttefik hesabın evi.
- 10 `beta-hazir` branş bölümü Doktor uygulaması kaydına bağlandı (`specialtyProfile` → `KLINIK_CHAPTERS`): doktor artık jenerik "genel" yerine branşa doğru bölümü görüyor. `bransAnahtari` değişmedi (alan sızması + müttefik kilidi korunur).
- Müttefik yasal kilit Doktor Araçları kataloğunda (29.03.2025 md.16): fizyoterapi/klinik-psikolog/diyetisyen/ergoterapi/odyoloji reçete·Medula·e-Nabız·tetkik·ICD görmez; hekim-klinik (saç ekimi, estetik cerrahi, medikal estetik, klinik dermatoloji, longevity) tam katalog.
- Ses omurgası kilidi 42/42 sağlam (hiçbir kilitli dosya değişmedi). Kalan derinlik/işler: `docs/OPEN-COMMITMENTS.md` ÖZEL-BRANS-PARITE-01.

## v1.0.0 — 2026-12-07
- Mali konsol ortak kabuk + terazi papercraft arka plan; premium landing; mali favicon/başlık.
- Derya: eylem katmanı (müşavir onaylı), Ayarlar paritesi (profil fotoğrafı + öğrenme), rehber (tam KB + "götür →" butonu), açık mavi Fısıltı, "Uzman Derya".
- Görev sistemi + Takvim panosu + sekreter görev otomasyonu (Faz 1).
- Kapsamlı Raporlar (KDV/beyan/portföy/görev/MASAK; CSV + PDF; rol bazlı).
- Büro kullanıcıları (ekip/RBAC) + müşteri portalı KVKK erişim kapısı (e-posta OTP / müşavir PIN).
- Foto otomatik küçültme (yükleme hatası yerine); üst-bar müşavir ismi düzeltmesi.
- Supabase migration 227–237 uygulandı ve doğrulandı.
