/** NOTYA-ACCOUNTING-01 — constants of the Paraşüt connect round trip (shared by baslat and donus). */
import { siteAdresi } from '@/lib/iletisim/otomatik/eposta/ayar'

export const PARASUT_CEREZI = 'notya_parasut_baglan'
export const PARASUT_CEREZ_YOLU = '/api/accounting/parasut'
/** Distinguishes this signed state from the Google/e-posta connect states (same signer, durum.ts). */
export const PARASUT_DURUM_TURU = 'parasut_ebelge'

export type ParasutSonucu = 'baglandi' | 'vazgecildi' | 'hata' | 'kapali'

/** Where the müşavir lands after connecting: Entegrasyonlar, whose Faturalama card reads `?parasut=`. */
export function entegrasyonlaraDonus(sonuc: ParasutSonucu): string {
  return `${siteAdresi()}/dashboard/doktor/entegrasyonlar?parasut=${sonuc}`
}
