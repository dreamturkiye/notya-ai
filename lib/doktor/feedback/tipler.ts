/**
 * DOKTOR-BETA-FEEDBACK-01 — ortak tipler.
 *
 * Beta test hekimlerinin (A / Ayşe panelindeki açık "Geri bildirim" eylemiyle) uygulama HAKKINDA
 * yazdığı kısa notu kaydeder + operatöre (Kaan) Telegram'a iletir. Mali "Derya ile Anlık Beta Feedback"
 * sisteminin (lib/mali/feedback) doktor-tarafı kardeşi: aynı sınıflandırıcı (feedbackSinifla) ve aynı
 * baglam sanitizer'ı (detayTemizle) yeniden kullanılır; AYNI Telegram botu paylaşılır (ürün etiketi
 * "DOKTOR"). TÜRKİYE (main) önce — ülke build'lerine (us/gb/ca/au/nz/uz) henüz taşınmaz. Pure.
 *
 * KVKK / PHI (kritik): bu tabloya ASLA hasta verisi yazılmaz — hasta adı, TC kimlik, klinik içerik,
 * SOAP metni veya muayene/seans bağlamından çekilen hiçbir şey. Yalnız: hekimin KENDİ açık geri bildirim
 * metni (ozet), ekran/rota, bir doktor kodu/id ve baglam_json içindeki enum/id'ler. Tetikleyici AÇIKTIR
 * (bilinçli "Geri bildirim" eylemi) — Ayşe klinik sohbeti ASLA pasif taranmaz.
 */

/** Geri bildirim türü — mali ile aynı enum (doktor_beta_feedback.tur CHECK ile birebir). */
export type FeedbackTur = 'hata' | 'oneri' | 'kafa_karisikligi' | 'pasif_sinyal' | 'diger'

export const FEEDBACK_TURLERI: readonly FeedbackTur[] = ['hata', 'oneri', 'kafa_karisikligi', 'pasif_sinyal', 'diger'] as const

export function feedbackTuruMu(x: unknown): x is FeedbackTur {
  return typeof x === 'string' && (FEEDBACK_TURLERI as readonly string[]).includes(x)
}

/**
 * baglam_json: YALNIZ tanımlayıcı / enum / kod / sayı. Hasta adı, TC kimlik, klinik içerik veya belge
 * içeriği ASLA buraya girmez (PHI/KVKK). Serbest metin yalnız hekimin kendi `ozet`'inde tutulur.
 */
export type FeedbackBaglam = Record<string, string | number | boolean>

/** Bir doktor feedback satırı oluşturmak için builder girdisi (yakala.ts). */
export interface FeedbackGirdisi {
  doktorId: string
  /** Hangi ekran/rota (ör. /dashboard/doktor/randevular). Hasta id'si İÇERMEZ (çağıran temizler). */
  ekran?: string | null
  kaynak?: string | null
  /** Hekimin branş slug'ı (ör. pediatri). Kimlik değil — bağlam. */
  brans?: string | null
  tur: FeedbackTur
  kritik?: boolean
  /** Hekimin KENDİ sözleri. Sistem buraya hasta kaydı EKLEMEZ (PHI/KVKK). */
  ozet?: string | null
  baglam?: Record<string, unknown>
  /** Dedup anahtarı (açık geri bildirim için genelde undefined). */
  dedupAnahtar?: string | null
}

/** doktor_beta_feedback'e yazılacak, temizlenmiş satır (yakala.ts çıktısı). */
export interface FeedbackSatiri {
  doktor_id: string
  ekran: string | null
  kaynak: string | null
  brans: string | null
  tur: FeedbackTur
  kritik: boolean
  ozet: string | null
  baglam_json: FeedbackBaglam
  dedup_anahtar: string | null
}

/** DB'den okunan satır (flush / telegram için). */
export interface DoktorBetaFeedback {
  id: string
  doktor_id: string
  ekran: string | null
  kaynak: string | null
  brans: string | null
  tur: FeedbackTur
  kritik: boolean
  ozet: string | null
  baglam_json: FeedbackBaglam
  gonderildi: boolean
  gonderim_denemesi: number
  son_hata: string | null
  dedup_anahtar: string | null
  created_at: string
}

/** Telegram'a kaç deneme sonra pes edilir (flush). */
export const MAKS_GONDERIM_DENEMESI = 5
