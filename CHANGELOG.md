# Notya Mali — Changelog

Sürümleme: Semantic Versioning (MAJOR.MINOR.PATCH). Yeni özellik → MINOR, düzeltme → PATCH. Her sürüm `main`'de git tag + Mac'e kaynak yedeği.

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
