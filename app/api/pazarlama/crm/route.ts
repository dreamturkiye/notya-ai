/**
 * PAZARLAMA-AJAN-01 — founder CRM list (contacts / sequences / events / unsub).
 * Founder session only — not cron. E-mails stay on this route; /api/pazarlama/ozet stays counts-only.
 */
import { NextRequest } from 'next/server'
import { crmDizileriListele, crmKisileriListele, crmOlaylariListele } from '@/lib/pazarlama/crm'
import { json, pazarlamaYetki, yokCevabi } from '@/lib/pazarlama/yetki'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const y = await pazarlamaYetki(req)
  if (y.tur !== 'kurucu') return yokCevabi()
  const url = new URL(req.url)
  const bolum = url.searchParams.get('bolum') || 'kisiler'
  if (bolum === 'diziler') {
    const diziler = await crmDizileriListele(y.supabase)
    return json({ bolum, diziler })
  }
  if (bolum === 'olaylar') {
    const olaylar = await crmOlaylariListele(y.supabase)
    return json({ bolum, olaylar })
  }
  if (bolum === 'unsub') {
    const veri = await crmKisileriListele(y.supabase, { status: 'unsub', sayfa: Number(url.searchParams.get('sayfa') || 1) })
    return json({ bolum, ...veri })
  }
  const veri = await crmKisileriListele(y.supabase, {
    q: url.searchParams.get('q') || undefined,
    status: url.searchParams.get('status') || undefined,
    segment: url.searchParams.get('segment') || undefined,
    sayfa: Number(url.searchParams.get('sayfa') || 1),
  })
  return json({ bolum: 'kisiler', ...veri })
}
