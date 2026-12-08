import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { geriBildirimGozle } from '@/lib/asistan/geriBildirim/gozlemci'

export const dynamic = 'force-dynamic'
export const maxDuration = 15

/**
 * NOTYA-ASISTAN-GERI-01 (Kaan, 2026-12-08) — Derya SES ifadesi için kilitsiz otomatik geri bildirim gözlem ucu.
 *
 * Derya'nın ses yolu (/asistan/mali, ElevenLabs ağzı) kullanıcı transkriptini KİLİTLİ LLM proxy'sinde alır;
 * onu değiştirmeden yakalamak için kilitsiz mali ses sayfası, ElevenLabs'in zaten verdiği kullanıcı mesajını
 * (onMessage, role=user) okuyup geri bildirimse bu uca iletir. Yazılı Derya (/api/asistan/mali-chat) gözlemi
 * SUNUCUDA yaptığı için istemci yalnız SES ifadelerini buraya POST eder (çift yazımı önler).
 *
 * Bu rota asistanın ses/yazı davranışını DEĞİŞTİRMEZ — additif gözlem; hiçbir ses-kilit dosyası çağırmaz.
 * KVKK: gövdeden YALNIZ müşavirin kendi metni (ozet), ekran ve (varsa) müşteri kodu alınır — mükellef
 * adı/VKN/tutar ASLA. musavir_id oturumdaki kullanıcıdan türetilir (istemci veremez). Mali botu (izole).
 */
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } },
)

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ feedback: false, error: 'Yetkisiz' }, { status: 401 })
  }
  const { data: { user } } = await supabase.auth.getUser(authHeader.split(' ')[1])
  if (!user) return NextResponse.json({ feedback: false, error: 'Geçersiz token' }, { status: 401 })

  const body = (await req.json().catch(() => ({}))) as { metin?: unknown; ekran?: unknown; musteriId?: unknown }
  const metin = typeof body.metin === 'string' ? body.metin.trim() : ''
  if (!metin || metin.length < 3) return NextResponse.json({ feedback: false })

  const sonuc = geriBildirimGozle({
    urun: 'mali',
    supabase,
    metin,
    musavirId: user.id,
    musteriId: typeof body.musteriId === 'string' && body.musteriId.trim() ? body.musteriId : null,
    ekran: typeof body.ekran === 'string' && body.ekran.trim() ? body.ekran : 'derya-asistan',
    kaynak: 'derya_ses',
    yuzey: 'ses',
  })
  // NOTYA-ASISTAN-GERI-01 (Kaan, 2026-12-08): send to Telegram INLINE (like text), not only via the hourly
  // flush — await the pre-caught write+send so the function does not freeze before it completes. Queue + flush
  // cron stay the retry backstop.
  if (sonuc.yazim) await sonuc.yazim
  return NextResponse.json({ feedback: sonuc.feedback })
}
