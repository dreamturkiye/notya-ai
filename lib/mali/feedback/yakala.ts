/**
 * MALI-BETA-FEEDBACK-01 — pure satır builder (KVKK sınırı burada uygulanır).
 *
 * `ozet` = müşavirin KENDİ sözleri (serbest metin) — olduğu gibi tutulur, yalnız kırpılır. Sistem
 * buraya hiçbir mükellef kaydı EKLEMEZ. `baglam_json` ise mali denetim-kaydı sanitizer'ından (aynı
 * YASAK_ANAHTAR + kısa-kod kuralı: sır/uzun metin hash'lenir, yalnız id/enum/kod/sayı kalır) geçirilir,
 * böylece dikkatsiz bir çağıran mükellef adını/VKN/tutarını bağlama sızdıramaz.
 *
 * Pure — next/server importu yok; yaz.ts bunu alıp DB'ye yazar.
 */
import { detayTemizle } from '@/lib/mali/musteri-dosyasi/denetimKaydi'
import { feedbackTuruMu, type FeedbackGirdisi, type FeedbackSatiri } from './tipler'

/** ozet üst sınırı — müşavirin cümlesi; devasa bir yapıştırmayı engeller. */
const OZET_MAKS = 2000

export function ozetKirp(ham: string | null | undefined): string | null {
  const s = (ham ?? '').trim()
  if (!s) return null
  return s.length > OZET_MAKS ? s.slice(0, OZET_MAKS) : s
}

/**
 * Girdiyi log-güvenli bir satıra çevirir. tur geçersizse 'diger'e düşer. baglam id/enum/kod/sayıya
 * sadeleştirilir (sır-şekilli ya da uzun değerler hash'lenir).
 */
export function feedbackSatiriKur(girdi: FeedbackGirdisi): FeedbackSatiri {
  return {
    musavir_id: girdi.musavirId,
    musteri_id: girdi.musteriId ?? null,
    ekran: (girdi.ekran ?? null) ? String(girdi.ekran).slice(0, 120) : null,
    kaynak: (girdi.kaynak ?? null) ? String(girdi.kaynak).slice(0, 60) : null,
    tur: feedbackTuruMu(girdi.tur) ? girdi.tur : 'diger',
    kritik: Boolean(girdi.kritik),
    ozet: ozetKirp(girdi.ozet),
    // KVKK: yalnız id/enum/kod/sayı; mükellef adı/VKN/tutar sanitizer tarafından hash'lenir/düşer.
    baglam_json: detayTemizle(girdi.baglam ?? {}),
    dedup_anahtar: (girdi.dedupAnahtar ?? null) ? String(girdi.dedupAnahtar).slice(0, 160) : null,
  }
}
