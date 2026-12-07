# Estetik & Plastik Cerrahi — Özel Branş Audit (gap matrix)

**Branş:** Özel Branş `estetik-cerrahi` (etiket: "Estetik Cerrahi Merkezi"), `lib/specialties/klinikDikey.ts`
(`KLINIK_HEKIM_SLUGS`). Ürün adı için "estetik & plastik cerrahi" → slug `estetik-cerrahi`.
TUS tıbbi branşı `plastik-cerrahi` (Yaram, registry CHAPTERS) AYRIDIR ve bu audit onun değildir
(`lib/specialties/klinikDikey.ts`: "plastik-cerrahi ≠ estetik-cerrahi").

**Gold reference:** pediatri (`specialties/pediatri/*`, registry CHAPTERS, Doktor Araçları, intake,
aşı onam, Ayşe İlk 10, portal, raporlar).

**Snapshot:** 2026-12-06. Columns show **Önce** (this sprint / PR #740 öncesi) → **Sonra** (PR #740 sonrası).
Demo: 2026-12-07 10:00 ET. Depth pills: **Strong** (klinik-hazır) · **Partial** (gerçek ürün, wow katmanı
eksik) · **Thin** (iskele / adapter) · **Missing** (yok).

> Doğrulama (önce-doğrula): her satır repodaki gerçek dosyaya dayanır; iddialar dosya yoluyla kanıtlanmıştır.

---

## Executive verdict

Estetik-cerrahi, PR #740 öncesinde **form-tabanlı** bir Özel Branştı: onam/soğuma, ameliyat sonrası
takvim, iki nüsha rıza, emboli bandı, kohort (`specialties/estetik-cerrahi/engines/cerrahi.ts`,
`ozelAracCalistir.ts`) — gerçek ama "normal". Görsel-ağır bir estetik cerrahın **asıl işi** —
ameliyat öncesi fotoğraf üzerine **çizerek planlama** ve **standart önce/sonra** karşılaştırma —
**yoktu**: `specialties/estetik-cerrahi/ui/Tuval.tsx` bir karttı (çizim tuvali değil), fotoğraf
alt-yapısı (`lib/doktor/fotoArsiv/*`, `lib/doktor/muayeneEk/foto/*`, `app/api/ozel-brans/foto`)
yalnız **sac-ekimi / dermatoloji**ye kapalıydı.

PR #740 bu iki headline yeteneği branşa özel, sızıntısız getirir ve onam'ı işleme özelleştirir.
Demo happy-path artık **Strong**. Derinlik (tam chapter paritesi, intake seti, Ayşe korpusu, portal
chapter'ı) hâlâ pediatri'nin gerisinde ve post-demo kuyruğundadır (OPEN-COMMITMENTS: ESTETIK-CERRAHI-DERINLIK).

---

## Gap matrix

### A. Görsel iş akışı (bu branşın kalbi — demo centerpiece)

| Yetenek | Önce | Sonra (PR #740) | Kanıt / not |
|---|---|---|---|
| Ameliyat öncesi fotoğraf üzerine **çizim/planlama** (kesi, bölge, serbest, ok, ölçüm, metin) | **Missing** | **Strong** | `ui/CerrahiPlanlamaTuvali.tsx` + `engines/planlama.ts` (0–1 göreli koordinat, mm kalibrasyon, geri-al, PNG dışa aktarım, katmanDogrula tanı/doz sızma kilidi) |
| Çizimden **ameliyat planı notu** üretme ve plana/nota ekleme | **Missing** | **Strong** | `engines/onam.ts` `planlamaNotu`; tuvalde "Plan notuna ekle"; onam stüdyosu çizim özetini okur |
| **Önce/sonra** fotoğraf kütüphanesi (açı etiketli: ön/yan/oblik…) | **Missing** (sac/derm'e kapalı) | **Strong** | `ui/OnceSonraGaleri.tsx` + `engines/galeri.ts` (`ciftleriEsle`, `ACILAR`) |
| Önce/sonra **karşılaştırma** (yan yana + sürgülü) | **Missing** | **Strong** | `OnceSonraGaleri` `YanYana` / `Surgulu` |
| Fotoğraf **KVKK rıza kapısı** + performans bütçesi (≤6 MB, lazy) | **Missing** | **Strong** (UI) | `engines/galeri.ts` `kvkkGecerli`, `FOTO_BOYUT_TAVANI_BYTE`, `lazyGerekli`; `loading="lazy"` |
| Fotoğraf/çizim **sunucu kalıcılığı** (gerçek hasta) | **Missing** | **Thin** | Migration `226_estetik_cerrahi_foto_cizim.sql` yazıldı, **uygulanmadı**; demo localStorage + örnek ile çalışır (OPEN-COMMITMENTS: ESTETIK-CERRAHI-FOTO-KALICILIK) |

### B. Araçlar (Doktor Araçları muadili — branş-gated)

| Yetenek | Önce | Sonra | Kanıt / not |
|---|---|---|---|
| Elektif onam / soğuma · ameliyat sonrası takvim · iki nüsha rıza · emboli · kohort | **Strong** | **Strong** | `ozelAracCalistir.ts` (cerrahi-onam/takvim/riza/emboli/kohort) |
| Cerrahi güvenlik & risk (WHO/Caprini/ASA) | **Strong** (paylaşılan) | **Strong** | `/ozel-branslar/cerrahi-guvenlik` (sac+estetik) |
| Cerrahi planlama · Önce/Sonra · Estetik onam kartları | **Missing** | **Strong** | `lib/klinik/klinikAraclari.ts` (3 yeni tile, `dallar: ['estetik-cerrahi']`) |
| Araç sızma kapısı (pediatri/kardiyoloji/diğer Özel Branş görmez) | n/a | **Strong** | `tests/brans-tiles.test.ts` (A→B, B→A) |

### C. Onam / consent (işleme özel, TPRECD)

| Yetenek | Önce | Sonra | Kanıt / not |
|---|---|---|---|
| Genel onam checklist | **Partial** | **Partial→Strong** | eski: `cerrahi-onam` (soğuma). yeni: 10 işleme özel (`engines/onam.ts` `ONAM_ISLEMLERI`) |
| İşleme özel risk/beklenti maddeleri (rino, meme, lipo, abdomino, blefaro, yüz germe, oto, jineko) | **Missing** | **Strong** | `engines/onam.ts` `ISLEME_OZEL` + `ORTAK_MADDELER` (iki nüsha, foto-KVKK, soğuma) |
| Fotoğraf KVKK onamı maddesi | **Partial** | **Strong** | onam ortak maddeler + galeri rıza kapısı |

### D. Ayşe klinik derinliği + kaynaklar

| Yetenek | Önce | Sonra | Kanıt / not |
|---|---|---|---|
| Branş prompt kilidi (sistem/ses/soap) | **Partial** | **Partial** | `specialties/estetik-cerrahi/prompts/*` |
| TR kaynak yığını (5 slot) | **Strong** | **Strong** | `lib/klinik/klinikTurkishRefs.ts` `estetik-cerrahi` |
| Kaynak sırası modülü (SB→TPRECD/EPCD→ASPS/ISAPS/WHO, en güncel baskı) | **Missing** | **Strong** | `engines/kaynaklar.ts` |
| protokolKutuphanesi resmî kayıt (doğrulanmış baskı yılı) | **Missing** | **Thin** | OPEN-COMMITMENTS: ESTETIK-CERRAHI-PROTOKOL (Dr. Gökhan doğrular) |
| Ayşe "İlk 10 / 100 soru" audit korpusu | **Thin** | **Thin** | pediatri `aramaAltinSorular.ts` muadili yok — derinlik kuyruğu |

### E. Intake · muayene · portal · raporlar · chapter

| Yetenek | Önce | Sonra | Kanıt / not |
|---|---|---|---|
| Intake acil soruları | **Partial** | **Partial** | `engines/cerrahi.ts` `INTAKE_ACIL` |
| Branş-özel intake form seti (pediatri `lib/intake/*` muadili) | **Thin** | **Thin** | derinlik kuyruğu |
| Muayene / reçete / randevu / faturalama (paylaşılan omurga) | **Partial** | **Partial** | Klinik paylaşılan omurga; branş forku yok (one-product) |
| Hasta portalı (Sağlığım) — "Ameliyatım" | **Partial** | **Partial** | `ESTETIK_CERRAHI_PROFILE.portal` (`estetik-ameliyatim`, bolt-on) |
| Chapter kaydı (registry CHAPTERS) | **Thin** | **Thin** | Özel Branş yolu klinikDikey/OZEL_ARACLAR üzerinden (registry CHAPTERS'ta değil — tasarım) |
| Raporlar (branş-özel) | **Thin** | **Thin** | paylaşılan rapor omurgası; branş raporu derinlik kuyruğu |

---

## Build order (öncelik)

1. **DEMO (yapıldı, PR #740):** çizim tuvali → önce/sonra galeri → işleme özel onam → örnek "ÖRNEK" vaka → branş-gated tile'lar. Client-side, migration gerektirmez.
2. **Demo sonrası P0:** Migration 226'yı uygula (Supabase MCP, prod + au/uz) + doğrula; `/api/ozel-brans/foto`'ya estetik-cerrahi kolu + `/api/ozel-brans/cizim` rotası (tam `hasta-izolasyon` envanteri + testi); UI'ları localStorage yerine sunucuya bağla.
3. **P1:** protokolKutuphanesi resmî kayıt (doğrulanmış baskı); Ayşe İlk 10 korpusu; branş intake form seti.
4. **P2:** portal "Ameliyatım" chapter'ını bolt-on'dan gerçek chapter'a; branş-özel rapor; paylaşılabilir audit HTML (specialty-audit-report skill formatı).
5. **Ülke:** regulatory-recognition kapısı + au/uz taşıma (ULKE-TASIMA-KUYRUGU: ESTETIK-CERRAHI-EXCEPTIONAL).

## Sources (code paths)
`lib/specialties/klinikDikey.ts` · `specialties/estetik-cerrahi/{engines,ui,tests,prompts,demo}` ·
`lib/klinik/{ozelAracCalistir,klinikAraclari,klinikTurkishRefs}.ts` · `app/ozel-branslar/*` ·
`components/klinik/KlinikAracKabugu.tsx` · `lib/db/migrations/226_estetik_cerrahi_foto_cizim.sql` ·
gold: `specialties/pediatri/*`, `lib/asi/onam/*`, `lib/doktor/aramaAltinSorular.ts`.
Hiçbir PHI / gerçek hasta yoktur; tüm demo görselleri sentetik "ÖRNEK" silüettir.

---

## Ek: Plastik, Rekonstrüktif ve Estetik Cerrahi (TUS branşı — `plastik-cerrahi`)

2026-12-06 tarihli ek (PR #741, branch `feat/cerrahi-derinlik`). Kaan: doktor demoda `plastik-cerrahi`'yi de görmek isteyebilir. Görsel iş akışı araçları (çizim tuvali, önce/sonra galeri, işleme özel onam/plan) iki cerrahi branşın ORTAK yeteneği olarak bir kez yazıldı ve her birine ayrı kapıyla verildi — başka branşa sızmaz.

| Yetenek | Önce | Sonra (PR #741) | Kanıt / not |
|---|---|---|---|
| Foto zaman çizgisi (tarih/etiket) | **Partial** | **Partial** | mevcut `/doktor-tools/plastik-foto` (yalnız tarih+etiket; görsel/çizim yok) |
| Yara/greft izlem · onam checklist · kohort | **Strong** | **Strong** | `specialties/plastik-cerrahi/*`, `/doktor-tools/plastik-{yara,onam,kohort}` |
| **Ameliyat öncesi fotoğraf üzerine çizim** | **Missing** | **Strong** | yeni `/doktor-tools/plastik-planlama` → `CerrahiPlanlamaTuvali` (plastik örnek set) |
| **Önce/sonra galeri + karşılaştırma** | **Missing** | **Strong** | yeni `/doktor-tools/plastik-once-sonra` → `OnceSonraGaleri` |
| **İşleme özel onam + ameliyat planı + postop takvimi** | **Partial** | **Strong** | yeni `/doktor-tools/plastik-onam-plan` → `EstetikOnamStudyo` + `engines/postop.ts` |
| Fotoğraf/çizim sunucu kalıcılığı | **Missing** | **Thin** | migration 226 iki branşa da uygun; uygulanmadı (demo localStorage) |
| Chapter/Yaram klinik derinliği · Ayşe İlk 10 korpusu · intake seti · portal "Ameliyatım" · protokolKutuphanesi resmî kayıt | **Thin/Partial** | **Thin/Partial** | derinlik kuyruğu — OPEN-COMMITMENTS: CERRAHI-DERINLIK |

Sınıflandırma: **iki cerrahi branşa özel** (estetik-cerrahi + plastik-cerrahi), 40 branşa core DEĞİL. Paylaşılan bileşen/motorlar fiziksel olarak `specialties/estetik-cerrahi/` altında ama iki branşa da kapılı; ileride tarafsız bir `cerrahi/` modülüne taşınabilir (OPEN-COMMITMENTS). Görsel araçlar cerrahi-dışı hiçbir branşta render edilmez (gated).
