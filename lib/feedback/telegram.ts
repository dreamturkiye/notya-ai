/**
 * NOTYA-FEEDBACK-TELEGRAM — ürün-bağımsız beta geri bildirim Telegram göndericisi (OPERATÖRE / Kaan'a).
 *
 * Hem Notya Mali (lib/mali/feedback/telegram.ts) hem Notya Doktor (lib/doktor/feedback/telegram.ts) bu
 * tek göndericiyi kullanır — AYNI bot (TELEGRAM_BOT_TOKEN + TELEGRAM_FEEDBACK_CHAT_ID). Ürünler mesajın
 * İLK satırındaki `urunEtiket` ile ayrışır (ör. "DOKTOR" / "KRİTİK — DOKTOR" ve "Notya Mali Beta" /
 * "KRİTİK — Notya Mali Beta"), böylece Kaan aynı sohbette doktor ile mali geri bildirimini ayırt eder.
 *
 * Sunucu tarafı HTTPS POST → https://api.telegram.org/bot<TOKEN>/sendMessage. Mesaj operatör-facing
 * (Kaan okur) olduğundan düz Türkçe olabilir.
 *
 * KVKK (kritik): mesaj YALNIZCA çağıranın verdiği alanlardan (urunEtiket, ekran, tür, kimlik satırları,
 * kullanıcının kendi ozet'i, baglam id'leri) kurulur. Buradan DB'ye gidip bir hasta/mükellef kaydı
 * ÇEKİLMEZ. Token hiçbir yere loglanmaz / yazılmaz. Env yoksa gönderim ATLANIR (satır kuyrukta kalır).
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
  /** Env eksik → gönderim atlandı (hata değil; satır kuyrukta kalır). */
  atlandi?: boolean
  hata?: string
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
 * Telegram'a bir geri bildirim mesajını gönderir. Non-blocking kullanım çağırana aittir (void + catch).
 * Env eksikse { ok:false, atlandi:true }. Ağ/HTTP hatası → { ok:false, hata }.
 */
export async function telegramGonderGenel(g: GenelMesajGirdisi): Promise<TelegramSonuc> {
  const token = process.env.TELEGRAM_BOT_TOKEN
  const chatId = process.env.TELEGRAM_FEEDBACK_CHAT_ID
  if (!token || !chatId) return { ok: false, atlandi: true, hata: 'TELEGRAM_BOT_TOKEN/TELEGRAM_FEEDBACK_CHAT_ID tanımlı değil' }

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
