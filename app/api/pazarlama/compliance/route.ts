/** PAZARLAMA-AJAN-01 — compliance check before a send (also used by nurture). */
import { NextRequest } from 'next/server'
import { complianceOnizleme } from '@/lib/pazarlama/ajanlar'
import { ajanKapisi, json } from '../_ortak'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const k = await ajanKapisi(req)
  if (!k.ok) return k.yanit
  const govde = await req.json().catch(() => ({})) as { contactId?: string }
  if (!govde.contactId) return json({ hata: 'contactId' }, 400)
  const r = await complianceOnizleme(k.supabase, govde.contactId)
  return json({ tamam: r.ok, ...r })
}
