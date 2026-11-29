/**
 * PAZARLAMA-AJAN-01 — founder dashboard data. 404 for everyone else (same as /kurucu).
 */
import { NextRequest } from 'next/server'
import { ozetTopla } from '@/lib/pazarlama/ozet'
import { json, pazarlamaYetki, yokCevabi } from '@/lib/pazarlama/yetki'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const y = await pazarlamaYetki(req)
  if (y.tur !== 'kurucu') return yokCevabi()
  const veri = await ozetTopla(y.supabase)
  return json(veri as unknown as Record<string, unknown>)
}

export async function PATCH(req: NextRequest) {
  const y = await pazarlamaYetki(req)
  if (y.tur !== 'kurucu') return yokCevabi()
  const govde = await req.json().catch(() => ({})) as { gonderimAcik?: boolean }
  if (typeof govde.gonderimAcik === 'boolean') {
    await y.supabase.from('pazarlama_ayar').upsert({
      anahtar: 'gonderim_acik',
      deger: govde.gonderimAcik,
      updated_at: new Date().toISOString(),
    })
  }
  const veri = await ozetTopla(y.supabase)
  return json(veri as unknown as Record<string, unknown>)
}
