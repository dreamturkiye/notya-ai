/**
 * Doktor Araçları catalog — commercial product surface for every paying doctor.
 *
 * Rules (.cursor/skills/specialty-doktor-araclari/SKILL.md):
 * - Shared spine tools → every branş.
 * - Chapter clinical tools → that doctor's specialty only (no cross-leak).
 * - Never put internal sprint audits, gap HTML, or named beta-doctor copy in this grid.
 *   Notya is a commercial app — not one clinic's private toolbox.
 */
import { portalBransAnahtari } from '@/lib/portal/moduller'
import { KADIN_HASTALIKLARI_DOGUM_KISA_ETIKETI } from '@/lib/doktor/specialties'
import { bransEtiketi } from '@/lib/doktor/bransAdlari'
import type { SpecialtyKey } from '@/lib/asistan/turkishSpecialtyRefs'
import { DOZ_TUS_BRANSLARI } from '@/lib/doktor/dozHesap'
import { muttefikMeslekMi, muttefikAracGizliMi, klinikSlugCoz } from '@/lib/specialties/klinikDikey'
import { klinikAraclariListesi } from '@/lib/klinik/klinikAraclari'

export type DoktorArac = {
  circleColor: string
  icon: string
  title: string
  desc: string
  route: string
  /** null = universal spine tool; otherwise only those SpecialtyKey values see the tile. */
  branslar: SpecialtyKey[] | null
}

/** Universal tools — every specialty. Doctor-facing copy only. */
export const ORTAK_DOKTOR_ARACLARI: readonly DoktorArac[] = [
  { circleColor: '#0F9B8E', icon: 'Rx', title: 'e-Reçete Asistanı', desc: 'Elektronik reçete oluştur ve SGK entegrasyonunu tamamla', route: '/doktor-tools/erecete', branslar: null },
  { circleColor: '#8B5CF6', icon: 'EP', title: 'Epikriz Üretici', desc: 'Hasta özetlerini otomatik oluştur ve profesyonel epikriz raporları hazırla', route: '/doktor-tools/epikriz', branslar: null },
  { circleColor: '#F59E0B', icon: 'IK', title: 'ICD-10 Kodlayıcı', desc: 'Türkçe tanı girişiyle anlık ICD-10 kodlama', route: '/doktor-tools/icd10', branslar: null },
  { circleColor: '#EF4444', icon: 'II', title: 'İlaç Etkileşimi', desc: 'Reçetedeki ilaç etkileşimlerini kontrol et ve uyarıları görüntüle', route: '/doktor-tools/ilac-interaksiyon', branslar: null },
  { circleColor: '#166534', icon: 'HR', title: 'Hasta Raporları', desc: 'SGK e-İstirahat / e-Rapor ve muayenehane belgesi oluştur', route: '/doktor-tools/sgk-rapor', branslar: null },
  { circleColor: '#EA580C', icon: 'TX', title: 'Tetkik İstek', desc: 'Lab ve görüntüleme istek formu oluştur', route: '/doktor-tools/tetkik', branslar: null },
  { circleColor: '#0284C7', icon: 'HP', title: 'Hasta Portalı', desc: 'Hastalara güvenli portal erişimi ver', route: '/doktor-tools/hasta-portali', branslar: null },
  { circleColor: '#DC2626', icon: 'SG', title: 'SGK Medula', desc: 'E-reçete ve provizyon sorgulama entegrasyonu', route: '/doktor-tools/sgk-medula', branslar: null },
  { circleColor: '#0F9B8E', icon: 'EN', title: 'e-Nabız', desc: 'e-Nabız’a siz girersiniz; Notya alanları kopyalamaya hazırlar', route: '/doktor-tools/enabiz', branslar: null },
  // ARACLAR-CILA-01 Faz 4 — her branşta her vizitin kapanış ritüeli ve hekime özel hızlı şablonlar.
  { circleColor: '#0D9488', icon: 'MS', title: 'Muayene sonu paketi', desc: 'Vizitin kapanışı tek akışta: reçete · rapor · kontrol randevusu · portal özeti · SGK provizyon — her adım isteğe bağlı', route: '/doktor-tools/muayene-sonu', branslar: null },
  { circleColor: '#F59E0B', icon: 'SK', title: 'Sık kullandıklarım', desc: 'Kendi vizit şablonlarınız: alışılmış tanı · reçete taslağı · kontrol aralığı — tek dokunuşla ön doldurulur, tamamen düzenlenebilir', route: '/doktor-tools/sablonlarim', branslar: null },
  // KONSULTASYONLAR-01 — defter · istem · bekleyen (alt sekme) · konsültan portalı; kohort paneli olsun olmasın her branşta aynı.
  { circleColor: '#0891B2', icon: 'KS', title: 'Konsültasyonlar', desc: 'Güvendiğiniz konsültan defteri · muayeneden istem · yanıt bekleyenler · konsültan e-posta linkiyle rapor bırakır', route: '/doktor-tools/konsultasyonlar', branslar: null },
  // NOTYA-HASTA-ILETISIMI-01 (2026-10-16) — UNIVERSAL: audience filter → template/compose → preview
  // → send, SMS + e-posta, doktor/asistan/sekreter aynı erişimle. Base, every branş — classified
  // per .cursor/skills/specialty-doktor-araclari/SKILL.md (this is not a chapter/clinical tool).
  { circleColor: '#2563EB', icon: 'HI', title: 'Hasta İletişimi', desc: 'Birden çok hastaya SMS ve/veya e-posta ile toplu bilgilendirme — şablon seç, önizle, onayla, gönder', route: '/doktor-tools/hasta-iletisimi', branslar: null },
  // GERI-CAGIRMA-01 (2026-11-12) — BASE, every branş (classified per .cursor/skills/specialty-doktor-araclari/SKILL.md):
  // the list, the one-tap send, attribution and the counter are the same tool for all 40 branches. Only the recall
  // REASONS differ, and those are gated to the doctor's own branş on the server (lib/geriCagirma/nedenler.ts).
  { circleColor: '#2F4334', icon: 'GÇ', title: 'Geri çağırma', desc: 'Kontrol ya da takip zamanı gelen hastalar tek listede — tek dokunuşla genel bir hatırlatma, sonrasında alınan randevular sayılır', route: '/doktor-tools/geri-cagirma', branslar: null },
]

/**
 * Chapter clinical tools only (kohort, specialty calculators, …).
 * Internal audit HTML / pre-sprint / post-sprint / wow-gap pages do NOT belong here —
 * keep those in docs/ or repo paths, never on /doktor-tools.
 */
export const BRANS_DOKTOR_ARACLARI: readonly DoktorArac[] = [
  // KD-OPERATOR-01 (Kaan, 2026-11-05) — CORE FOR EVERY SURGICAL BRANCH (not base: non-surgical branches never see it).
  // Visibility = the operation-note shell's own surgical list (lib/doktor/ameliyatNotu.ts AMELIYAT_NOTU_BRANSLARI): the 11
  // surgical medical branches here; the two surgical Özel Branşlar (saç ekimi, estetik cerrahi) through KLINIK_ARACLARI.
  // NOT kardiyoloji, NOT dahiliye, NOT pediatri, NOT anestezi (which keeps its own ASA tile).
  { circleColor: '#B91C1C', icon: 'CG', title: 'Cerrahi güvenlik & risk', desc: 'WHO Cerrahi Güvenlik Kontrol Listesi · Caprini VTE skoru ve profilaksi planı · ASA sınıfı — ajan ve doz hekimde', route: '/doktor-tools/cerrahi-guvenlik', branslar: ['genel-cerrahi', 'kadin-hastaliklari-dogum', 'ortopedi', 'uroloji', 'kulak-burun-bogaz', 'goz-hastaliklari', 'beyin-cerrahisi', 'kalp-damar-cerrahisi', 'gogus-cerrahisi', 'plastik-cerrahi', 'cocuk-cerrahisi'] },
  { circleColor: '#A16207', icon: 'HB', title: 'Hedef Boy', desc: 'Anne-baba boyuna göre çocuğun tahmini erişkin boyu — açıp aileyle kullanın', route: '/doktor-tools/hedef-boy', branslar: ['pediatri'] },
  // Pediatri — specialty-only (not kardiyoloji / dahiliye / göz / KD / dermatoloji / …). Chapter engines: specialties/pediatri/engines.
  { circleColor: '#0D9488', icon: 'BP', title: 'Büyüme & Persentil', desc: 'Neyzi / WHO persentil ve z-skor, eğri, persentil kayması ve büyüme hızı (cm/yıl)', route: '/doktor-tools/pedi-buyume', branslar: ['pediatri'] },
  { circleColor: '#F97316', icon: 'DH', title: 'Doz Hesaplayıcı (mg/kg)', desc: 'Girdiğiniz mg/kg ve konsantrasyonla doz başına mg ve mL — günlük toplam ve tavan uyarısı', route: '/doktor-tools/pedi-doz', branslar: ['pediatri'] },
  // TR-PARITE-01 (2026-11-09) — reçete yazan 29 tıp branşının doz hesaplayıcısı (kg · m² · sabit; hekim her sayıyı girer,
  // araç ilaç ve doz bilmez). Pediatri GÖRMEZ: kendi motoru (pedi-doz) olduğu gibi kalır. Özel Branş hekim dalları
  // KLINIK_ARACLARI'ndan aynı ekranı açar; müttefik meslekler reçete yazamaz → görmez.
  { circleColor: '#F97316', icon: 'DZ', title: 'Doz Hesaplayıcı', desc: 'Kilo, vücut yüzey alanı veya sabit doz — miktarı, konsantrasyonu ve tavanı siz girersiniz; doz başına mg/mL ve günlük toplam', route: '/doktor-tools/doz-hesap', branslar: [...DOZ_TUS_BRANSLARI] },
  { circleColor: '#22C55E', icon: 'AT', title: 'Aşı Takvimi & Telafi', desc: 'SB ulusal takvimi: yapıldı · zamanı geldi · gecikti, bugün yapılabilecekler ve seriyi baştan başlatmayan telafi planı · özel aşılar ayrı', route: '/doktor-tools/pedi-asi', branslar: ['pediatri'] },
  { circleColor: '#6366F1', icon: 'GT', title: 'Gelişim & Tarama Paneli', desc: 'Bu vizitte hangi tarama: işitme, görme, GİDR, M-CHAT-R/F, D vitamini ve demir — işaretle, muayene formuna ekle', route: '/doktor-tools/pedi-gelisim', branslar: ['pediatri'] },
  // PEDI-MCHAT-EXCEPTIONAL-01 — M-CHAT-R/F ayrı stüdyo (Gelişim panelinde de gömülü kalır; burada tek dokunuş).
  { circleColor: '#7C3AED', icon: 'MC', title: 'M-CHAT-R/F', desc: 'Otizm tarama (16–30 ay): 20 soru · risk bandı · kaydet · muayene formuna ekle — tanı değil, karar desteği', route: '/doktor-tools/pedi-mchat', branslar: ['pediatri'] },
  { circleColor: '#0891B2', icon: 'PK', title: 'Pediatri Kohort Paneli', desc: 'Aşısı geciken · izlemi kaçan · persentil kayması · D vit / demir · tarama gecikmesi · tek dokunuşla veli hatırlatması', route: '/doktor-tools/pedi-kohort', branslar: ['pediatri'] },
  // PREMATURE-MODUL (Kaan, 2026-11-13) — Pediatri-only prematurity tools (BRANS, never ORTAK). Engines: lib/clinical/prematur (country-neutral,
  // injected protocol table) + specialties/pediatri/engines/prematurKohort.ts. Decision support: nothing is ordered automatically, no doses.
  { circleColor: '#0F766E', icon: 'PT', title: 'Prematüre takip planı', desc: 'Gestasyon ve doğum ağırlığından ROP, kraniyal USG, işitme, demir ve RSV takip kalemleri — kaynaklı, hekim onaylı kontrol listesi', route: '/doktor-tools/pedi-prematur-takip', branslar: ['pediatri'] },
  { circleColor: '#0E7490', icon: 'DY', title: 'Düzeltilmiş yaş ve büyüme', desc: 'Kronolojik, düzeltilmiş ve postmenstrüel yaş — persentil her ikisiyle yan yana; term bebek etkilenmez', route: '/doktor-tools/pedi-duzeltilmis-yas', branslar: ['pediatri'] },
  { circleColor: '#0891B2', icon: 'PH', title: 'Prematüre kohort paneli', desc: 'Prematüre / ≤ 1500 g bebekleriniz — geciken ve yaklaşan takip kalemleri, tek bakışta', route: '/doktor-tools/pedi-prematur-kohort', branslar: ['pediatri'] },
  // Dahiliye (İç Hastalıkları) — specialty-only (not pediatri / kardiyoloji / göz / KD / dermatoloji). Chapter engines: specialties/dahiliye/engines.
  { circleColor: '#0891B2', icon: 'KH', title: 'Dahiliye Kohort Paneli', desc: 'HbA1c >9 · KB/LDL hedef dışı · eGFR <45 · gecikmiş görevler · tek dokunuşla hatırlatma', route: '/doktor-tools/dahiliye-kohort', branslar: ['dahiliye'] },
  { circleColor: '#0D9488', icon: 'S2', title: 'SCORE2 / KVR', desc: 'ESC SCORE2 · Diabetes · OP · kova taslak — hekim kilidi olmadan kesinleşmez', route: '/doktor-tools/dahiliye-score2', branslar: ['dahiliye'] },
  { circleColor: '#2563EB', icon: 'CK', title: 'KDIGO CKD evreleme', desc: 'eGFR × UACR ısı haritası · kronisite · nefro sevk paketi', route: '/doktor-tools/dahiliye-ckd', branslar: ['dahiliye'] },
  { circleColor: '#16A34A', icon: 'SR', title: 'SGK ilaç raporu', desc: 'HT · DM · statin · DOAK · Vit D/B12 taslak · SUT kontrol listesi', route: '/doktor-tools/dahiliye-sgk', branslar: ['dahiliye'] },
  { circleColor: '#9333EA', icon: 'PF', title: 'Polifarmasi STOPP/START', desc: '≥65 yaş tarama · engelleyici öneriler · öneriye uymama gerekçesi', route: '/doktor-tools/dahiliye-polifarmasi', branslar: ['dahiliye'] },
  { circleColor: '#DC2626', icon: 'AK', title: 'CHA₂DS₂-VASc / HAS-BLED', desc: 'AF risk bileşenleri · HAS-BLED kontrol listesi (skor iddiası yok) · DOAK uygunluk', route: '/doktor-tools/dahiliye-antikoag', branslar: ['dahiliye'] },
  // Göz Hastalıkları — specialty-only (not dahiliye / pediatri / kardiyoloji / KD / dermatoloji). Chapter engines only.
  { circleColor: '#0D9488', icon: 'VA', title: 'VA / logMAR', desc: 'Ondalık · Snellen · PS/EH/IH → logMAR ve iki vizit arası ETDRS harf farkı, OD/OS', route: '/doktor-tools/goz-va', branslar: ['goz-hastaliklari'] },
  { circleColor: '#2563EB', icon: 'SV', title: 'SUT anti-VEGF kapı', desc: 'Ajan · göz · basamak · MI/SVO + enjeksiyon geçmişi → SUT 4.2.33 engel ve uyarıları', route: '/doktor-tools/goz-sut-vegf', branslar: ['goz-hastaliklari'] },
  { circleColor: '#16A34A', icon: 'SR', title: 'SGK rapor taslağı', desc: 'Anti-VEGF başlangıç / idame / implant ve GİL bilgi notu — zorunlu maddeler ve eksikler', route: '/doktor-tools/goz-sgk-rapor', branslar: ['goz-hastaliklari'] },
  { circleColor: '#9333EA', icon: 'GL', title: 'GİL EK-3/G kodları', desc: 'Göz içi lens kodlarını ara ve kopyala — bedel gösterilmez', route: '/doktor-tools/goz-gil-kod', branslar: ['goz-hastaliklari'] },
  { circleColor: '#0891B2', icon: 'GK', title: 'Göz kohort paneli', desc: 'Geciken GA/OCT · planlı IVT · DR tarama · kontrol zamanı · tek dokunuşla hatırlatma', route: '/doktor-tools/goz-kohort', branslar: ['goz-hastaliklari'] },
  // Dermatoloji — specialty-only (not pediatri / dahiliye / kardiyoloji / göz / KD). Chapter engines only.
  { circleColor: '#DB2777', icon: 'PE', title: 'PASI / EASI hesap', desc: 'Bölge skoru · toplam ve şiddet bandı · SCORAD alanları', route: '/doktor-tools/derm-pasi', branslar: ['dermatoloji'] },
  { circleColor: '#BE185D', icon: 'GÖ', title: 'GÖP izotretinoin kapı', desc: 'β-hCG · kontrasepsiyon · siklus günü · reçete süresi', route: '/doktor-tools/derm-gop', branslar: ['dermatoloji'] },
  { circleColor: '#7C3AED', icon: 'FT', title: 'Fototerapi defteri', desc: 'Cihaz · J/cm² · kümülatif doz · MED · yanık bayrağı', route: '/doktor-tools/derm-fototerapi', branslar: ['dermatoloji'] },
  { circleColor: '#C026D3', icon: 'YT', title: 'Yama D2 / D4', desc: 'Uygulama → okuma takvimi · Avrupa baz serisi antijenleri', route: '/doktor-tools/derm-yama', branslar: ['dermatoloji'] },
  { circleColor: '#0891B2', icon: 'DK', title: 'Derm kohort paneli', desc: 'TBSE · yama okuma · fototerapi arası · β-hCG · lab · lezyon görevi', route: '/doktor-tools/derm-kohort', branslar: ['dermatoloji'] },
  { circleColor: '#16A34A', icon: 'SR', title: 'Biyolojik SUT taslağı', desc: 'PASI / DLQI · tarama · önceki basamak · kopyalanabilir taslak — doz ve T.C. yazılmaz', route: '/doktor-tools/derm-biyolojik-sut', branslar: ['dermatoloji'] },
  // Kadın Hastalıkları ve Doğum — specialty-only (not pediatri / dahiliye / kardiyoloji / göz / dermatoloji). Chapter engines only.
  // Canonical key: portalBransAnahtari('kadin-dogum' | 'Kadın Hastalıkları ve Doğum') → 'kadin-hastaliklari-dogum'.
  { circleColor: '#DB2777', icon: 'GT', title: 'Gebelik takvimi', desc: 'SAT · USG · CRL → gebelik haftası, DÖBYR izlemleri ve tarama pencereleri: açık · kapanmak üzere · kaçırıldı', route: '/doktor-tools/kd-gebelik-takvim', branslar: ['kadin-hastaliklari-dogum'] },
  { circleColor: '#7C3AED', icon: 'AR', title: 'Doğum & analık raporu', desc: 'TDT → SGK analık istirahati tarihleri, erken / geç doğumda yeniden hesap ve istirahat raporu taslağı', route: '/doktor-tools/kd-dogum-rapor', branslar: ['kadin-hastaliklari-dogum'] },
  { circleColor: '#059669', icon: 'MC', title: 'Kontrasepsiyon MEC', desc: 'Hasta faktörleri → yöntem başına WHO MEC 1–4 ve gerekçe · acil kontrasepsiyon · doğum sonrası başlama', route: '/doktor-tools/kd-mec', branslar: ['kadin-hastaliklari-dogum'] },
  { circleColor: '#E11D48', icon: 'OR', title: 'Obstetrik risk & sezaryen notu', desc: 'Preeklampsi → aspirin penceresi · GDM riski · SSVD alanları · hekim kilitli sezaryen endikasyon notu', route: '/doktor-tools/kd-risk', branslar: ['kadin-hastaliklari-dogum'] },
  // KD-OPERATOR-01 (Kaan, 2026-11-05) — KD operatör araçları: specialty-only (kadın hastalıkları ve doğum). NOT genel-cerrahi,
  // NOT uroloji, NOT pediatri, NOT kardiyoloji. Engines: lib/clinical (paylaşılan aritmetik); kelimeler: specialties/kadin-dogum.
  { circleColor: '#0F766E', icon: 'AP', title: 'Antibiyotik profilaksisi (kiloya göre)', desc: 'Sezaryen · histerektomi · büyük jinekolojik cerrahi: kilo eşiği, alerji rejimi, tekrar doz uyarısı — kaynağıyla', route: '/doktor-tools/kd-antibiyotik', branslar: ['kadin-hastaliklari-dogum'] },
  { circleColor: '#7C3AED', icon: 'AK', title: 'Adneksiyal kitle', desc: 'IOTA Basit Kurallar · O-RADS US v2022 · RMI I · ADNEX girdileri — tanı hekimde', route: '/doktor-tools/kd-adneks', branslar: ['kadin-hastaliklari-dogum'] },
  { circleColor: '#BE185D', icon: 'FS', title: 'FIGO / endometriozis sınıflama', desc: 'PALM-COEIN ve myom tipleri (0–8) · rASRM evre · #Enzian · myomektomi planlama özeti', route: '/doktor-tools/kd-siniflama', branslar: ['kadin-hastaliklari-dogum'] },
  { circleColor: '#DC2626', icon: 'DS', title: 'Doğumhane hesapları', desc: 'Bishop · Robson · sezaryen aciliyet kategorisi · ölçülen kan kaybı, şok indeksi, PPH paketi · SSVD (MFMU) girdileri', route: '/doktor-tools/kd-dogumhane', branslar: ['kadin-hastaliklari-dogum'] },
  { circleColor: '#0891B2', icon: 'HE', title: 'Histeroskopi sıvı açığı & ERAS', desc: 'Sıvı açığı izlemi ve sınır uyarısı · ERAS kontrol listesi (jinekolojik / sezaryen)', route: '/doktor-tools/kd-histeroskopi-eras', branslar: ['kadin-hastaliklari-dogum'] },
  { circleColor: '#9D174D', icon: 'ON', title: 'Ameliyat onam formları', desc: '16 işlem için işleme özgü bilgilendirilmiş onam: açıklama, yararlar, alternatifler, riskler — belge numaralı çıktı', route: '/doktor-tools/kd-onam', branslar: ['kadin-hastaliklari-dogum'] },
  { circleColor: '#EA580C', icon: 'KK', title: `${KADIN_HASTALIKLARI_DOGUM_KISA_ETIKETI} kohort paneli`, desc: 'Lohusa 1. / 6. hafta · kapanan tarama pencereleri · geciken izlem · OGTT / anti-D / GBS · smear · tek dokunuşla hatırlatma', route: '/doktor-tools/kd-kohort', branslar: ['kadin-hastaliklari-dogum'] },
  { circleColor: '#BE185D', icon: 'ED', title: 'Erken doğum risk paneli', desc: 'Serviks uzunluğu günlüğü ve trendi · önceki erken doğum · PPROM · antenatal steroid kürleri · progesteron olgusu · kaynaklı kriter göstergeleri', route: '/doktor-tools/kd-erken-dogum', branslar: ['kadin-hastaliklari-dogum'] },
  // Psikiyatri (Ruh Sağlığı ve Hastalıkları) — specialty-only (not pediatri / dahiliye / göz / dermatoloji / KD).
  // Chapter engines: specialties/psikiyatri/engines. Ölçek bandı karar desteğidir; tanı ve doz hekimde.
  { circleColor: '#6366F1', icon: 'PG', title: 'PHQ-9 / GAD-7', desc: 'Madde madde doldur · toplam ve şiddet bandı (karar desteği, tanı değil) · 9. madde güvenlik uyarısı · vizitler arası değişim', route: '/doktor-tools/psik-phq-gad', branslar: ['psikiyatri'] },
  { circleColor: '#DC2626', icon: 'GR', title: 'Güvenlik & acil triyaj', desc: 'Özkıyım düşüncesi · kendine zarar · şiddet riski · akut psikoz bayrakları → 112 / acil yönlendirme ve hekim onaylı kriz planı', route: '/doktor-tools/psik-risk', branslar: ['psikiyatri'] },
  { circleColor: '#0891B2', icon: 'Lİ', title: 'Psikotrop izlem takvimi', desc: 'Lityum düzey · valproat KCFT/hemogram · atipik AP metabolik panel · SSRI sodyum — sınıf düzeyi görevler, doz yok', route: '/doktor-tools/psik-ilac-izlem', branslar: ['psikiyatri'] },
]