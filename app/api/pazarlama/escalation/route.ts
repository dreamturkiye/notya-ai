/** PAZARLAMA-AJAN-01 — flag a hot / angry lead; WhatsApp draft only, no send. */
import { NextRequest } from 'next/server'
import { escalationCalistir } from '@/lib/pazarlama/ajanlar'
import { kisiGetir } from '@/lib/pazarlama/depo'
import { ajanKapisi, json } from '../_ortak'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const k = await ajanKapisi(req)
  if (!k.ok) return k.yanit
  const govde = await req.json().catch(() => ({})) as { contactId?: string; neden?: 'niyet' | 'sikayet' | 'yanit'; yanitMetni?: string }
  if (!govde.contactId) return json({ hata: 'contactId' }, 400)
  const kisi = await kisiGetir(k.supabase, govde.contactId)
  if (!kisi) return json({ hata: 'kisi' }, 404)
  const r = await escalationCalistir(k.supabase, kisi, govde.neden || 'niyet', govde.yanitMetni)
  return json({ tamam: true, ...r })
}
