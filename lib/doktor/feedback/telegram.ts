/**
 * DOKTOR-BETA-FEEDBACK-01 — Telegram gönderimi (OPERATÖRE / Kaan'a), ortak gönderici üzerinden.
 *
 * KENDİ botu ("Notyadoktorbot"): TELEGRAM_DOKTOR_BOT_TOKEN + TELEGRAM_DOKTOR_CHAT_ID. Mali botundan
 * (TELEGRAM_BOT_TOKEN + TELEGRAM_FEEDBACK_CHAT_ID) AYRIDIR — doktor hedefi tanımsızsa gönderim ATLANIR
 * (satır kuyrukta kalır) ve ASLA mali botuna/sohbetine düşülmez (cross-ürün fallback YOK). Doktor
 * mesajları ürün etiketi "Notya Doktor" (kritikse "KRİTİK — Notya Doktor") ile başlar. Mesaj yalnız satır
 * alanlarından kurulur; DB'ye gitmez.
 *
 * PHI/KVKK: mesaj yalnız doktor_id, branş kodu, ekran/rota, hekimin kendi ozet'i ve baglam id'lerini
 * taşır — hasta verisi ASLA eklenmez.
 */
import { telegramGonderGenel, telegramMetniKurGenel, type TelegramHedef, type TelegramSonuc } from '@/lib/feedback/telegram'
import type { DoktorBetaFeedback } from './tipler'

export type { TelegramSonuc }

const URUN_ETIKET = 'Notya Doktor'

/** Doktor'a özel Telegram hedefi (KENDİ botu). Mali env'e ASLA düşmez — izole. */
export function doktorTelegramHedefi(): TelegramHedef {
  return {
    token: process.env.TELEGRAM_DOKTOR_BOT_TOKEN,
    chatId: process.env.TELEGRAM_DOKTOR_CHAT_ID,
  }
}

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

/** Operatöre gidecek Türkçe mesajı kurar (pure, test edilebilir). İlk satır "Notya Doktor" / "KRİTİK — Notya Doktor". */
export function telegramMetniKur(f: DoktorMesaj): string {
  return telegramMetniKurGenel(genele(f))
}

/**
 * Telegram'a bir feedback satırını DOKTOR botuna gönderir. Non-blocking kullanım çağırana aittir
 * (void + catch). Doktor hedefi eksikse { ok:false, atlandi:true } — mali botuna ASLA düşülmez.
 * Ağ/HTTP hatası → { ok:false, hata }.
 */
export async function telegramGonder(f: DoktorMesaj): Promise<TelegramSonuc> {
  return telegramGonderGenel(genele(f), doktorTelegramHedefi())
}
