/**
 * NOTYA-YARDIM-01 — niyet yönlendirme: bir mesaj "uygulama/nasıl yapılır" mı yoksa klinik/meslektaş mı?
 *
 * Ayşe'nin yazılı boru hattına giren her mesaj burada sınıflandırılır (ucuz, deterministik anahtar
 * kelime sezgisi). YÜKSEK KESİNLİK gerekir: klinik/meslektaş turunu ASLA çalmamalı. Bu yüzden:
 *   - Açık hasta (patientId) ya da klinik sinyal (doz/mg/tanı/ilaç...) varsa → her zaman KLINIK.
 *   - Yalnız net "nasıl/nerede/ayar/panel/menü" kalıbı + klinik sinyal yokluğu → YARDIM.
 *   - Belirsiz → KLINIK (güvenli varsayılan; mevcut yol UYGULAMA_REHBERI ile zaten makul cevap verir).
 *
 * Ağır LLM yok; niyet saniyenin altında belirlenir. (İsteğe bağlı hafif LLM ayıklaması `belirsiz` bandı
 * için niyetBelirsizMi ile dışa verilir; sıcak yolda varsayılan olarak kullanılmaz — jeton ekonomisi.)
 */
import { trKatla } from './kb'

/** Net "nasıl/nerede yapılır" işaretleri. */
const YARDIM_ISARETLERI = [
  'nasil', 'nerede', 'nereden', 'nereye', 'nasil yaparim', 'nasil baslatirim', 'nasil acarim',
  'nasil eklerim', 'nasil gonderirim', 'nasil veririm', 'nasil kaydederim', 'nasil ulasirim',
  'nasil bulurum', 'nasil calisiyor', 'nasil kullanilir', 'ne ise yarar', 'nerede bulurum',
  'nerede gorurum', 'hangi menu', 'hangi ekran', 'ekrani nerede', 'menude nerede', 'ayarlardan',
  'uygulama nasil', 'program nasil', 'bu program', 'sayfasi nerede', 'nereye tiklarim',
  'nasil giderim', 'nasil ayarlarim', 'nereye bakmaliyim',
]

/** Uygulama alanı kelimeleri (yalnızca bunlardan biri varsa yardım adayıdır). */
const UYGULAMA_SOZLERI = [
  'menu', 'ekran', 'sayfa', 'buton', 'dugme', 'sekme', 'panel', 'ayar', 'ayarlar', 'araclar', 'arac',
  'randevu', 'hasta portali', 'portal', 'mesaj', 'gelen belge', 'rapor', 'kaynak', 'el notu',
  'muayene', 'recete', 'onay', 'inceleme', 'asistan', 'uygulama', 'program', 'nabiz', 'mbys', 'epikriz',
]

/**
 * Klinik/karar sinyali: bu varsa yardım yoluna GİTME (klinik tur çalınmasın). NOT: bare "hasta" burada
 * YOK — "hasta portalı" gibi uygulama özellikleri hastayla ilgilidir ama yardım sorusudur; gerçek hasta
 * bağlamı `acikHasta` kapısıyla zaten korunur.
 */
const KLINIK_SINYALLER = [
  'mg', 'mg/kg', 'ml', 'doz', 'kac mg', 'kac ml', 'tani', 'ayirici tani', 'tedavi', 'kilavuz',
  'etkilesim', 'yan etki', 'kontrendikasyon', 'endikasyon', 'yas', 'kilo', 'ates',
  'tansiyon', 'lab', 'tahlil', 'persentil', 'asi takvimi', 'hangi antibiyotik', 'skor',
]

export type YardimNiyeti = 'yardim' | 'klinik' | 'belirsiz'

export interface NiyetGirdisi {
  mesaj: string
  /** Açık hasta dosyası var mı? Varsa yardıma gitme (klinik bağlam). */
  acikHasta?: boolean
}

function kelimeGecer(metin: string, kaliplar: string[]): boolean {
  const tokenlar = metin.split(' ')
  // Çok sözcüklü kalıp → alt dize; tek sözcük → token ÖN EKİ (Türkçe çekim ekleri: "muayeneyi" ⊃ "muayene").
  return kaliplar.some((k) => (k.includes(' ') ? metin.includes(k) : tokenlar.some((t) => t.startsWith(k))))
}

/**
 * Yönlendirme kararı. Yalnız YÜKSEK kesinlikte 'yardim' döner; aksi halde 'klinik' (güvenli) ya da
 * gerçekten iki anlamlıysa 'belirsiz'. Rota 'yardim' için `yardimCevapla`yı, diğerleri için mevcut
 * `ayseCevapla`yı çağırır.
 */
export function yardimNiyeti({ mesaj, acikHasta }: NiyetGirdisi): YardimNiyeti {
  const m = trKatla(mesaj)
  if (!m) return 'klinik'
  // Açık hasta ya da klinik sinyal → her zaman klinik.
  if (acikHasta) return 'klinik'
  const klinikVar = kelimeGecer(m, KLINIK_SINYALLER)
  const yardimIsareti = kelimeGecer(m, YARDIM_ISARETLERI)
  const uygulamaSozu = kelimeGecer(m, UYGULAMA_SOZLERI)

  // Net yardım: açık "nasıl/nerede" kalıbı + bir uygulama sözü + klinik sinyal yok.
  if (yardimIsareti && uygulamaSozu && !klinikVar) return 'yardim'
  // "nasıl/nerede" var ama uygulama sözü yok ve klinik de yok → belirsiz (hafif LLM için aday).
  if (yardimIsareti && !uygulamaSozu && !klinikVar) return 'belirsiz'
  return 'klinik'
}

/** `belirsiz` bandı için hafif LLM ayıklamasına değer mi? (İsteğe bağlı; sıcak yolda kapalı.) */
export function niyetBelirsizMi(n: YardimNiyeti): n is 'belirsiz' {
  return n === 'belirsiz'
}

// ---------------------------------------------------------------------------
// MALİ — Derya'nın "nasıl yapılır / nerede" niyeti (aynı disiplin, mali uygulama sözleri).
// ---------------------------------------------------------------------------

/**
 * Mali uygulama (UI) sözleri: yalnızca NAVİGASYON/ekran terimleri. Mevzuat/hesaplama terimleri (KDV
 * oranı, tutar) KASITLI dışarıda tutulur — onlar Derya'nın uzman cevabına (LLM) gitmeli, go-button'a değil.
 * Araç isimleri (bordro, masak, portal…) buradadır ama HESAP_SINYALI varsa yardım yoluna gitmez.
 */
const UYGULAMA_SOZLERI_MALI = [
  'menu', 'ekran', 'sayfa', 'buton', 'dugme', 'sekme', 'panel', 'ayar', 'ayarlar', 'araclar', 'arac',
  'musteri', 'mukellef', 'musteriler', 'portal', 'belge', 'arsiv', 'gorev', 'hatirlatma', 'rapor',
  'mutabakat', 'takvim', 'ekip', 'kullanici', 'baglanti', 'kimlik kasasi', 'gorusme', 'sohbet',
  'yazis', 'derya ile', 'uygulama', 'program', 'dosya', 'ingestion', 'inceleme', 'beyan takvimi',
  'bordro', 'masak', 'enflasyon', 'e-beyan', 'ebeyan', 'e-devlet', 'edevlet', 'kkeg', 'z raporu',
]

/**
 * Hesaplama/mevzuat sinyali: bu varsa yardım yoluna GİTME (Derya'nın uzman cevabı çalınmasın). Örn.
 * "bordro nasıl hesaplanır", "kdv oranı ne kadar" → LLM; "bordro nerede / nasıl açarım" → yardım.
 */
const HESAP_SINYALI = [
  'hesapla', 'hesaplanir', 'hesaplaniyor', 'oran', 'orani', 'tutar', 'tutari', 'ne kadar', 'kac tl',
  'kac para', 'yuzde', 'matrah', 'kac lira', 'faiz', 'ceza ne', 'vergi ne',
]

/**
 * Mali yardım niyeti. YÜKSEK kesinlik: açık "nasıl/nerede" kalıbı + bir mali uygulama sözü + hesap/mevzuat
 * sinyali YOK → 'yardim' (grounded KB cevabı + götür butonu). Aksi halde 'klinik' (= LLM/uzman/eylem yolu).
 * Doktor tarafındaki `acikHasta` kapısının mali karşılığı yok — mükellef seçili olması bir "nasıl yapılır"
 * sorusunu engellemez.
 */
export function maliYardimNiyeti({ mesaj }: { mesaj: string }): YardimNiyeti {
  const m = trKatla(mesaj)
  if (!m) return 'klinik'
  const hesapVar = kelimeGecer(m, HESAP_SINYALI)
  const yardimIsareti = kelimeGecer(m, YARDIM_ISARETLERI)
  const uygulamaSozu = kelimeGecer(m, UYGULAMA_SOZLERI_MALI)
  if (yardimIsareti && uygulamaSozu && !hesapVar) return 'yardim'
  if (yardimIsareti && !uygulamaSozu && !hesapVar) return 'belirsiz'
  return 'klinik'
}
