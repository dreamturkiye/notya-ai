/**
 * NOTYA-FEEDBACK-TELEGRAM — ürün-bağımsız beta geri bildirim Telegram göndericisi (OPERATÖRE / Kaan'a).
 *
 * Hem Notya Mali (lib/mali/feedback/telegram.ts) hem Notya Doktor (lib/doktor/feedback/telegram.ts) bu
 * tek göndericiyi kullanır. Bot token + chat id PARAMETRE olarak geçirilir (`TelegramHedef`); her ürün KENDİ
 * env değerlerini verir — mali: TELEGRAM_BOT_TOKEN + TELEGRAM_FEEDBACK_CHAT_ID; doktor: TELEGRAM_DOKTOR_BOT_TOKEN
 * + TELEGRAM_DOKTOR_CHAT_ID (ayrı bot "Notyadoktorbot"). ÜRÜNLER İZOLEDİR: bir ürünün hedefi tanımsızsa gönderim
 * ATLANIR — ASLA diğer ürünün botuna/sohbetine düşülmez (cross-ürün fallback YOK).
 *
 * NOTYA-FEEDBACK-TELEGRAM-GORUNUM-01 (Kaan, 2026-12-08): mesaj artık parse_mode=HTML ile biçimli gönderilir —
 * kalın başlık (ürün + kritik), türe göre ikon, geri bildirimin kendisi İTALİK alıntı olarak kahraman satır,
 * sonra derli toplu üstveri (👤 testçi adı · branş, 📍 dost ekran adı, 🕐 Europe/Istanbul tarih). Her dinamik
 * alan (ozet, ad, ekran, branş) HTML-escape edilir (< > & içerebilir). "Bağlam: yuzey=…" ham satırı kaldırıldı
 * (📍 satırı onun yerine); baglam_json DB satırında değişmeden kalır.
 *
 * Sunucu tarafı HTTPS POST → https://api.telegram.org/bot<TOKEN>/sendMessage.
 *
 * KVKK (kritik): mesaj YALNIZCA çağıranın verdiği alanlardan kurulur. `ad` beta TESTÇİSİNİN KENDİ mesleki
 * adıdır (hasta/mükellef DEĞİL) — göndericinin dışında, service-role ile çözülüp parametre olarak verilir.
 * Buradan DB'ye gidilip bir hasta/mükellef kaydı ÇEKİLMEZ. Token hiçbir yere loglanmaz. Hedef yoksa ATLANIR.
 */

export type FeedbackUrun = 'doktor' | 'mali'

/** Beş ürün-nötr geri bildirim türü için ikon + etiket. */
const TUR_IKON_ETIKET: Record<string, string> = {
  hata: '🐞 Hata',
  oneri: '💡 Öneri',
  kafa_karisikligi: '❓ Kafa karışıklığı',
  pasif_sinyal: '📈 Sinyal',
  diger: '📝 Diğer',
}

/** Kısa Türkçe ay adları (Europe/Istanbul tarih biçimi için). */
const TR_AY = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara']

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
  token: string | null | undefined
  chatId: string | null | undefined
}

export interface GenelMesajGirdisi {
  /** Hangi ürün (başlık + ikon + dost ekran adı bunu kullanır). */
  urun: FeedbackUrun
  kritik: boolean
  ekran: string | null
  kaynak: string | null
  tur: string
  /** Kullanıcının KENDİ sözleri (serbest metin, zaten sanitize). Sistem buraya hasta/mükellef kaydı EKLEMEZ. */
  ozet: string | null
  /** Beta testçisinin görünen mesleki adı (service-role ile çözüldü). Yoksa kimlikId'den "#xxxxxx" türetilir. */
  ad?: string | null
  /** Testçinin iç id'si (doctor_id / musavir_id) — yalnız ad yoksa "#son6" fallback'i için. */
  kimlikId?: string | null
  /** Hekimin branş slug'ı (ör. plastik-cerrahi) — dost biçimde yazılır ("Plastik Cerrahi"). Kimlik değil. */
  brans?: string | null
  /** created_at (ISO) — Europe/Istanbul'da "d Ay yyyy, SS:dd (TR)" olarak yazılır. Yoksa 🕐 satırı atlanır. */
  createdAt?: string | null
}

/** HTML özel karakterlerini kaçır (& önce). Telegram parse_mode=HTML için her dinamik alanda kullanılır. */
export function htmlKac(s: string | null | undefined): string {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** Branş slug'ını dost biçime çevir: "plastik-cerrahi" → "Plastik Cerrahi". */
export function bransDost(brans: string | null | undefined): string {
  const s = String(brans ?? '').trim()
  if (!s) return ''
  return s
    .replace(/[_/]+/g, '-')
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toLocaleUpperCase('tr-TR') + w.slice(1))
    .join(' ')
}

/** ekran kodunu/rotasını operatöre dost bir yer adına çevir. Eşleşme yoksa ham ekranı döndürür. */
export function dostEkran(ekran: string | null | undefined, urun: FeedbackUrun): string {
  const e = String(ekran ?? '').trim().toLocaleLowerCase('tr-TR')
  if (!e) return urun === 'mali' ? 'Mali uygulama' : 'Doktor uygulaması'
  if (e.includes('yazi')) return urun === 'mali' ? 'Derya sohbet (yazılı)' : 'Ayşe sohbet (yazılı)'
  if (e.includes('derya') || (urun === 'mali' && (e === '/asistan' || e.includes('asistan')))) return 'Sesli asistan (Derya)'
  if (e.includes('mali-chat') || e.includes('derya_chat') || e.includes('derya-chat')) return 'Derya sohbet'
  if (e.includes('ayse') || (urun === 'doktor' && (e === '/asistan' || e.includes('asistan')))) return 'Sesli asistan (Ayşe)'
  if (e.includes('/hastalar') || e.includes('/dashboard/doktor')) return 'Hasta ekranı'
  if (e.includes('/dashboard/mali')) return 'Mali ekranı'
  return String(ekran ?? '').trim()
}

/** created_at'ı Europe/Istanbul'da "d Ay yyyy, SS:dd (TR)" yaz. Geçersizse null. */
export function trTarih(iso: string | null | undefined): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  try {
    const p = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Istanbul', day: 'numeric', month: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: false,
    }).formatToParts(d)
    const al = (t: string) => p.find((x) => x.type === t)?.value ?? ''
    const ay = Number(al('month'))
    const adAy = TR_AY[ay - 1] ?? al('month')
    return `${al('day')} ${adAy} ${al('year')}, ${al('hour')}:${al('minute')} (TR)`
  } catch {
    return null
  }
}

/** Başlık satırı (ürün + kritik). */
function baslik(urun: FeedbackUrun, kritik: boolean): string {
  const adi = urun === 'mali' ? 'Notya Mali' : 'Notya Doktor'
  if (kritik) return `🔴 <b>KRİTİK · ${adi}</b>`
  const ikon = urun === 'mali' ? '📊' : '🩺'
  return `${ikon} <b>${adi} · Geri Bildirim</b>`
}

/** Görünen ad: service-role adı, yoksa "#" + id'nin son 6 hanesi. */
function gorunenAd(g: GenelMesajGirdisi): string {
  const ad = String(g.ad ?? '').trim()
  if (ad) return ad
  const id = String(g.kimlikId ?? '').replace(/[^0-9a-zA-Z]/g, '')
  return id ? `#${id.slice(-6)}` : '#?'
}

/**
 * Operatöre gidecek HTML mesajı kurar (pure, test edilebilir). Her dinamik alan escape edilir.
 */
export function telegramMetniKurGenel(g: GenelMesajGirdisi): string {
  const satirlar: string[] = []
  satirlar.push(baslik(g.urun, g.kritik))
  satirlar.push(TUR_IKON_ETIKET[g.tur] ?? `📝 ${htmlKac(g.tur)}`)
  if (g.ozet) {
    satirlar.push('')
    satirlar.push(`<i>"${htmlKac(g.ozet)}"</i>`)
  }
  satirlar.push('')
  const brans = bransDost(g.brans)
  satirlar.push(`👤 ${htmlKac(gorunenAd(g))}${brans ? ` · ${htmlKac(brans)}` : ''}`)
  satirlar.push(`📍 ${htmlKac(dostEkran(g.ekran, g.urun))}`)
  const tarih = trTarih(g.createdAt)
  if (tarih) satirlar.push(`🕐 ${tarih}`)
  return satirlar.join('\n')
}

/**
 * Telegram'a bir geri bildirim mesajını HTML biçiminde gönderir. Bot token + chat id çağırandan gelir.
 * Non-blocking kullanım çağırana aittir. Hedef eksikse { ok:false, atlandi:true }. Ağ/HTTP hatası → { ok:false, hata }.
 */
export async function telegramGonderGenel(g: GenelMesajGirdisi, hedef: TelegramHedef): Promise<TelegramSonuc> {
  const token = hedef.token
  const chatId = hedef.chatId
  if (!token || !chatId) return { ok: false, atlandi: true, hata: 'Telegram bot token / chat id tanımlı değil' }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: telegramMetniKurGenel(g),
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    })
    if (!res.ok) {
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
