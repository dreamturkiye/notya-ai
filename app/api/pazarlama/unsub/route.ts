/**
 * PAZARLAMA-AJAN-01 — one-click unsubscribe. GET (link) and POST (List-Unsubscribe=One-Click).
 * Immediate CRM suppression. Public.
 */
import { NextRequest, NextResponse } from 'next/server'
import { unsubUygula } from '@/lib/pazarlama/ajanlar'
import { servisSupabase } from '@/lib/doktor/serverAuth'
import { aboneJetonuCoz } from '@/lib/pazarlama/jeton'
import { unsubHttpDurum, unsubSonuc } from '@/lib/pazarlama/abone'
import { hizSiniri, istekIp } from '@/lib/belge/hizSiniri'

export const dynamic = 'force-dynamic'

const sinir = hizSiniri(60, 60_000)

function jeton(req: NextRequest): string | null {
  const t = req.nextUrl.searchParams.get('t') || req.nextUrl.searchParams.get('token')
  return t && t.length < 200 ? t : null
}

async function uygula(req: NextRequest) {
  const izinli = sinir.izinli(istekIp(req.headers))
  const t = jeton(req)
  const c = t ? aboneJetonuCoz(t) : null
  if (!izinli || !c) return unsubSonuc({ izinli, contactId: c?.contactId ?? null })
  const oldu = await unsubUygula(servisSupabase(), c.contactId)
  return unsubSonuc({ izinli: true, contactId: c.contactId, uygulandi: oldu })
}

const HTML = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Listeden çıktınız</title></head><body style="font-family:Georgia,serif;background:#f4eee3;color:#3b2e24;padding:48px 20px;max-width:40rem;margin:auto"><h1>Listeden çıktınız</h1><p>Meslekî tanıtım iletilerini bu adrese artık göndermeyeceğiz. Karar anında işlendi.</p></body></html>`

export async function GET(req: NextRequest) {
  const r = await uygula(req)
  const durum = unsubHttpDurum(r)
  if (!r.ok) return new NextResponse('Bağlantı geçersiz.', { status: durum, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex' } })
  return new NextResponse(HTML, { status: durum, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })
}

export async function POST(req: NextRequest) {
  const r = await uygula(req)
  const durum = unsubHttpDurum(r)
  return NextResponse.json(r.ok ? { tamam: true } : { hata: durum === 429 ? 'cok-fazla-istek' : 'jeton' }, { status: durum, headers: { 'Cache-Control': 'no-store' } })
}
