import { NextRequest, NextResponse } from 'next/server'
import { cronYetkiliMi } from '@/lib/cronYetki'

export const maxDuration = 30

/**
 * DOKTOR-BETA-FEEDBACK-01 — chat_id çözücü (kurulum yardımcısı), mali telegram-setup'ın birebir aynısı
 * ama DOKTOR botu için.
 *
 * Owner/CRON_SECRET bearer ile korunur (cronYetkiliMi: Authorization: Bearer <CRON_SECRET> ya da
 * ?secret=<CRON_SECRET>). getUpdates'i DOKTOR botunda (TELEGRAM_DOKTOR_BOT_TOKEN) çağırıp botun gördüğü
 * farklı message.chat.id + ad/başlık listesini döner; böylece owner "Notyadoktorbot"a Start bastıktan
 * sonra TELEGRAM_DOKTOR_CHAT_ID okunur. HİÇBİR ŞEY kalıcı saklanmaz. Bot token'ı yanıta ASLA konmaz.
 */
export async function GET(req: NextRequest) {
  if (!cronYetkiliMi(req)) return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })
  const token = process.env.TELEGRAM_DOKTOR_BOT_TOKEN
  if (!token) return NextResponse.json({ success: false, error: 'TELEGRAM_DOKTOR_BOT_TOKEN tanımlı değil' }, { status: 400 })

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/getUpdates`, {
      signal: AbortSignal.timeout(8000), cache: 'no-store',
    })
    const j = await res.json() as { ok?: boolean; result?: Array<Record<string, unknown>>; description?: string }
    if (!j?.ok) return NextResponse.json({ success: false, error: j?.description || `HTTP ${res.status}` }, { status: 502 })

    // Botun gördüğü güncellemelerden farklı sohbetleri derle (chat.id + ad/başlık).
    const sohbetler = new Map<string, { chat_id: number | string; tur?: string; ad?: string }>()
    for (const u of j.result || []) {
      const msg = (u.message || u.channel_post || u.my_chat_member) as Record<string, unknown> | undefined
      const chat = msg?.chat as Record<string, unknown> | undefined
      if (!chat || chat.id === undefined || chat.id === null) continue
      const id = chat.id as number | string
      const ad = [chat.title, chat.first_name, chat.last_name].filter(Boolean).join(' ').trim() || (chat.username ? `@${chat.username}` : undefined)
      sohbetler.set(String(id), { chat_id: id, tur: chat.type as string | undefined, ad })
    }

    const liste = [...sohbetler.values()]
    return NextResponse.json({
      success: true,
      sohbetler: liste,
      not: liste.length
        ? 'Bu chat_id değerini Vercel ortam değişkeni TELEGRAM_DOKTOR_CHAT_ID olarak ayarlayın.'
        : 'Henüz güncelleme yok — Notyadoktorbot’a (Telegram) bir mesaj gönderin ya da Start’a basın, sonra tekrar deneyin.',
    })
  } catch (e) {
    return NextResponse.json({ success: false, error: e instanceof Error ? e.message : 'ağ hatası' }, { status: 502 })
  }
}
