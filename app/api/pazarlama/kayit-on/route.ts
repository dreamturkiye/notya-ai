/**
 * PAZARLAMA-GOKHAN-DAY0-A — HMAC kayit click token → that contact's email for /kayit prefill.
 * Public, but only a valid hedef=kayit|dene tik token returns an address (dene forwards its
 * token onto /kayit, so it prefills the same contact). Demo tokens do not.
 * Isolated outreach CRM — not a patient route.
 */
import { NextRequest, NextResponse } from 'next/server'
import { kayitEpostaOku } from '@/lib/pazarlama/ajanlar'
import { servisSupabase } from '@/lib/doktor/serverAuth'
import { tikJetonuCoz } from '@/lib/pazarlama/jeton'
import { hizSiniri, istekIp } from '@/lib/belge/hizSiniri'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const sinir = hizSiniri(60, 60_000)
const NOINDEX = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }

export async function GET(req: NextRequest) {
  if (!sinir.izinli(istekIp(req.headers))) {
    return NextResponse.json({ hata: 'cok-fazla-istek' }, { status: 429, headers: NOINDEX })
  }
  const t = req.nextUrl.searchParams.get('t') || ''
  const c = tikJetonuCoz(t)
  if (!c || (c.hedef !== 'kayit' && c.hedef !== 'dene')) {
    return NextResponse.json({ hata: 'jeton' }, { status: 400, headers: NOINDEX })
  }
  const email = await kayitEpostaOku(servisSupabase(), c.contactId)
  if (!email) return NextResponse.json({ hata: 'kisi' }, { status: 404, headers: NOINDEX })
  return NextResponse.json({ email }, { headers: NOINDEX })
}
