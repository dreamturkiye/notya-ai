/**
 * MALI-BETA-FEEDBACK-01 — ortak tipler.
 *
 * "Derya ile Anlık Beta Feedback" sistemi: beta müşavirlerinin geri bildirimini (hata/öneri/kafa
 * karışıklığı) ve pasif sinyalleri (sık düzeltilen hesap kodu, tıkanan taslak) kaydeder + operatöre
 * (Kaan) Telegram'a iletir. TÜRKİYE-ONLY (mali vertical). Pure — next/server importu yok.
 */

/** Geri bildirim türü (mali_beta_feedback.tur CHECK ile birebir). */
export type FeedbackTur = 'hata' | 'oneri' | 'kafa_karisikligi' | 'pasif_sinyal' | 'diger'

export const FEEDBACK_TURLERI: readonly FeedbackTur[] = ['hata', 'oneri', 'kafa_karisikligi', 'pasif_sinyal', 'diger'] as const

export function feedbackTuruMu(x: unknown): x is FeedbackTur {
  return typeof x === 'string' && (FEEDBACK_TURLERI as readonly string[]).includes(x)
}

/**
 * baglam_json: YALNIZ tanımlayıcı / enum / kod / sayı. Mükellef adı, VKN/TCKN, tutar veya belge
 * içeriği ASLA buraya girmez (KVKK). Serbest metin yalnız müşavirin kendi `ozet`'inde tutulur.
 */
export type FeedbackBaglam = Record<string, string | number | boolean>

/** Sınıflandırma çıktısı (siniflandir.ts). */
export interface FeedbackSinif {
  /** Mesaj geri bildirim mi? */
  feedback: boolean
  tur: FeedbackTur
  kritik: boolean
}

/** Bir feedback satırı oluşturmak için builder girdisi (yakala.ts). */
export interface FeedbackGirdisi {
  musavirId: string
  musteriId?: string | null
  ekran?: string | null
  kaynak?: string | null
  tur: FeedbackTur
  kritik?: boolean
  /** Müşavirin KENDİ sözleri. Sistem buraya mükellef kaydı EKLEMEZ (KVKK). */
  ozet?: string | null
  baglam?: Record<string, unknown>
  /** Pasif sinyal dedup anahtarı (manuel/derya için undefined). */
  dedupAnahtar?: string | null
}

/** mali_beta_feedback'e yazılacak, temizlenmiş satır (yakala.ts çıktısı). */
export interface FeedbackSatiri {
  musavir_id: string
  musteri_id: string | null
  ekran: string | null
  kaynak: string | null
  tur: FeedbackTur
  kritik: boolean
  ozet: string | null
  baglam_json: FeedbackBaglam
  dedup_anahtar: string | null
}

/** DB'den okunan satır (flush / telegram için). */
export interface MaliBetaFeedback {
  id: string
  musavir_id: string
  musteri_id: string | null
  ekran: string | null
  kaynak: string | null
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
