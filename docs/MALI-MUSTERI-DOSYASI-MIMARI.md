# Mali Müşteri Dosyası & Otomasyon Mimarisi (MALI-MUSTERI-DOSYASI-01)

**Durum:** Phase 1 tam inşa (Vercel-safe kontrol düzlemi). Phase 2 çerçeve + referans adaptörler
inşa; tam vendor rollout + canlı test **özel VPS worker** ayağa kalkınca (Kaan'ın İstanbul VPS'i).
**Kapsam:** Türkiye-only (Türk muhasebe/vergi mevzuatı). Ses/ses-kilit DOKUNULMADI.

Kaan (kurucu) onayı: müşteri muhasebe sistemlerini **her yerde Web/RDP, resmî API'si olan müşteride
API ile** otomatikleştir. Türk KOBİ'lerin çoğunda API yok → Web/RDP birincil yol. Kırılmayı en aza
indirecek şekilde kur. Büyük bir sistem — tek dalda fazlar hâlinde.

---

## 0. Ürün özeti

Müşavir (SMMM/YMM), her mükellefi (müşterisi) için bir **Müşteri Dosyası** tutar; bu dosya
mükellefin muhasebe sistemine (Paraşüt, Orka, Logo, Mikro, Zirve, Luca, DİA, …) **yetkili** erişim
bilgisini, bağlantı tipini (API/Web/RDP), son durumu ve bütün otomasyon geçmişini taşır. Notya
(kontrol düzlemi) işleri kuyruğa alır; **özel worker** (VPS) işi çeker, **rızayı** doğrular, kimliği
**bellekte** çözer, müşteri başına **izole geçici oturum** açar, adımları çalıştırır, sonuçları
Notya'ya yazar, kimliği sıfırlar, oturumu kapatır. Müşavir sonuçları **onaylar / düzeltir / reddeder**;
onaylananlar sisteme yazılır (write-back) veya kesinleşir.

---

### 0.1 Mevcut yapı üzerine inşa (yeniden yazım DEĞİL)

Bu iş var olan müşteri dosyasının ÜZERİNE eklenir; ikinci bir sistem kurulmaz:
- **Reuse (değişmedi):** `mali_musteriler` kaydı, müşteri listesi (`/dashboard/mali/musteriler`),
  3 adımlı **onboarding** (`/dashboard/mali/musteri-ekle` → `/api/mali/musteri-intake`,
  esnaf profili + beyan takvimi üretir), `/api/mali/musteriler` CRUD.
- **Eklenen (eksikti):** müşteri başına **Müşteri Dosyası detay sayfası**
  (`/dashboard/mali/musteri/[id]`, 4 sekme; listeden link) + bütün otomasyon katmanı
  (kimlik kasası, muhasebe_sistemi/baglanti_tipi, yetki/KVKK onamı, onay kuyruğu, denetim izi,
  IMuhasebeConnector bağı, worker iş modeli + sonuç yüzeyi). `mali_musteriler` kolon eklenerek
  genişletildi; `musteriler` PUT'una muhasebe_sistemi/baglanti_tipi eklendi. Yeni paralel tablo/sayfa/
  onboarding YOK.

## 1. Sert güvenlik çizgileri (pazarlık dışı — koda gömülü)

1. **Yalnız YETKİLİ erişim otomasyonu.** CAPTCHA / bot-tespiti **AŞILMAZ**. Bir sistem otomasyonu
   aktif engelliyorsa → resmî API'ye düş, yoksa işi `mudahale_gerekli` ("insan destekli gerekli")
   işaretle ve müşaviri uyar. Güvenlik kontrolleri asla atlatılmaz. (`lib/mali/worker/guvenlikSinirlari.ts`)
2. **Rıza kapısı.** Her Müşteri Dosyası'nda açık bir **yetki/KVKK onam kaydı** (`mali_musteri_yetki`)
   bulunur: mükellef, müşaviri bu erişim için yetkilendirdi. Onam yoksa / süresi geçmişse / iptal
   edilmişse otomasyon **çalışmaz** (`yetkiKapisi()` fail-closed).
3. **Kimlikler — zarf şifreleme.** Mevcut tenant-bazlı AES-256-GCM deseni (`encryptSecrets` /
   `lib/vault/crypto.ts`) yeniden kullanılır; yalnızca ciphertext saklanır. Çözme **yalnızca worker
   içinde, bellekte, tek bir işlem için**, sonra **zeroize**. Log/audit/evidence'a **asla** düz
   metin girmez. Müşavir istediği an **rotasyon/silme** yapabilir.

---

## 2. Veri modeli (migration 230 — Türkiye DB; Supabase üzerinden ana oturum uygular)

Hepsi **müşavir/mükellef RLS-izole** (hasta-izolasyon analoğu): her tablo `musavir_id not null`,
her sorgu `.eq('musavir_id', user.id)` ile kapsanır; mükellef satırları ayrıca `musteri_id` +
sahiplik (`musteriSahibiMi`) ile doğrulanır. RLS enabled, policy yok (094/227 deseni) — service-role
sunucu kodu birincil savunmadır.

| Tablo | Amaç | Anahtar alanlar |
|---|---|---|
| `mali_musteriler` (genişletildi) | Müşteri Dosyası temel + bağlantı durumu | `muhasebe_sistemi`, `baglanti_tipi` (api\|web\|rdp), `son_baglanti_durumu`, `son_baglanti_at`, `son_basarili_islem_at` |
| `mali_musteri_kimlik` | Kimlik kasası referansı (ciphertext) | `musteri_id`, `muhasebe_sistemi`, `baglanti_tipi`, `kimlik_enc`, `maske` (jsonb, ipuçları), `aktif` |
| `mali_musteri_yetki` | Yetki/KVKK onam kaydı | `musteri_id`, `onam_metni`, `onam_surumu`, `yetki_veren`, `kapsam` (text[]), `gecerli_baslangic`, `gecerli_bitis`, `aktif`, `iptal_at` |
| `mali_worker_isleri` | Worker iş modeli | `musteri_id`, `tur`, `oncelik`, `durum`, `tetik`, `params` jsonb, `sonuc_ozet` jsonb, `hata`, `deneme`, `idempotency_key` (unique), `claimed_at/by`, `scheduled_at` |
| `mali_onay_kuyrugu` | Onay bekleyenler | `musteri_id`, `is_id`, `tur`, `ozet`, `taslak` jsonb, `durum` (bekliyor\|onaylandi\|duzeltildi\|reddedildi), `onaylayan`, `onay_at` |
| `mali_is_sonuclari` | Agent çıktıları | `musteri_id`, `is_id`, `tur` (cekilen_belge\|fark\|taslak_kayit\|uyari), `baslik`, `veri` jsonb, `durum`, `kaynak_hash` |
| `mali_islem_log` | Denetim izi (append-only) | `musteri_id`, `is_id`, `eylem`, `detay` jsonb (**yalnız id/sayı/hash — gizli yok**), `created_at` |

`durum` iş makinesi: `kuyrukta → calisiyor → (tamamlandi | hata | mudahale_gerekli | iptal)`.

---

## 3. Kimlik kasası

- `lib/mali/musteri-dosyasi/kimlikKasa.ts`: `kimlikSakla(secrets)` → `{ enc, maske }`;
  `kimlikCoz(enc)` yalnız worker tarafında çağrılır. `maske` kullanıcıya "bir anahtar tanımlı"
  gösterir, düz metin tarayıcıya asla gitmez. Zarf = IV‖ciphertext‖tag (mevcut primitive).
- UI: gir / güncelle / sil + **"bağlantıyı kes"** (kimlik satırını `aktif=false`, soft-delete).
- Worker çözümü: `lib/mali/worker/kasaCoz.ts` — çöz → kullan → `zeroize(buf)` (Buffer.fill(0)).

---

## 4. Connector soyutlaması (tek arayüz, iki motor)

`IMuhasebeConnector` (`lib/mali/connectors/muhasebe.ts`): `baglantiTest`, `faturaListesi`,
`fisListesi`, `eBelgeListesi`, `zRaporuCek`, `kasaCek`, `mizanCek`, `muavinCek`, `bankaKarsilastir`,
`taslakYaz`. Hem API hem agent (web/rdp) **aynı arayüze** takılır.

**Çözümleme sırası (müşteri başına):** `API (varsa + yapılandırılmışsa) → web → rdp`
(`connectorCoz()`). Böylece API'si olan mükellefte API, olmayanda web/rdp otomatik seçilir.
#738 `IAccountingConnector`/Orka iskeleti genişletildi (yeni silmedi; `muhasebe.ts` üstüne köprü).

Referans adaptörler (Phase 2'de kanıtlanmış desen):
- **API:** Paraşüt (`lib/mali/connectors/parasut.ts`) — resmî API'ye karşı dürüst `baglanti_bekliyor`.
- **Web:** `lib/mali/worker/recete/web/bizimHesap.ts` headless-web reçetesi (referans).
- **RDP:** `lib/mali/worker/recete/rdp/logo.ts` masaüstü-RDP reçetesi (referans).

---

## 5. Worker iş akışı (Phase 2 — Vercel'de DEĞİL, özel VPS'te)

```
Kontrol düzlemi (Vercel/Notya)        Özel Worker (İstanbul VPS)
  işi kuyruğa al  ───────────────►  işi çek (claim, idempotency_key)
  (manual/scheduled/periodic)         rızayı doğrula (yetkiKapisi) ─ yoksa → mudahale_gerekli
                                      kimliği bellekte çöz (kasaCoz)
                                      müşteri-başına izole geçici oturum aç
                                      reçete adımlarını çalıştır (web: Playwright / rdp: oturum / api)
                                      sonuçları Notya'ya yaz (mali_is_sonuclari + onay kuyruğu)
  ◄─────────────── sonuç/çıktı        kimliği zeroize, oturumu kapat
  müşavir onayla/düzelt/reddet         hata/belirsizlik → dur, mudahale_gerekli, uyar
  onaylı → write-back / kesinleşir
```

**Dayanıklılık (kırılmayı en aza indir — Kaan'ın önceliği):**
- **Vendor başına sürümlü reçete** modülleri: bir UI değişikliği yalnız o vendor'un reçetesini
  etkiler (`lib/mali/worker/recete/registry.ts`, her reçetenin `surum` + `adimlar`).
- **Çift element çözümleme:** kararlı DOM/ARIA/metin çapaları + **görsel/OCR geri düşüş**
  (mevcut OCR katmanı yeniden kullanılır) + self-heal (`lib/mali/worker/elementCozumleme.ts`).
- **Canary sağlık kontrolleri** vendor başına: UI kayması müşteri işleri patlamadan önce tespit +
  alarm (`lib/mali/worker/canary.ts`).
- **İdempotent + devam edilebilir** işler (iş makinesi + `idempotency_key`); **hata ekran görüntüsü**;
  **temkinli insan-hızı** zamanlama (kararlılık için, kaçınma için değil); katı rate-limit / timeout /
  auto-kill (`guvenlikSinirlari.ts`).

**Kanallar:** headless web = Playwright; masaüstü sistemler (Logo/Mikro/ETA/Netsis/Zirve) için arka
plan izole RDP oturumu; müşteride API varsa API (tercih edilir).

**İş tipleri (öncelik sırası):** fatura/fiş/e-belge listesi çekme → Z/kasa raporu → banka ekstresi
vs sistem kayıtları karşılaştırma → eksik/hatalı kayıt tespiti → taslak yevmiye/belge → temel
raporlar (mizan/muavin). (`lib/mali/worker/isTipleri.ts` — öncelik haritası.)

---

## 6. Onay + denetim

Agent çıktısı doğrudan sisteme yazılmaz: önce `mali_is_sonuclari` + `mali_onay_kuyrugu`'na taslak
olarak düşer. Müşavir **onayla/düzelt/reddet**. Onaylanan taslak kayıt write-back / kesinleşir.
Tam denetim (`mali_islem_log`): kim / ne zaman / hangi mükellef / hangi işlem — **yalnız
id/sayı/hash, gizli asla**. `denetimKaydi()` secret-sızıntısına karşı testli.

---

## 7. İzolasyon modeli (hasta-izolasyon'un birebir analoğu)

- Tenant = `musavir_id` (= Supabase auth `user.id`). Mükellef = `musteri_id`.
- Her rota service-role ile bağlanır; **uygulama kodu birincil izolasyon**: her sorgu
  `.eq('musavir_id', user.id)`; mükellef-türevi her id önce `musteriSahibiMi()` ile doğrulanır
  (yabancı id = 404). Alt satırlar (kimlik, yetki, iş, onay, sonuç, log) `musteri_id` + `musavir_id`
  birlikte filtrelenir. Model (LLM) çıktısındaki id de girdi sayılır — güvenilmez.
- Yeni rotalar `lib/security/hastaIzolasyonEnvanteri.ts`'e ve test paketine eklendi.

---

## 8. Performans / Vercel-safe

- Kontrol düzleminin hiçbir parçasında native binary yok (Playwright/RDP yalnız worker tarafı,
  app bundle'ına girmez — `lib/mali/worker/*` sunucu-only, route'lar worker'ı yalnız kuyruk üzerinden
  tetikler). Pure domain mantığı ağır bağımlılık taşımaz.
- Yeni dış çağrı yok (Phase 1); Phase 2 worker çağrılarının hepsinde explicit timeout + fallback.
- Performans bütçesi: yeni sayfa kendi route'u (`/dashboard/mali/musteri/[id]`), hasta-dosyası
  tavanlarıyla aynı disiplinde; ağır sekmeler tembel yüklenebilir.

---

## 9. Fazlama

- **Phase 1 (tam):** veri modeli + migration, Müşteri Dosyası sayfası (4 sekme), kimlik kasası UI,
  onay kuyruğu + denetim, sonuç modeli, `IMuhasebeConnector` + çözümleme sırası, Derya özeti. Hepsi
  Vercel-safe, testli, izolasyon-denetimli.
- **Phase 2 (çerçeve + referans adaptörler şimdi; tam rollout + canlı test VPS worker'da):** worker
  iş modeli + iş makinesi, sürümlü reçete kayıt defteri + reçete motoru, çift element çözümleme,
  canary, in-worker kasa çözme, sonuç eşleme — **pure parçalar testli**. Üç referans adaptör
  (Paraşüt API, bir web, bir RDP). **Canlı vendor testi VPS worker ayağa kalkınca** — burada sahte
  canlı çalıştırma YOK.

---

## 10. Açık / ertelenen (docs/OPEN-COMMITMENTS.md)

- Tam vendor reçete rollout (kalan ~12 muhasebe sistemi) — VPS worker aşaması.
- Canlı worker deploy (İstanbul VPS) + vendor başına canlı test.
- Kalan vendorlar için resmî API katmanı (API'si olanlar).
- Playwright/RDP runtime (worker imajı) — app bundle'ına asla girmez.
