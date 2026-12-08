/**
 * MALI-BETA-FEEDBACK-01 — niyet.ts tarzı ucuz, deterministik geri bildirim sınıflandırıcı.
 *
 * Ağır LLM YOK (jeton ekonomisi + mali-chat zaten tek LLM çağrısı yapıyor; bu onun yanında ÇALIŞMAZ,
 * ona EK çağrı eklemez). Saniyenin altında anahtar kelime sezgisi. YÜKSEK KESİNLİK: normal bir mevzuat
 * sorusu ya da bir eylem komutu ("KDV beyannamesi hazırla") geri bildirim SAYILMAMALI — yalnız müşavir
 * uygulama HAKKINDA bir sorun/öneri/kafa karışıklığı dile getirdiğinde `feedback: true` döner.
 *
 * Türkçe çekim eklerine dayanıklı olmak için katlama + token ön-eki eşleşmesi (niyet.ts deseni).
 */
import type { FeedbackSinif, FeedbackTur } from './tipler'

/** Küçük harf + Türkçe aksan sadeleştirme (niyet.ts'teki trKatla ile aynı ruh; burada self-contained). */
export function katla(s: string): string {
  return (s || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i').replace(/İ/g, 'i')
    .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function gecer(metin: string, kaliplar: string[]): boolean {
  const tokenlar = metin.split(' ')
  return kaliplar.some((k) => (k.includes(' ') ? metin.includes(k) : tokenlar.some((t) => t.startsWith(k))))
}

/** HATA sinyalleri — bir şey bozuk / çalışmıyor / yanlış. */
const HATA_ISARETLERI = [
  // NOT: 'bug' KALDIRILDI (Kaan, 2026-12-08) — token-öneki eşleşmesi "bugün" ile çakışıyordu ("bugün randevu
  // var mı" yanlışlıkla geri bildirim sayılıyordu). Türkçe'de hata için 'hata/bozuk/çalışmıyor/sorun var' yeterli.
  'hata', 'calismiyor', 'calismadi', 'acilmiyor', 'acilmadi', 'yuklenmiyor', 'yuklenmedi',
  'kayboldu', 'kayit gitti', 'veri gitti', 'silindi', 'bos ekran', 'bos geliyor', 'beyaz ekran',
  'cokuyor', 'coktu', 'donuyor', 'dondu', 'takildi', 'takiliyor', 'patladi', 'kilitlendi',
  'yanlis hesapladi', 'yanlis hesap', 'yanlis tutar', 'yanlis kdv', 'yanlis vergi', 'yanlis cikti',
  'hatali hesap', 'eksik geldi', 'eksik cikti', 'gelmiyor', 'gorunmuyor', 'kaydetmiyor', 'kaydolmuyor',
  'gondermiyor', 'guncellemiyor', 'duzgun degil', 'bozuk', 'sorun var', 'problem var', 'olmadi',
]

/** ÖNERİ sinyalleri — keşke / olsa / ekleyin + uygulama/arayüz geliştirme dileği ("… daha detaylı olmalı"). */
const ONERI_ISARETLERI = [
  // NOT: bare 'oneri' BİLİNÇLİ olarak yok — klinik "ne önerirsin / önerir misin" bir İSTEKTİR, geri
  // bildirim değil. Yalnız kullanıcının KENDİ önerisini veren isim/ifade kalıpları: 'önerim', 'bir öneri'.
  'onerim', 'bir oneri', 'oneri olarak', 'su oneri', 'keske', 'olsa', 'olsaydi', 'ekleyin', 'ekleseniz', 'eklense', 'ekler misiniz',
  'yapsaniz', 'yapsak', 'yapilabilir mi', 'olabilir mi', 'ozellik', 'istek', 'rica etsem',
  'guzel olurdu', 'iyi olurdu', 'sart olsa', 'ihtiyacim var', 'eksikligi', 'imkani olsa', 'secenek olsa',
  // NOTYA-ASISTAN-GERI-01: yaygın uygulama/arayüz geri bildirimi kalıpları (çekim eklerine dayanıklı
  // kısa kökler + çok-sözcüklü ifadeler). "bu sayfadaki X bölüm daha detaylı olmalı" gibi dilekler yakalanır.
  // Çok-sözcüklü ifadeler (klinik dikteyle karışmasın diye bilinçli olarak bare "olmalı" EKLENMEZ).
  'daha detayli', 'detayli olmali', 'detayli olsa', 'daha kapsamli', 'daha ayrintili', 'ayrintili olmali',
  'daha iyi olmali', 'daha iyi olsa', 'daha anlasilir', 'daha kullanisli', 'daha pratik olsa',
  'kolaylastir', 'sadelestir',
  // NOTYA-AYSE-SES-GERI-01 (Kaan VOICE-LOCK GO 2026-12-08): görünüm/arayüz dileği kalıpları — "soldaki
  // menüler/simgeler daha iyi görünsün" gibi bir UI geri bildirimi (öneri) yakalanmalı; çok-sözcüklü +
  // uygulama-yüzeyine özgü kökler (klinik diktede geçmeyen: simge/ikon). "daha iyi gorun" → görünsün/görünmeli.
  'daha iyi gorun', 'daha guzel gorun', 'daha iyi gozuk', 'daha guzel gozuk', 'daha iyi dursun', 'daha sade gorun',
  'simge', 'simgeler', 'ikon', 'gorunum daha', 'tasarim daha', 'arayuz daha',
  // Uygulama yüzeyine açık gönderme (hekim/müşavir hastasından/mükellefinden değil, EKRANDAN söz eder).
  'bu sayfa', 'bu ekran', 'bu bolum', 'su sayfa', 'su ekran', 'su bolum', 'bu kisim', 'bu buton', 'butonu',
  'sol menu', 'soldaki menu', 'ust serit', 'kenar cubugu',
]

/** KAFA KARIŞIKLIĞI sinyalleri — anlamadım / karıştı / nerede. */
const KAFA_ISARETLERI = [
  'anlamadim', 'anlayamadim', 'karisik', 'karisti', 'kafam karisti', 'kafa karisikligi',
  'cozemedim', 'bulamiyorum', 'bulamadim', 'anlasilmiyor', 'net degil', 'kafama takildi',
  'nasil yani', 'ne demek', 'anlamadim ki',
]

/** Genel şikâyet/memnuniyetsizlik (tür ayrışmazsa 'diger' feedback). */
const GENEL_SIKAYET = [
  'kotu', 'berbat', 'zor', 'zorlaniyorum', 'begenmedim', 'memnun degilim', 'rahatsiz', 'sinir oldum',
  'neden boyle', 'neden oyle', 'bu ne', 'yavas', 'cok yavas',
]

/** KRİTİKLİK — veri kaybı / yanlış hesap-tutar-KDV-vergi / çökme-boş ekran / kayıp veri. */
const KRITIK_ISARETLERI = [
  'veri gitti', 'veri kayboldu', 'kayit gitti', 'kayboldu', 'silindi', 'veri kaybi', 'kayip veri',
  'eksik veri', 'yanlis hesap', 'yanlis hesapladi', 'yanlis tutar', 'yanlis kdv', 'yanlis vergi',
  'hatali hesap', 'hatali tutar', 'cokuyor', 'coktu', 'bos ekran', 'beyaz ekran', 'patladi',
  'tutmuyor', 'rakam yanlis', 'bakiye yanlis',
]

/**
 * Mesajın geri bildirim olup olmadığını ve türü/kritikliğini belirler. feedback=false ise çağıran
 * hiçbir şey kaydetmez. Eylem komutları ("... hazırla/oluştur/gönder") ve saf mevzuat soruları
 * geri bildirim DEĞİLDİR; yalnız sorun/öneri/kafa işareti varsa feedback=true.
 */
export function feedbackSinifla(ham: string): FeedbackSinif {
  const yok: FeedbackSinif = { feedback: false, tur: 'diger', kritik: false }
  if (!ham || typeof ham !== 'string') return yok
  const m = katla(ham)
  if (m.length < 3) return yok

  const hata = gecer(m, HATA_ISARETLERI)
  const oneri = gecer(m, ONERI_ISARETLERI)
  const kafa = gecer(m, KAFA_ISARETLERI)
  const genel = gecer(m, GENEL_SIKAYET)

  if (!hata && !oneri && !kafa && !genel) return yok

  // Tür önceliği: hata > kafa karışıklığı > öneri > diğer (hata en kritik sinyal).
  let tur: FeedbackTur = 'diger'
  if (hata) tur = 'hata'
  else if (kafa) tur = 'kafa_karisikligi'
  else if (oneri) tur = 'oneri'

  const kritik = gecer(m, KRITIK_ISARETLERI)
  return { feedback: true, tur, kritik }
}

/** Pasif sinyaller her zaman 'pasif_sinyal' türündedir; kritiklik çağıran tarafından verilir. */
export function pasifKritikMi(detay: { yanlisHesap?: boolean; veriKaybi?: boolean }): boolean {
  return Boolean(detay.yanlisHesap || detay.veriKaybi)
}
