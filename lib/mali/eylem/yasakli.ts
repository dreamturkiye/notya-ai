/**
 * MALI-DERYA-EYLEM-01 — T3: bu yoldan ASLA. Mali analog of core/eylemler/yasakli.ts.
 *
 * Derya bir TASLAK hazırlar ve ilgili ekrana yönlendirir; aşağıdaki işleri sohbetten ASLA
 * çalıştırmaz. Hukuken bağlayıcı GÖNDERİM/İMZA, resmî bildirim ve geri alınamaz silmeler
 * müşavirin kendi ekranındaki eylemidir. Bir eylem anahtarının bu listede olması, onun
 * `lib/mali/eylem/kayit.ts` kayıt defterine girmesini imkânsız kılar (modül yüklenirken fırlar).
 */

/** Gönderen / imzalayan / resmî bildirim yapan / silen — kayıt defterinden MUTLAK dışlanır. */
export const T3_ANAHTARLAR: readonly string[] = [
  'beyan_gonder', // e-Beyanname / KDV / Muhtasar / Geçici gönderimi — GİB'e iletim
  'beyanname_gonder',
  'bildirim_gonder', // MASAK / Ba-Bs / resmî bildirim iletimi
  'masak_bildirimi_gonder',
  'e_imza_at',
  'e_fatura_gonder',
  'sgk_bildirim_gonder',
  'odeme_yap',
  'tahakkuk_ode',
  'musteri_sil', // geri alınamaz silme — pasifleştirme bile ekranda müşavirin
  'belge_sil',
  'kayit_sil',
  'portal_disa_aktar', // mükellef verisini sistemden dışarı çıkarma
] as const

const T3 = new Set(T3_ANAHTARLAR)

export function t3Mi(anahtar: string): boolean {
  return T3.has(String(anahtar || ''))
}
