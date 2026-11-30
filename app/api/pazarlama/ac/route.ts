/**
 * PAZARLAMA-AJAN-01 — signed 1×1 open pixel. Public (HMAC). Always returns a GIF
 * so image proxies cannot distinguish a valid token from a miss.
 */
import { NextRequest, NextResponse } from 'next/server'
import { acIsle } from '@/lib/pazarlama/ajanlar'
import { servisSupabase } from '@/lib/doktor/serverAuth'
import { acJetonuCoz } from '@/lib/pazarlama/jeton'
import { hizSiniri, istekIp } from '@/lib/belge/hizSiniri'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const sinir = hizSiniri(120, 60_000)
const GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64')
const BASLIK = {
  'Content-Type': 'image/gif',
  'Content-Length': String(GIF.length),
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
  'X-Robots-Tag': 'noindex',
}

function gif() {
  return new NextResponse(GIF, { status: 200, headers: BASLIK })
}

export async function GET(req: NextRequest) {
  if (!sinir.izinli(istekIp(req.headers))) return gif()
  const t = req.nextUrl.searchParams.get('t') || ''
  const c = acJetonuCoz(t)
  if (c) await acIsle(servisSupabase(), c.contactId)
  return gif()
}
