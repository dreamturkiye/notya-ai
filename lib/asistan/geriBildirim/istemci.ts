/**
 * NOTYA-ASISTAN-GERI-01 (Kaan, 2026-12-08) — konuşma içi otomatik geri bildirim: istemci yardımcıları.
 *
 * Kilitli ses/yazı motoruna (ses-kilit) DOKUNMADAN onayı ("Not aldım. Teşekkür ederim.") kilitsiz UI
 * bileşenlerinde gösterebilmek ve ses ifadelerini kilitsiz bir sunucu ucuna iletebilmek için ince sarmalar.
 *
 * `geriBildirimMi` — sunucuyla AYNI pure sınıflandırıcıyı (feedbackSinifla) çalıştırır; böylece istemci
 * onayı ile sunucu yazımı daima aynı kararı verir. Yalnız okuma/karar; yan etki yok.
 *
 * PHI/KVKK: yalnız kullanıcının asistana SÖYLEDİĞİ ifadeye bakar (asistanın zaten gösterdiği baloncuk);
 * yeni dinleme eklemez, hasta/müvekkil konuşmasını taramaz.
 */
import { feedbackSinifla } from '@/lib/mali/feedback/siniflandir'

export { GERI_BILDIRIM_ACK } from './sabit'

/** Bir kullanıcı ifadesi uygulama geri bildirimi mi? (onay bu true iken gösterilir, sunucuyla aynı karar) */
export function geriBildirimMi(metin: string | null | undefined): boolean {
  if (!metin || typeof metin !== 'string') return false
  return feedbackSinifla(metin).feedback
}

/**
 * Bir SES ifadesini kilitsiz gözlem ucuna iletir (yazım + Telegram orada, sunucuda yapılır). Fire-and-forget:
 * asla throw etmez, konuşmayı asla bloklamaz. Yazılı yüzeyler sunucu rotalarında (chat / mali-chat) zaten
 * gözlendiği için POST etmez — yalnız onay gösterir (çift yazımı önler).
 *
 * `gonder` çağıranın auth'lu fetch'idir (doktor: doktorFetch; mali: token-bağlı fetch).
 */
export async function geriBildirimSesIlet(
  gonder: (url: string, init: RequestInit) => Promise<Response>,
  url: string,
  govde: Record<string, unknown>,
): Promise<void> {
  try {
    await gonder(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(govde),
    })
  } catch {
    /* en iyi gayret — konuşmayı asla etkileme */
  }
}
