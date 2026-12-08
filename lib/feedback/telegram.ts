/**
 * NOTYA-FEEDBACK-TELEGRAM — ürün-bağımsız beta geri bildirim Telegram göndericisi (OPERATÖRE / Kaan'a).
 *
 * Hem Notya Mali (lib/mali/feedback/telegram.ts) hem Notya Doktor (lib/doktor/feedback/telegram.ts) bu
 * tek göndericiyi kullanır. Bot token + chat id artık PARAMETRE olarak geçirilir (`TelegramHedef`); her
 * ürün KENDİ env değerlerini verir — mali: TELEGRAM_BOT_TOKEN + TELEGRAM_FEEDBACK_CHAT_ID; doktor:
 * TELEGRAM_DOKTOR_BOT_TOKEN + TELEGRAM_DOKTOR_CHAT_ID (ayrı bot "Notyadoktorbot"). Ürünler ayrıca mesajın
 * İLK satırındaki `urunEtiket` ile ayrışır ("Notya Doktor" / "KRİTİK — Notya Doktor" ve "Notya Mali Beta" /
 * "KRİTİK — Notya Mali Beta"). ÜRÜNLER İZOLEDİR: bir ürünün hedefi (token/chat id) tanımsızsa gönderim
 * ATLANIR — ASLA diğer ürünün botuna/sohbetine düşülmez (cross-ürün fallback YOK).
 *
 * Sunucu tarafı HTTPS POST → https://api.telegram.org/bot<TOKEN>/sendMessage. Mesaj operatör-facing
 * (Kaan okur) olduğundan düz Türkçe olabilir.
 *
 * KVKK (kritik): mesaj YALNIZCA çağıranın verdiği alanlardan (urunEtiket, ekran, tür, kimlik satırları,
 * kullanıcının kendi ozet'i, baglam id'leri) kurulur. Buradan DB'ye gidip bir hasta/mükellef kaydı
 * ÇEKİLMEZ. Token hiçbir yere loglanmaz / yazılmaz. Hedef yoksa gönderim ATLANIR (satır kuyrukta kalır).
 */

/** Beş ürün-nötr geri bildirim türü (hem mali hem doktor tabloları aynı enum'u kullanır). */
const TUR_ETIKET: Record<string, string> = {
  hata: 'Hata',
  oneri: 'Öneri',
  kafa_karisikligi: 'Kafa karışıklığı',
  pasif_sinyal: 'Pasif sinyal',
  diger: 'Diğer',
}

export interface TelegramSonuc {
  ok: boolean
  /** Hedef (token/chat id) eksik → gönderim atlandı (hata değil; satır kuyrukta kalır). */
  atlandi?: boolean
  hata?: string
}

/**
 * Ürüne özel gönderim hedefi: bot token + chat id. Her ürün KENDİ env değerlerini verir; böylece
 * ürünler izole kalır (bir ürünün hedefi eksikse diğerinin botuna ASLA düşülmez).
 */
export interface TelegramHedef {
  /** Ürüne özel bot token (mali: TELEGRAM_BOT_TOKEN, doktor: TELEGRAM_DOKTOR_BOT_TOKEN). */
  token: string | null | undefined
  /** Ürüne özel chat id (mali: TELEGRAM_FEEDBACK_CHAT_ID, doktor: TELEGRAM_DOKTOR_CHAT_ID). */
  chatId: string | null | undefined
}

/** Kimlik/bağlam satırı: etiket + değer (ör. { etiket: 'Doktor', deger: '<uuid>' }). Değer boşsa atlanır. */
export interface KimlikSatiri {
  etiket: string
  deger: string | null | undefined
}

export interface GenelMesajGirdisi {
  /** İlk satır (ürün): "DOKTOR" / "Notya Mali Beta". kritik=true iken başına "KRİTİK — " eklenir. */
  urunEtiket: string
  kritik: boolean
  ekran: string | null
  kaynak: string | null
  tur: string
  /** Sırayla yazılacak kimlik/bağlam satırları (kullanıcı id'si, müşteri/branş kodu…). Yalnız iç id/kod. */
  satirlar: KimlikSatiri[]
  /** Kullanıcının KENDİ sözleri (serbest metin). Sistem buraya hasta/mükellef kaydı EKLEMEZ. */
  ozet: string | null
  baglam_json: Record<string, string | number | boolean>
}

/**
 * Operatöre gidecek Türkçe mesajı kurar (pure, test edilebilir). Yalnız girdiden; DB'ye gitmez.
 * İlk satır her zaman ürün etiketidir (kritikse "KRİTİK — " ön ekiyle).
 */
export function telegramMetniKurGenel(g: GenelMesajGirdisi): string {
  const satirlar: string[] = []
  satirlar.push(g.kritik ? `KRİTİK — ${g.urunEtiket}` : g.urunEtiket)
  satirlar.push(`Ekran: ${g.ekran || '-'}${g.kaynak ? ` (${g.kaynak})` : ''}`)
  satirlar.push(`Tür: ${TUR_ETIKET[g.tur] ?? g.tur}`)
  for (const s of g.satirlar) {
    if (s.deger) satirlar.push(`${s.etiket}: ${s.deger}`)
  }
  if (g.ozet) {
    satirlar.push('')
    satirlar.push(`Geri bildirim: ${g.ozet}`)
  }
  const baglamKeys = Object.keys(g.baglam_json || {})
  if (baglamKeys.length) {
    satirlar.push('')
    satirlar.push(`Bağlam: ${baglamKeys.map((k) => `${k}=${String((g.baglam_json as Record<string, unknown>)[k])}`).join(', ')}`)
  }
  return satirlar.join('\n')
}

/**
 * Telegram'a bir geri bildirim mesajını gönderir. Bot token + chat id çağırandan (ürüne özel `hedef`)
 * gelir — bu gönderici env OKUMAZ, böylece ürünler izole kalır (cross-ürün fallback YOK).
 * Non-blocking kullanım çağırana aittir (void + catch).
 * Hedef eksikse { ok:false, atlandi:true }. Ağ/HTTP hatası → { ok:false, hata }.
 */
export async function telegramGonderGenel(g: GenelMesajGirdisi, hedef: TelegramHedef): Promise<TelegramSonuc> {
  const token = hedef.token
  const chatId = hedef.chatId
  if (!token || !chatId) return { ok: false, atlandi: true, hata: 'Telegram bot token / chat id tanımlı değil' }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: telegramMetniKurGenel(g), disable_web_page_preview: true }),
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
