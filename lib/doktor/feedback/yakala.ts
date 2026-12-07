/**
 * DOKTOR-BETA-FEEDBACK-01 — pure satır builder (PHI/KVKK sınırı burada uygulanır).
 *
 * `ozet` = hekimin KENDİ sözleri (serbest metin) — olduğu gibi tutulur, yalnız kırpılır. Sistem buraya
 * hiçbir hasta kaydı EKLEMEZ. `baglam_json` mali denetim-kaydı sanitizer'ından (detayTemizle: aynı
 * YASAK_ANAHTAR + kısa-kod kuralı — sır/uzun metin hash'lenir, yalnız id/enum/kod/sayı kalır) geçirilir,
 * böylece dikkatsiz bir çağıran bir hasta adını/kimliğini bağlama sızdıramaz.
 *
 * `ekran` yalnız rotadır; içinde hasta uuid'si geçerse maskelenir (hasta sayfası /hastalar/<uuid> →
 * "/hastalar/:id") — ekran bir hastayı tanımlamamalı.
 *
 * Pure — next/server importu yok; yaz.ts bunu alıp DB'ye yazar. ozetKirp mali yakala'dan yeniden kullanılır.
 */
import { detayTemizle } from '@/lib/mali/musteri-dosyasi/denetimKaydi'
import { ozetKirp } from '@/lib/mali/feedback/yakala'
import { feedbackTuruMu, type FeedbackGirdisi, type FeedbackSatiri } from './tipler'

export { ozetKirp }

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi

/** Rotadaki her uuid'i ":id" ile değiştirir — ekran asla bir hastayı tanımlamasın (PHI). */
export function ekranMaskele(ham: string | null | undefined): string | null {
  const s = (ham ?? '').trim()
  if (!s) return null
  return s.replace(UUID, ':id').slice(0, 120)
}

/**
 * Girdiyi log-güvenli bir satıra çevirir. tur geçersizse 'diger'e düşer. baglam id/enum/kod/sayıya
 * sadeleştirilir (sır-şekilli ya da uzun değerler hash'lenir). Ekrandaki uuid'ler maskelenir.
 */
export function feedbackSatiriKur(girdi: FeedbackGirdisi): FeedbackSatiri {
  return {
    doktor_id: girdi.doktorId,
    ekran: ekranMaskele(girdi.ekran),
    kaynak: (girdi.kaynak ?? null) ? String(girdi.kaynak).slice(0, 60) : null,
    brans: (girdi.brans ?? null) ? String(girdi.brans).slice(0, 60) : null,
    tur: feedbackTuruMu(girdi.tur) ? girdi.tur : 'diger',
    kritik: Boolean(girdi.kritik),
    ozet: ozetKirp(girdi.ozet),
    // PHI/KVKK: yalnız id/enum/kod/sayı; hasta adı/kimlik sanitizer tarafından hash'lenir/düşer.
    baglam_json: detayTemizle(girdi.baglam ?? {}),
    dedup_anahtar: (girdi.dedupAnahtar ?? null) ? String(girdi.dedupAnahtar).slice(0, 160) : null,
  }
}
