/**
 * PAZARLAMA-DONUSUM-P0 — public first-party /kayit funnel beacon.
 * Writes counts only. Never echoes an e-mail or the HMAC token.
 */
import { NextRequest, NextResponse } from 'next/server'
import { servisSupabase } from '@/lib/doktor/serverAuth'
import { huniGirdisiniAyikla, huniYaz } from '@/lib/pazarlama/huni'
import { hizSiniri, istekIp } from '@/lib/belge/hizSiniri'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const sinir = hizSiniri(60, 60_000)
const NOINDEX = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }

export async function POST(req: NextRequest) {
  if (!sinir.izinli(istekIp(req.headers))) {
    return NextResponse.json({ hata: 'cok-fazla-istek' }, { status: 429, headers: NOINDEX })
  }
  const ham = await req.json().catch(() => null)
  const g = huniGirdisiniAyikla(ham)
  if (!('adim' in g)) {
    return NextResponse.json({ hata: g.hata }, { status: 400, headers: NOINDEX })
  }
  await huniYaz(servisSupabase(), g)
  return NextResponse.json({ ok: true }, { headers: NOINDEX })
}
