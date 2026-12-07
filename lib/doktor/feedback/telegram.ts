/**
 * DOKTOR-BETA-FEEDBACK-01 — Telegram gönderimi (OPERATÖRE / Kaan'a), ortak gönderici üzerinden.
 *
 * AYNI bot (TELEGRAM_BOT_TOKEN + TELEGRAM_FEEDBACK_CHAT_ID) mali geri bildirimiyle paylaşılır; doktor
 * mesajları ürün etiketi "DOKTOR" (kritikse "KRİTİK — DOKTOR") ile başlar, böylece Kaan aynı sohbette
 * doktor ile mali geri bildirimini ayırt eder. Mesaj yalnız satır alanlarından kurulur; DB'ye gitmez.
 *
 * PHI/KVKK: mesaj yalnız doktor_id, branş kodu, ekran/rota, hekimin kendi ozet'i ve baglam id'lerini
 * taşır — hasta verisi ASLA eklenmez.
 */
import { telegramGonderGenel, telegramMetniKurGenel, type TelegramSonuc } from '@/lib/feedback/telegram'
import type { DoktorBetaFeedback } from './tipler'

export type { TelegramSonuc }

const URUN_ETIKET = 'DOKTOR'

type DoktorMesaj = Pick<DoktorBetaFeedback,
  'doktor_id' | 'ekran' | 'kaynak' | 'brans' | 'tur' | 'kritik' | 'ozet' | 'baglam_json'>

function genele(f: DoktorMesaj) {
  return {
    urunEtiket: URUN_ETIKET,
    kritik: f.kritik,
    ekran: f.ekran,
    kaynak: f.kaynak,
    tur: f.tur,
    // Yalnız iç kod/ID ve branş kodu — hasta adı/kimlik YOK.
    satirlar: [
      { etiket: 'Doktor', deger: f.doktor_id },
      { etiket: 'Branş', deger: f.brans },
    ],
    ozet: f.ozet,
    baglam_json: f.baglam_json,
  }
}

/** Operatöre gidecek Türkçe mesajı kurar (pure, test edilebilir). İlk satır "DOKTOR" / "KRİTİK — DOKTOR". */
export function telegramMetniKur(f: DoktorMesaj): string {
  return telegramMetniKurGenel(genele(f))
}

/**
 * Telegram'a bir feedback satırını gönderir. Non-blocking kullanım çağırana aittir (void + catch).
 * Env eksikse { ok:false, atlandi:true }. Ağ/HTTP hatası → { ok:false, hata }.
 */
export async function telegramGonder(f: DoktorMesaj): Promise<TelegramSonuc> {
  return telegramGonderGenel(genele(f))
}
