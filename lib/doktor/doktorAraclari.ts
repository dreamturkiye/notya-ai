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
import { klinikAraclariListesi, klinikAraciDalaUygun } from '@/lib/klinik/klinikAraclari'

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
  { circleColor: '#16A34A', icon: 'PR', title: 'Psikotrop rapor & reçete', desc: 'İlaç raporu taslağı · SUT kontrol listesi · kırmızı / yeşil reçete uyarısı — T.C. kimlik ve doz yazılmaz', route: '/doktor-tools/psik-sgk', branslar: ['psikiyatri'] },
  { circleColor: '#9333EA', icon: 'PK', title: 'Psikiyatri kohort paneli', desc: 'PHQ-9 yüksek · açık güvenlik bayrağı · geciken kontrol · geciken lityum/valproat düzeyi · tek dokunuşla hatırlatma', route: '/doktor-tools/psik-kohort', branslar: ['psikiyatri'] },
  // Kulak Burun Boğaz — specialty-only (not pediatri / dahiliye / göz / dermatoloji / KD / psikiyatri).
  // Chapter engines: specialties/kulak-burun-bogaz/engines. PTA bandı karar desteğidir; kayıp tipi, tanı ve doz hekimde.
  { circleColor: '#4F46E5', icon: 'OT', title: 'Otoskopi / kulak zarı notu', desc: 'Sağ-sol dış kulak ve TM görünümü işaretle → düzenli muayene notu · karar bekleyen bulgular · tanı yazılmaz', route: '/doktor-tools/kbb-otoskopi', branslar: ['kulak-burun-bogaz'] },
  { circleColor: '#0D9488', icon: 'OD', title: 'Odyometri özeti', desc: '0,5–4 kHz eşiklerden PTA ve şiddet bandı (karar desteği) · önceki ölçümle değişim · asimetri uyarısı · kayıp tipini hekim seçer', route: '/doktor-tools/kbb-odyometri', branslar: ['kulak-burun-bogaz'] },
  { circleColor: '#DC2626', icon: 'VT', title: 'Vertigo / Dix-Hallpike', desc: 'Pozisyonel test ve repozisyon manevrası notu · nistagmus özellikleri · santral şüphesi işaretinde manevra yerine acil', route: '/doktor-tools/kbb-vertigo', branslar: ['kulak-burun-bogaz'] },
  { circleColor: '#16A34A', icon: 'İR', title: 'SGK işitme raporu', desc: 'İşitme cihazı · odyolojik tetkik · iş gücü / öğrenci raporu taslağı ve SUT kontrol listesi — T.C. kimlik, cihaz markası ve bedel yazılmaz', route: '/doktor-tools/kbb-sgk', branslar: ['kulak-burun-bogaz'] },
  { circleColor: '#0891B2', icon: 'KK', title: 'KBB kohort paneli', desc: 'Geciken kontrol · yenilenmesi gereken işitme testi · açık kırmızı bayrak · bekleyen uyku tetkiki sevki · tek dokunuşla hatırlatma', route: '/doktor-tools/kbb-kohort', branslar: ['kulak-burun-bogaz'] },
  // KARDIO-EXCEPTIONAL-01 — specialty-only (not pediatri / dahiliye / göz / KD / dermatoloji / KBB / göğüs).
  // Chapter engines: specialties/kardiyoloji/engines. SCORE2 bandı karar desteğidir; tanı ve doz hekimde.
  // Visibility: kardiyoloji only — NOT dahiliye, NOT kalp-damar-cerrahisi, NOT pediatri.
  { circleColor: '#DC2626', icon: 'S2', title: 'SCORE2 / KV risk', desc: 'ESC 2021 SCORE2 · 10 yıllık risk % ve bant (karar desteği, tanı değil) · Türkiye yüksek risk bölgesi · doz yok', route: '/doktor-tools/kardio-score2', branslar: ['kardiyoloji'] },
  { circleColor: '#EA580C', icon: 'HT', title: 'HT / KKY izlem', desc: 'Hipertansiyon ve kalp yetersizliği izlem özeti · NYHA hekim seçimi · sınıf düzeyi görev · EKG/belge köprüsü · doz yok', route: '/doktor-tools/kardio-ht-kky', branslar: ['kardiyoloji'] },
  { circleColor: '#16A34A', icon: 'KR', title: 'SGK kardiyo rapor', desc: 'HT · KKY · antikoagülan · koroner izlem taslağı ve SUT kontrol listesi — T.C. kimlik ve doz yazılmaz', route: '/doktor-tools/kardio-sgk', branslar: ['kardiyoloji'] },
  { circleColor: '#B91C1C', icon: 'KK', title: 'Kardiyoloji kohort paneli', desc: 'Geciken kontrol · lab/EKG · açık kırmızı bayrak · yüksek risk izlem gecikmesi · tek dokunuşla hatırlatma', route: '/doktor-tools/kardio-kohort', branslar: ['kardiyoloji'] },
  // GOGUS-EXCEPTIONAL-01 — specialty-only (not dahiliye / gogus-cerrahisi / kardiyoloji / …).
  // Chapter engines: specialties/gogus-hastaliklari/engines. CAT/mMRC/GOLD grubu karar desteğidir; tanı ve doz hekimde.
  { circleColor: '#0284C7', icon: 'CM', title: 'CAT / mMRC skorları', desc: 'CAT 8 madde ve mMRC ile GOLD ABE grubu (karar desteği) · alevlenme öyküsü · tanı ve doz yazılmaz', route: '/doktor-tools/gogus-cat-mmrc', branslar: ['gogus-hastaliklari'] },
  { circleColor: '#0EA5E9', icon: 'AP', title: 'Astım-KOAH aksiyon planı', desc: 'Yeşil / sarı / kırmızı yazılı plan taslağı · inhaler sınıfı (doz yok) · hasta eğitimi metni', route: '/doktor-tools/gogus-aksiyon-plani', branslar: ['gogus-hastaliklari'] },
  { circleColor: '#0284C7', icon: 'İN', title: 'İnhaler teknik & izlem', desc: 'ÖDİ / KTİ / soft mist teknik kontrol listesi · tekrar kontrol takvimi · miktar şeması yazılmaz', route: '/doktor-tools/gogus-inhaler', branslar: ['gogus-hastaliklari'] },
  { circleColor: '#16A34A', icon: 'SR', title: 'SGK solunum raporu', desc: 'USOT · nebulizatör · solunum değerlendirme taslağı ve SUT kontrol listesi — T.C. kimlik ve doz yazılmaz', route: '/doktor-tools/gogus-sgk', branslar: ['gogus-hastaliklari'] },
  { circleColor: '#0369A1', icon: 'GK', title: 'Göğüs kohort paneli', desc: 'Geciken kontrol · spirometri · açık kırmızı bayrak · inhaler teknik · tek dokunuşla hatırlatma', route: '/doktor-tools/gogus-kohort', branslar: ['gogus-hastaliklari'] },
  // NOROLOJI-EXCEPTIONAL-01 — specialty-only (not pediatri / dahiliye / göz / KBB / psikiyatri / göğüs).
  // Chapter engines: specialties/noroloji/engines. MIDAS bandı karar desteğidir; tanı ve doz hekimde.
  { circleColor: '#DC2626', icon: 'İN', title: 'İnme / TIA kırmızı bayrak', desc: 'Yüz kayması · konuşma bozukluğu · güç kaybı · ani görme kaybı · ani şiddetli (thunderclap) baş ağrısı → 112 / acil · hekim onaylı triyaj', route: '/doktor-tools/noro-inme', branslar: ['noroloji'] },
  { circleColor: '#7C3AED', icon: 'MG', title: 'Migren günlüğü / MIDAS', desc: 'Son 3 ay engellilik günleri · toplam ve bant (karar desteği, tanı değil) · eksik madde yorumlanmaz', route: '/doktor-tools/noro-migren', branslar: ['noroloji'] },
  { circleColor: '#0891B2', icon: 'AE', title: 'Nöroloji ilaç izlem (AED)', desc: 'Valproat · karbamazepin · fenitoin · lamotrijin · levetirasetam — sınıf düzeyi lab görevleri, doz yok', route: '/doktor-tools/noro-ilac-izlem', branslar: ['noroloji'] },
  { circleColor: '#9333EA', icon: 'NK', title: 'Nöroloji kohort paneli', desc: 'Geciken kontrol · geciken ilaç izlem · açık inme/TIA bayrağı · yüksek MIDAS · tek dokunuşla hatırlatma', route: '/doktor-tools/noro-kohort', branslar: ['noroloji'] },
  // UROLOJI-EXCEPTIONAL-01 — specialty-only (not pediatri / dahiliye / kardiyoloji / KBB / göz).
  // Chapter engines: specialties/uroloji/engines. IPSS/PSA bantları karar desteğidir; tanı ve doz hekimde.
  { circleColor: '#0D9488', icon: 'IP', title: 'IPSS semptom skoru', desc: '7 madde 0–5 toplamı ve şiddet bandı (karar desteği, tanı değil) · QoL ayrı · BPH yazılmaz', route: '/doktor-tools/uro-ipss', branslar: ['uroloji'] },
  { circleColor: '#059669', icon: 'PS', title: 'PSA izlem', desc: 'PSA değeri ve hız (karar desteği) · kanser tanısı yazılmaz · yaş notu hekim karar desteği', route: '/doktor-tools/uro-psa', branslar: ['uroloji'] },
  { circleColor: '#DC2626', icon: 'UA', title: 'Hematuri / taş acil triyaj', desc: 'Makroskopik hematüri · retansiyon · yan ağrısı + ateş · torsiyon · priapizm · üretra travması → 112 · hekim onaylı', route: '/doktor-tools/uro-acil', branslar: ['uroloji'] },
  { circleColor: '#10B981', icon: 'UK', title: 'Üroloji kohort paneli', desc: 'Geciken kontrol · PSA izlem · yüksek IPSS · açık kırmızı bayrak · tek dokunuşla hatırlatma', route: '/doktor-tools/uro-kohort', branslar: ['uroloji'] },
  // ORTOPEDI-EXCEPTIONAL-01 — specialty-only (not pediatri / dahiliye / kardiyoloji / FTR / göz).
  // Chapter engines: specialties/ortopedi/engines. VAS/fonksiyon bandı karar desteğidir; tanı ve doz hekimde.
  // Visibility: ortopedi only — NOT fizik-tedavi, NOT spor-hekimligi, NOT pediatri.
  { circleColor: '#D97706', icon: 'KA', title: 'Kırık / alçı-ortez takip', desc: 'Bölge · NV · alçı alma / yük verme tarihleri · görüntü köprüsü · kaynama yazılmaz', route: '/doktor-tools/orto-kirik-alci', branslar: ['ortopedi'] },
  { circleColor: '#F59E0B', icon: 'VS', title: 'VAS / fonksiyon skoru', desc: 'VAS 0–10 + 4 fonksiyon maddesi · şiddet bandı (karar desteği, tanı değil) · artroz yazılmaz', route: '/doktor-tools/orto-vas', branslar: ['ortopedi'] },
  { circleColor: '#B45309', icon: 'OP', title: 'Op-sonrası protokol', desc: 'Dikiş · yük verme · görüntü kilometre taşları · ameliyathane takvimi / HBYS yok', route: '/doktor-tools/orto-op-protokol', branslar: ['ortopedi'] },
  { circleColor: '#92400E', icon: 'OK', title: 'Ortopedi kohort paneli', desc: 'Geciken kontrol · alçı/yük izlemi · yüksek VAS · açık kırmızı bayrak · tek dokunuşla hatırlatma', route: '/doktor-tools/orto-kohort', branslar: ['ortopedi'] },
  // FIZIK-TEDAVI-EXCEPTIONAL-01 — specialty-only (not ortopedi / noroloji / romatoloji / kardiyoloji / …).
  // Chapter engines: specialties/fizik-tedavi/engines. VAS/ODI bandı karar desteğidir; tanı ve ilaç dozu hekimde.
  // Visibility: fizik-tedavi only — NOT ortopedi, NOT noroloji, NOT romatoloji, NOT pediatri.
  { circleColor: '#16A34A', icon: 'SP', title: 'FTR seans planı', desc: 'Bölge · modalite · seans sayısı / haftalık sıklık · SGK notu hekim doğrular · ilaç/doz yok', route: '/doktor-tools/ftr-seans', branslar: ['fizik-tedavi'] },
  { circleColor: '#22C55E', icon: 'VO', title: 'VAS / ODI ölçek', desc: 'VAS 0–10 ve ODI 10 madde yüzde bandı (karar desteği, tanı değil) · eksik madde yorumlanmaz', route: '/doktor-tools/ftr-vas-odi', branslar: ['fizik-tedavi'] },
  { circleColor: '#15803D', icon: 'EG', title: 'Ev egzersiz reçetesi', desc: 'Genel egzersiz adı · set/tekrar (ilaç dozu değil) · ağrı artınca dur · 112 notu', route: '/doktor-tools/ftr-egzersiz', branslar: ['fizik-tedavi'] },
  { circleColor: '#166534', icon: 'FK', title: 'FTR kohort paneli', desc: 'Geciken kontrol · seans/egzersiz · açık kırmızı bayrak · yüksek VAS/ODI · tek dokunuşla hatırlatma', route: '/doktor-tools/ftr-kohort', branslar: ['fizik-tedavi'] },
  // AILE-HEKIMLIGI-EXCEPTIONAL-01 — specialty-only (not dahiliye / pediatri / kardiyoloji / göz / KD).
  // Chapter engines: specialties/aile-hekimligi/engines. Paket vadeleri karar desteğidir; tanı ve doz hekimde.
  // Visibility: aile-hekimligi only — NOT dahiliye, NOT pediatri, NOT endokrinoloji.
  { circleColor: '#15803D', icon: 'AŞ', title: 'Aşı / tarama paketi', desc: 'Ulusal aşı takvimi · grip/pnömokok/HPV · kolon/meme/serviks tarama vadeleri — doz ve lot yok', route: '/doktor-tools/aile-asi-tarama', branslar: ['aile-hekimligi'] },
  { circleColor: '#16A34A', icon: 'KR', title: 'Kronik paket (DM / HT)', desc: 'Diyabet · hipertansiyon · lipid · solunum izlem vadeleri · sınıf düzeyi görev — doz ve hedef sayı yok', route: '/doktor-tools/aile-kronik', branslar: ['aile-hekimligi'] },
  { circleColor: '#DC2626', icon: 'SV', title: 'Sevk / acil triyaj', desc: 'Göğüs ağrısı · ani nefes darlığı · bilinç · kanama · inme bayrağı · anafilaksi → 112 · hekim onaylı', route: '/doktor-tools/aile-sevk', branslar: ['aile-hekimligi'] },
  { circleColor: '#059669', icon: 'AK', title: 'Aile hekimliği kohort', desc: 'Geciken kontrol · aşı/tarama · kronik izlem · açık sevk/acil bayrağı · tek dokunuşla hatırlatma', route: '/doktor-tools/aile-kohort', branslar: ['aile-hekimligi'] },
  // SPOR-HEKIMLIGI-EXCEPTIONAL-01 — specialty-only (not ortopedi / fizik-tedavi / dahiliye / pediatri).
  // Chapter engines: specialties/spor-hekimligi/engines. RTP/sakatlık bantları karar desteğidir; tanı ve doz hekimde.
  // Visibility: spor-hekimligi only — NOT ortopedi, NOT fizik-tedavi, NOT pediatri.
  { circleColor: '#CA8A04', icon: 'RT', title: 'RTP (spora dönüş) basamakları', desc: '0–5 basamak karar desteği · kontrol takvimi · spora dönüş ve tanı yazılmaz', route: '/doktor-tools/spor-rtp', branslar: ['spor-hekimligi'] },
  { circleColor: '#A16207', icon: 'SG', title: 'Sakatlık günlüğü', desc: 'Bölge · mekanizma · şiddet bandı (karar desteği) · isteğe bağlı yüklenme uyarısı · tanı/doz yok', route: '/doktor-tools/spor-sakatlik', branslar: ['spor-hekimligi'] },
  { circleColor: '#854D0E', icon: 'SK', title: 'Spor kohort paneli', desc: 'Geciken kontrol · RTP · aktif sakatlık · yüklenme uyarısı · açık kırmızı bayrak · tek dokunuşla hatırlatma', route: '/doktor-tools/spor-kohort', branslar: ['spor-hekimligi'] },
  // ENDOKRINOLOJI-EXCEPTIONAL-01 — specialty-only (not dahiliye / pediatri / kardiyoloji / göz).
  // Chapter engines: specialties/endokrinoloji/engines. HbA1c/TSH/DXA karar desteği; tanı ve doz hekimde.
  // Visibility: endokrinoloji only — NOT dahiliye (DM tools stay dahiliye), NOT pediatri, NOT kardiyoloji.
  { circleColor: '#A855F7', icon: 'Hb', title: 'HbA1c / tiroid izlem döngüsü', desc: 'HbA1c · TSH · FT4 değeri → önerilen izlem aralığı (karar desteği) · tanı ve doz yok · CGM yok', route: '/doktor-tools/endo-lab-izlem', branslar: ['endokrinoloji'] },
  { circleColor: '#9333EA', icon: 'DX', title: 'Osteoporoz / DXA hatırlatma', desc: 'Son DXA tarihi · risk bandı → tekrar aralığı · T-skor / tanı / ilaç dozu yazılmaz', route: '/doktor-tools/endo-dxa', branslar: ['endokrinoloji'] },
  { circleColor: '#7E22CE', icon: 'RJ', title: 'İnsülin / tiroid rejim kartı', desc: 'Yalnız başlangıç ve kontrol tarihleri · doz birimi yazılmaz', route: '/doktor-tools/endo-rejim', branslar: ['endokrinoloji'] },
  { circleColor: '#6B21A8', icon: 'EK', title: 'Endokrinoloji kohort paneli', desc: 'Geciken kontrol · lab/DXA · açık acil bayrak · yüksek HbA1c bandı · tek dokunuşla hatırlatma', route: '/doktor-tools/endo-kohort', branslar: ['endokrinoloji'] },
  // GASTROENTEROLOJI-EXCEPTIONAL-01 — specialty-only Araçlar (4 useful tiles; no filler).
  // Chapter engines: specialties/gastroenteroloji/engines. IBD/IBS/HBV-HCV karar desteği; tanı ve doz hekimde.
  // Visibility: gastroenteroloji only — NOT dahiliye (FIB-4/GGK stay dahiliye), NOT pediatri, NOT kardiyoloji.
  { circleColor: '#F43F5E', icon: 'IB', title: 'IBD / IBS skor takip', desc: 'Mayo kısmi · HBI · IBS-SSS → aktivite bandı (karar desteği) · tanı ve doz yok', route: '/doktor-tools/gastro-ibd-ibs', branslar: ['gastroenteroloji'] },
  { circleColor: '#E11D48', icon: 'EN', title: 'Endoskopi belge köprüsü', desc: 'İşlem türü · tarih · dosya belgesine köprü · sonraki kontrol · HBYS / ameliyathane yok', route: '/doktor-tools/gastro-endoskopi', branslar: ['gastroenteroloji'] },
  { circleColor: '#BE123C', icon: 'HV', title: 'HBV / HCV izlem vadeleri', desc: 'İzlem bandı → önerilen kontrol aralığı · antiviral doz yazılmaz', route: '/doktor-tools/gastro-hepatit', branslar: ['gastroenteroloji'] },
  { circleColor: '#9F1239', icon: 'GK', title: 'Gastroenteroloji kohort paneli', desc: 'Geciken kontrol · skor/hepatit/endoskopi · PPI/biyolojik tarih · açık acil · tek dokunuşla hatırlatma', route: '/doktor-tools/gastro-kohort', branslar: ['gastroenteroloji'] },
  // NEFROLOJI-EXCEPTIONAL-01 — specialty-only (not dahiliye / üroloji / kardiyoloji / pediatri).
  // Chapter engines: specialties/nefroloji/engines. KDIGO/Hb karar desteği; tanı ve ESA dozu hekimde.
  // Visibility: nefroloji only — NOT dahiliye (CKD tools stay dahiliye), NOT uroloji, NOT kardiyoloji.
  { circleColor: '#0E7490', icon: 'eG', title: 'eGFR / KDIGO şerit', desc: 'eGFR × UACR ısı haritası · izlem aralığı (karar desteği) · tanı ve ESA dozu yok', route: '/doktor-tools/nef-egfr-kdigo', branslar: ['nefroloji'] },
  { circleColor: '#0891B2', icon: 'DY', title: 'Diyaliz seans / takip', desc: 'Modalite · seans tarihleri · makine / HBYS / UF / reçete yok', route: '/doktor-tools/nef-diyaliz', branslar: ['nefroloji'] },
  { circleColor: '#0E7490', icon: 'AN', title: 'Anemi-CKD izlem', desc: 'Hb (± ferritin) → izlem aralığı · ESA dozu yazılmaz', route: '/doktor-tools/nef-anemi', branslar: ['nefroloji'] },
  { circleColor: '#0F766E', icon: 'SG', title: 'SGK nefro rapor', desc: 'KBH · diyaliz · ESA/anemi · mineral-kemik · nakil izlem taslağı · SUT kontrol listesi · T.C./doz yok · Medula canlı yok', route: '/doktor-tools/nef-sgk', branslar: ['nefroloji'] },
  { circleColor: '#155E75', icon: 'NK', title: 'Nefroloji kohort paneli', desc: 'Geciken kontrol · eGFR/anemi/diyaliz · açık acil · KDIGO kırmızı · ilaç kontrol listesi (doz yazılmaz) · tek dokunuşla hatırlatma', route: '/doktor-tools/nef-kohort', branslar: ['nefroloji'] },
  // ENFEKSIYON-EXCEPTIONAL-01 — specialty-only (not dahiliye / pediatri / kardiyoloji / göğüs).
  // Visibility: enfeksiyon-hastaliklari only — NOT dahiliye, NOT pediatri, NOT kardiyoloji, NOT gogus-hastaliklari.
  { circleColor: '#0D9488', icon: 'İZ', title: 'İzolasyon / bildirim hatırlatma', desc: 'İzolasyon tipi · başlangıç/bitiş · bildirim tarihi — tanı yok · HBYS yok', route: '/doktor-tools/enfeksiyon-izolasyon', branslar: ['enfeksiyon-hastaliklari'] },
  { circleColor: '#0D9488', icon: 'AT', title: 'Antibiyotik süre sayacı', desc: 'Başlangıç · süre gün → bitiş/kontrol · doz ve etken madde uydurulmaz', route: '/doktor-tools/enfeksiyon-atb-sure', branslar: ['enfeksiyon-hastaliklari'] },
  { circleColor: '#0F766E', icon: 'HV', title: 'HIV / viral izlem vadeleri', desc: 'Son izlem tarihi · tür → önerilen vade (karar desteği) · CD4/viral yorumu ve tanı hekimde', route: '/doktor-tools/enfeksiyon-viral-izlem', branslar: ['enfeksiyon-hastaliklari'] },
  { circleColor: '#0F766E', icon: 'EK', title: 'Enfeksiyon kohort paneli', desc: 'Geciken kontrol · ATB süre · viral izlem · izolasyon · açık acil bayrak · tek dokunuşla hatırlatma', route: '/doktor-tools/enfeksiyon-kohort', branslar: ['enfeksiyon-hastaliklari'] },
  // ONKOLOJI-EXCEPTIONAL-01 — specialty-only (not dahiliye / hematoloji / radyasyon / pediatri / kardiyoloji).
  // Chapter engines: specialties/onkoloji/engines. Kür sayacı / toksisite karar desteği; tanı/evre/doz hekimde.
  // Visibility: onkoloji only — NOT dahiliye, NOT pediatri, NOT kardiyoloji, NOT endokrinoloji.
  { circleColor: '#DC2626', icon: 'Kür', title: 'Tedavi döngü / kür sayacı', desc: 'Kür numarası · tarihler · protokol etiketi — doz ve vücut yüzeyi hesabı yazılmaz', route: '/doktor-tools/onko-kur', branslar: ['onkoloji'] },
  { circleColor: '#B91C1C', icon: 'Tx', title: 'Toksisite kontrol listesi', desc: 'Yan etki maddeleri · izlem tarihi · derece tanı değildir · doz azaltma hekimde', route: '/doktor-tools/onko-toksisite', branslar: ['onkoloji'] },
  { circleColor: '#991B1B', icon: 'SUT', title: 'SUT rapor taslağı', desc: 'SGK/SUT endikasyon taslağı · canlı Medula e-imza yok · güncel madde hekim doğrular', route: '/doktor-tools/onko-sut', branslar: ['onkoloji'] },
  { circleColor: '#7F1D1D', icon: 'OK', title: 'Onkoloji kohort paneli', desc: 'Geciken kontrol · kür · toksisite · açık acil · görüntü zaman çizelgesi · tek dokunuşla hatırlatma', route: '/doktor-tools/onko-kohort', branslar: ['onkoloji'] },
  // GENEL-CERRAHI-EXCEPTIONAL-01 — specialty-only (not ortopedi / üroloji / çocuk cerrahisi / plastik / pediatri / dahiliye).
  // Chapter engines: specialties/genel-cerrahi/engines. Pre-op / yara-dren / patoloji karar desteği; tanı/doz hekimde.
  // Visibility: genel-cerrahi only — NOT ortopedi, NOT uroloji, NOT cocuk-cerrahisi, NOT plastik-cerrahi, NOT pediatri.
  { circleColor: '#EF4444', icon: 'PO', title: 'Pre-op kontrol listesi', desc: 'Onam · lab · görüntü · antikoagülan planı — doz ve ameliyathane takvimi yazılmaz', route: '/doktor-tools/gc-preop', branslar: ['genel-cerrahi'] },
  { circleColor: '#DC2626', icon: 'YD', title: 'Yara / dren izlem', desc: 'Yara · dren · dikiş · taburcu kontrol tarihleri — enfeksiyon tanısı ve doz yok', route: '/doktor-tools/gc-yara-dren', branslar: ['genel-cerrahi'] },
  { circleColor: '#B91C1C', icon: 'PT', title: 'Patoloji belge köprüsü', desc: 'Rapor bekleniyor / geldi / hekim gördü — tanı, evre, ICD yazılmaz', route: '/doktor-tools/gc-patoloji', branslar: ['genel-cerrahi'] },
  { circleColor: '#991B1B', icon: 'GK', title: 'Genel cerrahi kohort', desc: 'Geciken kontrol · pre-op · yara/dren · patoloji · açık acil · tek dokunuşla hatırlatma', route: '/doktor-tools/gc-kohort', branslar: ['genel-cerrahi'] },
  // PLASTIK-CERRAHI-EXCEPTIONAL-01 — specialty-only (not dermatoloji / genel-cerrahi / pediatri / ortopedi).
  // Chapter engines: specialties/plastik-cerrahi/engines. Yara/greft / foto / onam karar desteği; tanı/doz hekimde.
  // Visibility: plastik-cerrahi only — NOT dermatoloji, NOT genel-cerrahi, NOT pediatri.
  { circleColor: '#BE185D', icon: 'FT', title: 'Foto zaman çizgisi köprü', desc: 'Klinik foto tarih+etiket · yapay zekâ tanısı yok · derm skor sızmaz', route: '/doktor-tools/plastik-foto', branslar: ['plastik-cerrahi'] },
  { circleColor: '#DB2777', icon: 'YG', title: 'Yara / greft izlem', desc: 'Bölge · pansuman · dikiş alma tarihleri · tanı ve doz yazılmaz · ameliyathane planı yok', route: '/doktor-tools/plastik-yara', branslar: ['plastik-cerrahi'] },
  { circleColor: '#EC4899', icon: 'On', title: 'Onam taslağı kontrol listesi', desc: 'Bilgilendirilmiş onam maddeleri · tanı otomatik kilitlenmez · canlı e-imza yok', route: '/doktor-tools/plastik-onam', branslar: ['plastik-cerrahi'] },
  { circleColor: '#9D174D', icon: 'PK', title: 'Plastik kohort paneli', desc: 'Geciken kontrol · yara/greft · foto · açık acil · onam · tek dokunuşla hatırlatma', route: '/doktor-tools/plastik-kohort', branslar: ['plastik-cerrahi'] },
  // CERRAHI-GORSEL — görsel iş akışı araçları. İki cerrahi branşta ortak yetenek; burada plastik-cerrahi'ye kapalı.
  // (estetik-cerrahi Özel Branş tarafı lib/klinik/klinikAraclari.ts'te.) Başka branşa sızmaz.
  { circleColor: '#9F1239', icon: 'CP', title: 'Cerrahi planlama · çizim', desc: 'Ameliyat öncesi fotoğraf üzerine kesi, bölge, ölçüm ve not · karar desteği', route: '/doktor-tools/plastik-planlama', branslar: ['plastik-cerrahi'] },
  { circleColor: '#DB2777', icon: 'OS', title: 'Önce · sonra galeri', desc: 'Açıya göre önce/sonra çiftleri · yan yana ve sürgülü karşılaştırma · KVKK rızası', route: '/doktor-tools/plastik-once-sonra', branslar: ['plastik-cerrahi'] },
  { circleColor: '#BE185D', icon: 'OP', title: 'Onam · ameliyat planı', desc: 'İşleme özel onam listesi ve ameliyat planı notu · TPRECD / SB çerçevesi', route: '/doktor-tools/plastik-onam-plan', branslar: ['plastik-cerrahi'] },

  // ACIL-TIP-EXCEPTIONAL-01 — specialty-only (not kardiyoloji / noroloji / anestezi / pediatri / dahiliye).
  // Chapter engines: specialties/acil-tip/engines. ESI / kritik yol / sevk karar desteği; tanı/doz hekimde.
  // Visibility: acil-tip only — NOT kardiyoloji (STEMI tile), NOT noroloji (İnme), NOT anestezi, NOT pediatri.
  { circleColor: '#F97316', icon: 'ESI', title: 'ESI triyaj', desc: 'ESI 1–5 · kaynak bayrakları · karar desteği — tanı, doz ve acil yatak panosu / HBYS yazılmaz', route: '/doktor-tools/acil-esi', branslar: ['acil-tip'] },
  { circleColor: '#EA580C', icon: 'KY', title: 'Kritik yol kontrol listesi', desc: 'STEMI · inme · travma · sepsis · hava yolu bayrakları — tanı kilidi yok · doz yok', route: '/doktor-tools/acil-kritik-yol', branslar: ['acil-tip'] },
  { circleColor: '#C2410C', icon: 'SV', title: 'Sevk / yatış paket taslağı', desc: 'Yatış · sevk · taburcu · konsültasyon maddeleri — acilde bekletme / HBYS yok', route: '/doktor-tools/acil-sevk', branslar: ['acil-tip'] },
  { circleColor: '#9A3412', icon: 'AK', title: 'Acil Tıp kohort paneli', desc: 'Geciken kontrol · ESI 1–2 · kritik yol · sevk · açık bayrak · tek dokunuşla hatırlatma', route: '/doktor-tools/acil-kohort', branslar: ['acil-tip'] },

  // BEYIN-CERRAHISI-EXCEPTIONAL-01 — specialty-only (not noroloji / genel-cerrahi / pediatri / kardiyoloji).
  // Chapter engines: specialties/beyin-cerrahisi/engines. Post-op / görüntü / bilinç karar desteği; tanı/AED doz hekimde.
  // Visibility: beyin-cerrahisi only — NOT noroloji (Migren/İnme), NOT genel-cerrahi, NOT pediatri.
  { circleColor: '#7C3AED', icon: 'PO', title: 'Nöro post-op kontrol listesi', desc: 'Yara · nöro muayene · ağrı · DVT hatırlatma — tanı, ameliyathane / HBYS ve AED dozu yazılmaz', route: '/doktor-tools/bc-postop', branslar: ['beyin-cerrahisi'] },
  { circleColor: '#6D28D9', icon: 'GB', title: 'Görüntü belge köprü', desc: 'BT/MR/belge kontrol tarihi + etiket · yapay zekâ tanısı yok · rapor yorumu hekimde', route: '/doktor-tools/bc-goruntu', branslar: ['beyin-cerrahisi'] },
  { circleColor: '#5B21B6', icon: 'NB', title: 'Nöbet / bilinç izlem', desc: 'Bayraklar ve tarihler · tanı değil · AED dozu yazılmaz · nöroloji Migren/İnme değildir', route: '/doktor-tools/bc-bilinc', branslar: ['beyin-cerrahisi'] },
  { circleColor: '#4C1D95', icon: 'BK', title: 'Beyin cerrahisi kohort', desc: 'Geciken kontrol · post-op · bilinç · açık acil · görüntü · tek dokunuşla hatırlatma', route: '/doktor-tools/bc-kohort', branslar: ['beyin-cerrahisi'] },

  // ANESTEZI-EXCEPTIONAL-01 — specialty-only (not genel-cerrahi / gogus-cerrahisi / pediatri / kardiyoloji).
  // Chapter engines: specialties/anestezi/engines. ASA/pre-op · hava yolu · ağrı karar desteği; tanı/doz hekimde.
  // Visibility: anestezi only — NOT genel-cerrahi, NOT gogus-cerrahisi, NOT pediatri.
  { circleColor: '#8B5CF6', icon: 'ASA', title: 'ASA / pre-op kontrol listesi', desc: 'Pre-op maddeler · ASA sınıfı · alerji/ilaç — tanı, ameliyathane, anestezi makinesi, HBYS ve doz yazılmaz', route: '/doktor-tools/anestezi-asa', branslar: ['anestezi'] },
  { circleColor: '#7C3AED', icon: 'HY', title: 'Hava yolu notu', desc: 'Mallampati · zor hava yolu bayrakları · tarih — tanı ve ilaç dozu yazılmaz', route: '/doktor-tools/anestezi-hava-yolu', branslar: ['anestezi'] },
  { circleColor: '#6D28D9', icon: 'Ağ', title: 'Post-op ağrı izlem', desc: 'Skor 0–10 · bayraklar · tarih — analjezik dozu yazılmaz', route: '/doktor-tools/anestezi-agri', branslar: ['anestezi'] },
  { circleColor: '#5B21B6', icon: 'AK', title: 'Anestezi kohort', desc: 'Geciken kontrol · ASA · hava yolu · ağrı · alerji/ilaç · açık acil · tek dokunuşla hatırlatma', route: '/doktor-tools/anestezi-kohort', branslar: ['anestezi'] },

  // RADYOLOJI-EXCEPTIONAL-01 — specialty-only (not dahiliye / onkoloji / gogus-hastaliklari / pediatri).
  // Chapter engines: specialties/radyoloji/engines. Kuyruk / BI-RADS şablon / kritik bildirim; AI tanı yok.
  // Visibility: radyoloji only — NOT dahiliye, NOT onkoloji, NOT gogus-hastaliklari, NOT pediatri.
  { circleColor: '#0D9488', icon: 'TK', title: 'Tetkik kuyruğu / öncelik', desc: 'Modalite · öncelik · durum — PACS/RIS/HBYS ve yapay zekâ tanısı yazılmaz', route: '/doktor-tools/radyo-kuyruk', branslar: ['radyoloji'] },
  { circleColor: '#0F766E', icon: 'BR', title: 'Yapılandırılmış rapor taslağı', desc: 'BI-RADS tarzı kategori hekim seçer — otomatik tanı değildir · uydurma bulgu yok', route: '/doktor-tools/radyo-rapor', branslar: ['radyoloji'] },
  { circleColor: '#115E59', icon: 'KB', title: 'Kritik bulgu bildirimi', desc: 'Bayrak + klinisyen kontrol listesi — yapay zekâ tanısı yok · acilde 112', route: '/doktor-tools/radyo-kritik', branslar: ['radyoloji'] },
  { circleColor: '#134E4A', icon: 'RK', title: 'Radyoloji kohort', desc: 'Geciken kontrol · kuyruk · rapor · kritik · belge · tek dokunuşla hatırlatma', route: '/doktor-tools/radyo-kohort', branslar: ['radyoloji'] },

  // GOGUS-CERRAHISI-EXCEPTIONAL-01 — specialty-only (not gogus-hastaliklari / genel-cerrahi / kardiyoloji / pediatri).
  // Chapter engines: specialties/gogus-cerrahisi/engines. Pre-op / tüp-yara / patoloji karar desteği; tanı/doz hekimde.
  // Visibility: gogus-cerrahisi only — NOT gogus-hastaliklari (CAT/mMRC), NOT genel-cerrahi, NOT kardiyoloji.
  { circleColor: '#B91C1C', icon: 'PO', title: 'Pre-op solunum kontrol listesi', desc: 'SFT · görüntü · anestezi · onam maddeleri — doz ve ameliyathane planı yazılmaz', route: '/doktor-tools/gogus-cerrahi-preop', branslar: ['gogus-cerrahisi'] },
  { circleColor: '#991B1B', icon: 'TY', title: 'Toraks tüp / yara izlem', desc: 'Tüp · dren · yara durumu · sonraki kontrol — tanı ve doz yok', route: '/doktor-tools/gogus-cerrahi-tup-yara', branslar: ['gogus-cerrahisi'] },
  { circleColor: '#7F1D1D', icon: 'PT', title: 'Patoloji köprü', desc: 'Örnek/rapor tarihleri · hazır bayrağı — tanı, ICD, CAT yazılmaz', route: '/doktor-tools/gogus-cerrahi-patoloji', branslar: ['gogus-cerrahisi'] },
  { circleColor: '#450A0A', icon: 'GK', title: 'Göğüs cerrahisi kohort', desc: 'Geciken kontrol · pre-op · tüp/yara · patoloji · açık acil · tek dokunuşla hatırlatma', route: '/doktor-tools/gogus-cerrahi-kohort', branslar: ['gogus-cerrahisi'] },
  // KALP-DAMAR-CERRAHISI-EXCEPTIONAL-01 — specialty-only (not kardiyoloji / genel-cerrahi / gogus-cerrahisi / pediatri).
  // Chapter engines: specialties/kalp-damar-cerrahisi/engines. Pre-op / greft-yara / antikoag vade; tanı/doz hekimde.
  // Visibility: kalp-damar-cerrahisi only — NOT kardiyoloji (SCORE2/Kalbim), NOT genel-cerrahi, NOT gogus-cerrahisi.
  { circleColor: '#9F1239', icon: 'PO', title: 'Pre-op risk kontrol listesi', desc: 'Görüntü · anestezi · lab · onam · antikoagülan sorgusu — doz, SCORE2 ve ameliyathane planı yazılmaz', route: '/doktor-tools/kdc-preop', branslar: ['kalp-damar-cerrahisi'] },
  { circleColor: '#BE123C', icon: 'GY', title: 'Greft / yara izlem', desc: 'Greft · bypass · yara durumu · sonraki kontrol — tanı ve doz yok', route: '/doktor-tools/kdc-greft-yara', branslar: ['kalp-damar-cerrahisi'] },
  { circleColor: '#E11D48', icon: 'AK', title: 'Antikoagülan izlem vadeleri', desc: 'Kontrol / lab vadeleri · sınıf etiketi — mg ve INR sayısı üretilmez', route: '/doktor-tools/kdc-antikoag', branslar: ['kalp-damar-cerrahisi'] },
  { circleColor: '#881337', icon: 'KK', title: 'Kalp damar cerrahisi kohort', desc: 'Geciken kontrol · pre-op · greft/yara · antikoag · açık acil · tek dokunuşla hatırlatma', route: '/doktor-tools/kdc-kohort', branslar: ['kalp-damar-cerrahisi'] },
  // ROMATOLOJI-EXCEPTIONAL-01 — specialty-only (not ortopedi / fizik-tedavi / dahiliye / pediatri).
  // Chapter engines: specialties/romatoloji/engines. DAS28/BASDAI karar desteği; tanı ve doz hekimde.
  // Visibility: romatoloji only — NOT ortopedi, NOT fizik-tedavi, NOT dahiliye.
  { circleColor: '#D97706', icon: 'D28', title: 'DAS28 / BASDAI', desc: 'Aktivite skoru ve şiddet bandı (karar desteği, tanı değil) · doz yok · infüzyon HBYS yok', route: '/doktor-tools/roma-das28-basdai', branslar: ['romatoloji'] },
  { circleColor: '#B45309', icon: 'SUT', title: 'Biyolojik SUT kontrol listesi', desc: 'TB/HBV/HCV · basamak beyanı · hekim kilidi — doz ve yükleme şeması yazılmaz', route: '/doktor-tools/roma-biyolojik-sut', branslar: ['romatoloji'] },
  { circleColor: '#F59E0B', icon: 'EH', title: 'Lab izlem / eklem haritası', desc: 'CRP · ESR · RF ve 28 eklem TJC/SJC — karar desteği · tanı yok', route: '/doktor-tools/roma-lab-izlem', branslar: ['romatoloji'] },
  { circleColor: '#92400E', icon: 'RK', title: 'Romatoloji kohort paneli', desc: 'Geciken kontrol · lab · yüksek skor bandı · açık acil · SUT eksik · tek dokunuşla hatırlatma', route: '/doktor-tools/roma-kohort', branslar: ['romatoloji'] },
  // COCUK-CERRAHISI-EXCEPTIONAL-01 — specialty-only (not pediatri / genel-cerrahi / ortopedi / plastik).
  // Chapter engines: specialties/cocuk-cerrahisi/engines. Pre/post-op · yara/dren · onam/veli · kohort.
  // Visibility: cocuk-cerrahisi only — NOT pediatri (Hedef Boy), NOT genel-cerrahi, NOT ortopedi.
  { circleColor: '#0891B2', icon: 'PP', title: 'Pre/post-op izlem kontrol listesi', desc: 'Pre-op ve post-op maddeleri · tarihler — doz ve ameliyathane / HBYS yazılmaz', route: '/doktor-tools/cc-prepost-op', branslar: ['cocuk-cerrahisi'] },
  { circleColor: '#0E7490', icon: 'YD', title: 'Yara / dren izlem', desc: 'Pediatrik cerrahi ofis · yara · dren · dikiş — enfeksiyon tanısı ve doz yok', route: '/doktor-tools/cc-yara-dren', branslar: ['cocuk-cerrahisi'] },
  { circleColor: '#155E75', icon: 'OV', title: 'Onam / veli kontrol listesi', desc: 'Yaşa göre veli maddeleri · yazılı onam hatırlatma — canlı e-imza yok', route: '/doktor-tools/cc-onam-veli', branslar: ['cocuk-cerrahisi'] },
  { circleColor: '#164E63', icon: 'CK', title: 'Çocuk cerrahisi kohort', desc: 'Geciken kontrol · pre-op · yara · onam/veli · açık acil · tek dokunuşla hatırlatma', route: '/doktor-tools/cc-kohort', branslar: ['cocuk-cerrahisi'] },
]

/**
 * ARACLAR-GRUPLAMA-01 (Kaan, 2026-09-19): Araçlar sayfası tek düz ızgaraydı — 12 evrensel
 * omurga aracı ile branşa özel araçlar görsel olarak eşitti, hiyerarşi yoktu. Hekim her gün
 * kullandığı e-Reçete / Epikriz ile branş aracını aynı yığında arıyordu.
 *
 * Kural: ÇEKİRDEK (evrensel, branslar === null) üstte; branşa özel araçlar küçük bir ayrımla
 * altta. Bu YALNIZ sunum sırasıdır — görünürlük kapısı değildir; hangi aracı kimin gördüğü
 * doktorAraclariListesi / doktorAraciBransaUygun tarafından belirlenir ve bu fonksiyon onu
 * değiştirmez (bkz. .cursor/skills/specialty-doktor-araclari/SKILL.md).
 *
 * İSİM REZERVASYONU (Kaan, 2026-09-19): "Günlük Araçlar" adı İLERİDE hekimin kendi kullanım
 * sıklığına göre oluşacak bölüm için ayrıldı — en çok açtığı araçlar oraya düşecek. Bu yüzden
 * evrensel omurga grubuna o ad VERİLMEDİ; adı "Temel Araçlar". Yeni bir grup eklerken
 * "Günlük Araçlar" adını kullanma.
 */
export type AracGrubu = { anahtar: 'cekirdek' | 'brans'; baslik: string; aciklama: string; araclar: DoktorArac[] }

export function doktorAraclariGruplu(hamBrans: string | null | undefined): AracGrubu[] {
  const hepsi = doktorAraclariListesi(hamBrans)
  const cekirdek = hepsi.filter((a) => a.branslar === null)
  // branslar !== null → o hekim için branşa özeldir. Bir araç BİRDEN ÇOK branşa açık olsa da
  // (ör. ['dahiliye','kardiyoloji']) bu hekim açısından yine branşa özeldir: Temel'e DÜŞMEZ.
  const bransa = hepsi.filter((a) => a.branslar !== null)
  const gruplar: AracGrubu[] = []
  if (cekirdek.length) {
    gruplar.push({
      anahtar: 'cekirdek',
      baslik: 'Temel Araçlar',
      aciklama: 'Her branşta kullanılan ortak araçlar',
      araclar: cekirdek,
    })
  }
  if (bransa.length) {
    gruplar.push({
      anahtar: 'brans',
      baslik: `${bransEtiketi(hamBrans, { kisa: true })} Araçları`,
      aciklama: 'Branşa özel',
      araclar: bransa,
    })
  }
  return gruplar
}

export const TUM_DOKTOR_ARACLARI: readonly DoktorArac[] = [...ORTAK_DOKTOR_ARACLARI, ...BRANS_DOKTOR_ARACLARI]

export function doktorAracBransi(ham: string | null | undefined): SpecialtyKey | null {
  return portalBransAnahtari(ham)
}

/** True when this doctor may open a chapter-only araç route (deep-link guard). */
export function doktorAraciBransaUygun(
  route: string,
  doktorBransi: string | null | undefined,
): boolean {
  if (route.startsWith('/ozel-branslar/')) return klinikAraciDalaUygun(route, doktorBransi)
  const arac = TUM_DOKTOR_ARACLARI.find((a) => a.route === route)
  if (!arac) return true // unknown shared subpages (hatirlatma, …) use their own gates
  if (!arac.branslar) return true
  const key = doktorAracBransi(doktorBransi)
  return !!key && arac.branslar.includes(key)
}

/**
 * Özel Branş tools (91581a8f intent): when the doctor’s specialty is a klinik dikey,
 * surface that dal’s Klinik catalog as branş-group tiles — same shape as a TUS chapter.
 * Visibility stays in klinikAraclariListesi (müttefik lock included).
 */
function ozelBransAraclari(doktorBransi: string | null | undefined): DoktorArac[] {
  if (!klinikSlugCoz(doktorBransi)) return []
  return klinikAraclariListesi(doktorBransi).map((a) => ({
    circleColor: a.circleColor,
    icon: a.icon,
    title: a.title,
    desc: a.desc,
    route: a.route,
    // Non-null → gruplu puts these in the branş group. Dal slugs are not SpecialtyKey;
    // the grid already filtered by klinikAraclariListesi.
    branslar: a.dallar as unknown as SpecialtyKey[],
  }))
}

/** Filtered Araçlar grid for /doktor-tools. */
export function doktorAraclariListesi(doktorBransi: string | null | undefined): DoktorArac[] {
  const key = doktorAracBransi(doktorBransi)
  // MÜTTEFIK-KILIT (29.03.2025 md.16 + ÖZEL-BRANS-PARITE-01): the five allied-health Özel Branşlar
  // (fizyoterapi, klinik-psikolog, diyetisyen, ergoterapi, odyoloji) cannot prescribe, order tests, or
  // touch SGK/Medula/e-Nabız/ICD. When such an account previews its branch inside the doctor application,
  // the prescription family (klinikDikey.RECETE_ARAC_YOLLARI) is hidden — the lock keys on the slug, so it
  // holds here exactly as it does in the Klinik shell. Hekim-klinik branches (saç ekimi, estetik cerrahi,
  // medikal estetik, klinik dermatoloji, longevity) are physicians and keep the full catalog.
  const muttefik = muttefikMeslekMi(doktorBransi)
  const omurga = TUM_DOKTOR_ARACLARI.filter((a) => {
    if (muttefik && muttefikAracGizliMi(a.route)) return false
    if (!a.branslar) return true
    return !!key && a.branslar.includes(key)
  })
  return [...omurga, ...ozelBransAraclari(doktorBransi)]
}
