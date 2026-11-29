/**
 * PAZARLAMA-AJAN-01 — signed video click → video_watched + redirect to YouTube.
 */
import { NextRequest, NextResponse } from 'next/server'
import { videoIzlemeIsle } from '@/lib/pazarlama/ajanlar'
import { servisSupabase } from '@/lib/doktor/serverAuth'
import { videoJetonuCoz } from '@/lib/pazarlama/jeton'
import { hizSiniri, istekIp } from '@/lib/belge/hizSiniri'

export const dynamic = 'force-dynamic'

const sinir = hizSiniri(120, 60_000)

export async function GET(req: NextRequest) {
  if (!sinir.izinli(istekIp(req.headers))) {
    return NextResponse.json({ hata: 'cok-fazla-istek' }, { status: 429 })
  }
  const t = req.nextUrl.searchParams.get('t') || ''
  const c = videoJetonuCoz(t)
  if (!c) return NextResponse.json({ hata: 'jeton' }, { status: 400, headers: { 'X-Robots-Tag': 'noindex' } })
  const url = await videoIzlemeIsle(servisSupabase(), c.contactId, c.videoId)
  if (!url) return NextResponse.json({ hata: 'kisi' }, { status: 404 })
  return NextResponse.redirect(url, { status: 302 })
}
