import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { cronYetkiliMi } from '@/lib/cronYetki'
import { feedbackKuyrukGonder } from '@/lib/mali/feedback/yaz'

export const maxDuration = 60

const getSB = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } })

/**
 * MALI-BETA-FEEDBACK-01 — Telegram kuyruk flush. gonderildi=false ve gonderim_denemesi < MAKS olan
 * mali_beta_feedback satırlarını tekrar gönderir. TELEGRAM_FEEDBACK_CHAT_ID çözülüp ayarlandıktan sonra
 * kuyrukta biriken geri bildirimler böyle akar. CRON_SECRET bearer ile korunur (diğer mali cron'lar gibi).
 * TÜRKİYE-ONLY (mali vertical).
 */
export async function GET(req: NextRequest) {
  if (!cronYetkiliMi(req)) return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })
  try {
    const sonuc = await feedbackKuyrukGonder(getSB())
    return NextResponse.json({ success: true, ...sonuc })
  } catch (e) {
    return NextResponse.json({ success: false, error: e instanceof Error ? e.message : 'hata' }, { status: 500 })
  }
}
