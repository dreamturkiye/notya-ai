/**
 * PAZARLAMA-DONUSUM-P0 — campaign /kayit skips the e-mail-confirm wall.
 * Confirms only a user whose metadata carries the same HMAC kayit token, created in the last 15 min.
 */
import { NextRequest, NextResponse } from 'next/server'
import { servisSupabase } from '@/lib/doktor/serverAuth'
import { kampanyaKayitOnaylanirMi } from '@/lib/pazarlama/kayitOturum'
import { hizSiniri, istekIp } from '@/lib/belge/hizSiniri'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const sinir = hizSiniri(20, 60_000)
const NOINDEX = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }

export async function POST(req: NextRequest) {
  if (!sinir.izinli(istekIp(req.headers))) {
    return NextResponse.json({ hata: 'cok-fazla-istek' }, { status: 429, headers: NOINDEX })
  }
  const ham = await req.json().catch(() => ({})) as { t?: unknown; userId?: unknown }
  const t = typeof ham.t === 'string' ? ham.t.trim() : ''
  const userId = typeof ham.userId === 'string' ? ham.userId.trim() : ''
  if (!UUID.test(userId) || !t) {
    return NextResponse.json({ hata: 'govde' }, { status: 400, headers: NOINDEX })
  }
  const sb = servisSupabase()
  const { data, error } = await sb.auth.admin.getUserById(userId)
  if (error || !data?.user) {
    return NextResponse.json({ hata: 'kisi' }, { status: 404, headers: NOINDEX })
  }
  const karar = kampanyaKayitOnaylanirMi({ jeton: t, user: data.user, simdiMs: Date.now() })
  if (!karar.ok) {
    return NextResponse.json({ hata: karar.neden }, { status: 400, headers: NOINDEX })
  }
  const { error: onayHata } = await sb.auth.admin.updateUserById(userId, { email_confirm: true })
  if (onayHata) {
    return NextResponse.json({ hata: 'onay' }, { status: 500, headers: NOINDEX })
  }
  return NextResponse.json({ ok: true }, { headers: NOINDEX })
}
