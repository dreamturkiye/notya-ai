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
import { telegramGonderGenel, telegramMetniKurGenel, type GenelMesajGirdisi, type TelegramHedef, type TelegramSonuc } from '@/lib/feedback/telegram'
import type { DoktorBetaFeedback } from './tipler'

export type { TelegramSonuc }

/** Doktor'a özel Telegram hedefi (KENDİ botu). Mali env'e ASLA düşmez — izole. */
export function doktorTelegramHedefi(): TelegramHedef {
  return {
    token: process.env.TELEGRAM_DOKTOR_BOT_TOKEN,
    chatId: process.env.TELEGRAM_DOKTOR_CHAT_ID,
  }
}

type DoktorMesaj = Pick<DoktorBetaFeedback,
  'doktor_id' | 'ekran' | 'kaynak' | 'brans' | 'tur' | 'kritik' | 'ozet' | 'baglam_json'> & { created_at?: string | null }

/** NOTYA-FEEDBACK-TELEGRAM-GORUNUM-01: testçi adı (service-role ile çözülür) + created_at send-path'ten geçer. */
export interface TelegramEk { ad?: string | null; createdAt?: string | null }

function genele(f: DoktorMesaj, ek?: TelegramEk): GenelMesajGirdisi {
  return {
    urun: 'doktor',
    kritik: f.kritik,
    ekran: f.ekran,
    kaynak: f.kaynak,
    tur: f.tur,
    ozet: f.ozet,
    ad: ek?.ad ?? null,
    kimlikId: f.doktor_id,
    brans: f.brans,
    createdAt: ek?.createdAt ?? f.created_at ?? null,
  }
}

/** Operatöre gidecek HTML mesajı kurar (pure, test edilebilir). Başlık "🩺 Notya Doktor · Geri Bildirim". */
export function telegramMetniKur(f: DoktorMesaj, ek?: TelegramEk): string {
  return telegramMetniKurGenel(genele(f, ek))
}

/**
 * Telegram'a bir feedback satırını DOKTOR botuna gönderir (HTML). Doktor hedefi eksikse { ok:false, atlandi:true }
 * — mali botuna ASLA düşülmez. `ek` testçi adı + created_at taşır (opsiyonel).
 */
export async function telegramGonder(f: DoktorMesaj, ek?: TelegramEk): Promise<TelegramSonuc> {
  return telegramGonderGenel(genele(f, ek), doktorTelegramHedefi())
}
