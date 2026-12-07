/**
 * MALI-BETA-FEEDBACK-01 — Telegram gönderimi (OPERATÖRE / Kaan'a).
 *
 * Sunucu tarafı HTTPS POST → https://api.telegram.org/bot<TOKEN>/sendMessage, chat_id =
 * TELEGRAM_FEEDBACK_CHAT_ID. Mesaj operatör-facing (Kaan okur) olduğundan düz Türkçe olabilir.
 *
 * KVKK (kritik): mesaj YALNIZCA feedback satırının alanlarından kurulur (ekran, tür, musavir_id,
 * musteri_id, müşavirin kendi ozet'i, baglam id'leri). Buradan DB'ye gidip bir mükellef kaydı
 * ÇEKİLMEZ — müşteri yalnız iç id/kod ile anılır. Müşavirin kendi cümlesi (ozet) içinde bir mükellef
 * adı geçerse bu müşavirin kendi sözüdür ve güvenilir biçimde ayıklanamaz (kabul edilebilir); ama
 * SİSTEM asla mükellef verisi eklemez.
 *
 * process.env.TELEGRAM_BOT_TOKEN veya TELEGRAM_FEEDBACK_CHAT_ID yoksa gönderim ATLANIR (satır yine
 * kuyrukta kalır — honest). Token hiçbir yere loglanmaz / yazılmaz.
 */
import type { FeedbackTur, MaliBetaFeedback } from './tipler'

const TUR_ETIKET: Record<FeedbackTur, string> = {
  hata: 'Hata',
  oneri: 'Öneri',
  kafa_karisikligi: 'Kafa karışıklığı',
  pasif_sinyal: 'Pasif sinyal',
  diger: 'Diğer',
}

export interface TelegramSonuc {
  ok: boolean
  /** Env eksik → gönderim atlandı (hata değil; satır kuyrukta kalır). */
  atlandi?: boolean
  hata?: string
}

/**
 * Operatöre gidecek Türkçe mesajı kurar (pure, test edilebilir). Satır alanlarından; DB'ye gitmez.
 */
export function telegramMetniKur(f: Pick<MaliBetaFeedback,
  'musavir_id' | 'musteri_id' | 'ekran' | 'kaynak' | 'tur' | 'kritik' | 'ozet' | 'baglam_json'>): string {
  const satirlar: string[] = []
  satirlar.push(f.kritik ? 'KRİTİK — Notya Mali Beta' : 'Notya Mali Beta')
  satirlar.push(`Ekran: ${f.ekran || '-'}${f.kaynak ? ` (${f.kaynak})` : ''}`)
  satirlar.push(`Tür: ${TUR_ETIKET[f.tur] ?? f.tur}`)
  // Yalnız iç kod/ID — mükellef adı/VKN/tutar YOK.
  satirlar.push(`Müşavir: ${f.musavir_id}`)
  if (f.musteri_id) satirlar.push(`Müşteri (kod/ID): ${f.musteri_id}`)
  if (f.ozet) {
    satirlar.push('')
    satirlar.push(`Geri bildirim: ${f.ozet}`)
  }
  const baglamKeys = Object.keys(f.baglam_json || {})
  if (baglamKeys.length) {
    satirlar.push('')
    satirlar.push(`Bağlam: ${baglamKeys.map((k) => `${k}=${String((f.baglam_json as Record<string, unknown>)[k])}`).join(', ')}`)
  }
  return satirlar.join('\n')
}

/**
 * Telegram'a bir feedback satırını gönderir. Non-blocking kullanım çağırana aittir (void + catch).
 * Env eksikse { ok:false, atlandi:true }. Ağ/HTTP hatası → { ok:false, hata }.
 */
export async function telegramGonder(f: Pick<MaliBetaFeedback,
  'musavir_id' | 'musteri_id' | 'ekran' | 'kaynak' | 'tur' | 'kritik' | 'ozet' | 'baglam_json'>): Promise<TelegramSonuc> {
  const token = process.env.TELEGRAM_BOT_TOKEN
  const chatId = process.env.TELEGRAM_FEEDBACK_CHAT_ID
  if (!token || !chatId) return { ok: false, atlandi: true, hata: 'TELEGRAM_BOT_TOKEN/TELEGRAM_FEEDBACK_CHAT_ID tanımlı değil' }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: telegramMetniKur(f), disable_web_page_preview: true }),
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    })
    if (!res.ok) {
      // Telegram hata gövdesi token içermez; description/kod güvenle saklanabilir.
      let aciklama = `HTTP ${res.status}`
      try {
        const j = await res.json() as { description?: string }
        if (j?.description) aciklama = `${res.status}: ${j.description}`
      } catch { /* gövde okunamadı */ }
      return { ok: false, hata: aciklama }
    }
    return { ok: true }
  } catch (e) {
    return { ok: false, hata: e instanceof Error ? e.message : 'bilinmeyen ağ hatası' }
  }
}
