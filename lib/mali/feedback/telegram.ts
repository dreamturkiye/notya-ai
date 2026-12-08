/**
 * MALI-BETA-FEEDBACK-01 — Telegram gönderimi (OPERATÖRE / Kaan'a).
 *
 * NOTYA-FEEDBACK-TELEGRAM (2026-12-07): mesaj kurma + gönderme ortak göndericide (lib/feedback/telegram.ts).
 * Mali KENDİ botunu kullanır (TELEGRAM_BOT_TOKEN + TELEGRAM_FEEDBACK_CHAT_ID), doktor ayrı bir bottadır —
 * bu dosya yalnız mali alanlarını ortak şekle eşler ve mali hedefini (env) geçirir; ürün etiketi
 * "Notya Mali Beta" olduğundan çıktı birebir aynı kalır (ilk satır "Notya Mali Beta" /
 * "KRİTİK — Notya Mali Beta", "Müşavir: …", "Müşteri (kod/ID): …").
 *
 * KVKK (kritik): mesaj YALNIZCA feedback satırının alanlarından kurulur (ekran, tür, musavir_id,
 * musteri_id, müşavirin kendi ozet'i, baglam id'leri). Buradan DB'ye gidip bir mükellef kaydı ÇEKİLMEZ.
 * process.env.TELEGRAM_BOT_TOKEN veya TELEGRAM_FEEDBACK_CHAT_ID yoksa gönderim ATLANIR (satır kuyrukta
 * kalır — honest); doktor botuna ASLA düşülmez. Token hiçbir yere loglanmaz / yazılmaz.
 */
import { telegramGonderGenel, telegramMetniKurGenel, type TelegramHedef, type TelegramSonuc } from '@/lib/feedback/telegram'
import type { MaliBetaFeedback } from './tipler'

export type { TelegramSonuc }

const URUN_ETIKET = 'Notya Mali Beta'

/** Mali'ye özel Telegram hedefi (mali botu). Doktor env'e ASLA düşmez — izole. */
export function maliTelegramHedefi(): TelegramHedef {
  return {
    token: process.env.TELEGRAM_BOT_TOKEN,
    chatId: process.env.TELEGRAM_FEEDBACK_CHAT_ID,
  }
}

type MaliMesaj = Pick<MaliBetaFeedback,
  'musavir_id' | 'musteri_id' | 'ekran' | 'kaynak' | 'tur' | 'kritik' | 'ozet' | 'baglam_json'>

function genele(f: MaliMesaj) {
  return {
    urunEtiket: URUN_ETIKET,
    kritik: f.kritik,
    ekran: f.ekran,
    kaynak: f.kaynak,
    tur: f.tur,
    // Yalnız iç kod/ID — mükellef adı/VKN/tutar YOK.
    satirlar: [
      { etiket: 'Müşavir', deger: f.musavir_id },
      { etiket: 'Müşteri (kod/ID)', deger: f.musteri_id },
    ],
    ozet: f.ozet,
    baglam_json: f.baglam_json,
  }
}

/** Operatöre gidecek Türkçe mesajı kurar (pure, test edilebilir). Satır alanlarından; DB'ye gitmez. */
export function telegramMetniKur(f: MaliMesaj): string {
  return telegramMetniKurGenel(genele(f))
}

/**
 * Telegram'a bir feedback satırını gönderir. Non-blocking kullanım çağırana aittir (void + catch).
 * Env eksikse { ok:false, atlandi:true }. Ağ/HTTP hatası → { ok:false, hata }.
 */
export async function telegramGonder(f: MaliMesaj): Promise<TelegramSonuc> {
  return telegramGonderGenel(genele(f), maliTelegramHedefi())
}
