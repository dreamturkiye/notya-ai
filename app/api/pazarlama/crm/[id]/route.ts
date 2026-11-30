/**
 * PAZARLAMA-AJAN-01 — founder CRM contact detail + actions (unsub, log reply, flag demo).
 */
import { NextRequest } from 'next/server'
import { crmIslemUygula, crmKisiGetir, type CrmIslem } from '@/lib/pazarlama/crm'
import { json, pazarlamaYetki, yokCevabi } from '@/lib/pazarlama/yetki'

export const dynamic = 'force-dynamic'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const ISLEMLER = new Set<CrmIslem>(['unsub', 'yanit', 'demo'])

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const y = await pazarlamaYetki(req)
  if (y.tur !== 'kurucu') return yokCevabi()
  const id = params.id
  if (!UUID.test(id)) return yokCevabi()
  const veri = await crmKisiGetir(y.supabase, id)
  if (!veri) return yokCevabi()
  return json(veri as unknown as Record<string, unknown>)
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const y = await pazarlamaYetki(req)
  if (y.tur !== 'kurucu') return yokCevabi()
  const id = params.id
  if (!UUID.test(id)) return yokCevabi()
  const govde = await req.json().catch(() => ({})) as { islem?: string; metin?: string }
  const islem = govde.islem as CrmIslem
  if (!ISLEMLER.has(islem)) return json({ hata: 'islem' }, 400)
  const r = await crmIslemUygula(y.supabase, { id, islem, metin: typeof govde.metin === 'string' ? govde.metin : undefined })
  if (!r.ok) return yokCevabi()
  const veri = await crmKisiGetir(y.supabase, id)
  return json({ tamam: true, ...(veri || {}) })
}
