/**
 * PAZARLAMA-AJAN-01 — signed CTA click → clicked + redirect to demo/kayıt/dene.
 * Hedef is only demo | kayit | dene (token payload). Never an open redirect.
 * dene → /dene?t=<same token>; /dene carries the token onto /kayit. dene is a
 * DISTINCT click metric, never reusing hedef=demo (keeps demo-funnel counts clean).
 */
import { NextRequest, NextResponse } from 'next/server'
import { tikIsle } from '@/lib/pazarlama/ajanlar'
import { servisSupabase } from '@/lib/doktor/serverAuth'
import { kayitTikYonlendir, tikJetonuCoz } from '@/lib/pazarlama/jeton'
import { hizSiniri, istekIp } from '@/lib/belge/hizSiniri'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const sinir = hizSiniri(120, 60_000)

export async function GET(req: NextRequest) {
  if (!sinir.izinli(istekIp(req.headers))) {
    return NextResponse.json({ hata: 'cok-fazla-istek' }, { status: 429 })
  }
  const t = req.nextUrl.searchParams.get('t') || ''
  const c = tikJetonuCoz(t)
  if (!c) return NextResponse.json({ hata: 'jeton' }, { status: 400, headers: { 'X-Robots-Tag': 'noindex' } })
  const url = await tikIsle(servisSupabase(), c.contactId, c.hedef)
  if (!url) return NextResponse.json({ hata: 'kisi' }, { status: 404 })
  return NextResponse.redirect(kayitTikYonlendir(url, t, c.hedef), { status: 302 })
}
