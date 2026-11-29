/** PAZARLAMA-AJAN-01 — content preview for a contact (founder) or next-step draft. */
import { NextRequest } from 'next/server'
import { contentOnizleme } from '@/lib/pazarlama/ajanlar'
import { ajanKapisi, json } from '../_ortak'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const k = await ajanKapisi(req)
  if (!k.ok) return k.yanit
  const govde = await req.json().catch(() => ({})) as { contactId?: string }
  if (!govde.contactId) return json({ hata: 'contactId' }, 400)
  const r = await contentOnizleme(k.supabase, govde.contactId)
  if ('hata' in r) return json(r, 404)
  return json({ tamam: true, ...r })
}
