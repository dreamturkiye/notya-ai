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
import { telegramGonderGenel, telegramMetniKurGenel, type GenelMesajGirdisi, type TelegramHedef, type TelegramSonuc } from '@/lib/feedback/telegram'
import type { MaliBetaFeedback } from './tipler'

export type { TelegramSonuc }

/** Mali'ye özel Telegram hedefi (mali botu). Doktor env'e ASLA düşmez — izole. */
export function maliTelegramHedefi(): TelegramHedef {
  return {
    token: process.env.TELEGRAM_BOT_TOKEN,
    chatId: process.env.TELEGRAM_FEEDBACK_CHAT_ID,
  }
}

type MaliMesaj = Pick<MaliBetaFeedback,
  'musavir_id' | 'musteri_id' | 'ekran' | 'kaynak' | 'tur' | 'kritik' | 'ozet' | 'baglam_json'> & { created_at?: string | null }

/** NOTYA-FEEDBACK-TELEGRAM-GORUNUM-01: testçi (müşavir) adı + created_at send-path'ten geçer. */
export interface TelegramEk { ad?: string | null; createdAt?: string | null }

function genele(f: MaliMesaj, ek?: TelegramEk): GenelMesajGirdisi {
  return {
    urun: 'mali',
    kritik: f.kritik,
    ekran: f.ekran,
    kaynak: f.kaynak,
    tur: f.tur,
    ozet: f.ozet,
    ad: ek?.ad ?? null,
    kimlikId: f.musavir_id,
    brans: null, // mali'de branş yok (mükellef verisi ASLA eklenmez)
    createdAt: ek?.createdAt ?? f.created_at ?? null,
  }
}

/** Operatöre gidecek HTML mesajı kurar (pure, test edilebilir). Başlık "📊 Notya Mali · Geri Bildirim". */
export function telegramMetniKur(f: MaliMesaj, ek?: TelegramEk): string {
  return telegramMetniKurGenel(genele(f, ek))
}

/**
 * Telegram'a bir feedback satırını MALI botuna gönderir (HTML). Env eksikse { ok:false, atlandi:true };
 * doktor botuna ASLA düşülmez. `ek` testçi adı + created_at taşır (opsiyonel).
 */
export async function telegramGonder(f: MaliMesaj, ek?: TelegramEk): Promise<TelegramSonuc> {
  return telegramGonderGenel(genele(f, ek), maliTelegramHedefi())
}
