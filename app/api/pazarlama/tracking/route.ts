/**
 * PAZARLAMA-AJAN-01 — Resend webhook. Signature required. Public (not founder).
 */
import { NextRequest, NextResponse } from 'next/server'
import { trackingIsle } from '@/lib/pazarlama/ajanlar'
import { servisSupabase } from '@/lib/doktor/serverAuth'
import { hizSiniri, istekIp } from '@/lib/belge/hizSiniri'
import { resendImzasiGecerli, SVIX_ID, SVIX_SIG, SVIX_TS } from '@/lib/pazarlama/izleme'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const sinir = hizSiniri(120, 60_000)
const yanit = (durum: number, govde: Record<string, unknown>) =>
  NextResponse.json(govde, { status: durum, headers: { 'Cache-Control': 'no-store' } })

export async function POST(req: NextRequest) {
  if (!sinir.izinli(istekIp(req.headers))) return yanit(429, { hata: 'cok-fazla-istek' })
  const sir = process.env.RESEND_WEBHOOK_SECRET
  if (!sir) {
    console.error('[pazarlama/tracking] RESEND_WEBHOOK_SECRET is not set')
    return yanit(503, { hata: 'yapilandirilmamis' })
  }
  const govde = await req.text()
  if (Buffer.byteLength(govde) > 64 * 1024) return yanit(413, { hata: 'cok-buyuk' })
  if (!resendImzasiGecerli(govde, {
    id: req.headers.get(SVIX_ID),
    ts: req.headers.get(SVIX_TS),
    sig: req.headers.get(SVIX_SIG),
  }, sir)) return yanit(401, { hata: 'imza' })
  const r = await trackingIsle(servisSupabase(), govde)
  return yanit(200, { tamam: true, ...r })
}
