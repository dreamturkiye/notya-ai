/** PAZARLAMA-AJAN-01 — apply an intent event (also called from tracking). */
import { NextRequest } from 'next/server'
import { intentUygulaOlay } from '@/lib/pazarlama/ajanlar'
import { kisiGetir } from '@/lib/pazarlama/depo'
import { DOKUNUS_OLAYLARI, type DokunusOlayi } from '@/lib/pazarlama/tipler'
import { ajanKapisi, json } from '../_ortak'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const k = await ajanKapisi(req)
  if (!k.ok) return k.yanit
  const govde = await req.json().catch(() => ({})) as { contactId?: string; olay?: string; yanitMetni?: string }
  if (!govde.contactId || !DOKUNUS_OLAYLARI.includes(govde.olay as DokunusOlayi)) {
    return json({ hata: 'girdi' }, 400)
  }
  const kisi = await kisiGetir(k.supabase, govde.contactId)
  if (!kisi) return json({ hata: 'kisi' }, 404)
  const r = await intentUygulaOlay(k.supabase, { contact: kisi, olay: govde.olay as DokunusOlayi, yanitMetni: govde.yanitMetni })
  return json({ tamam: true, ...r })
}
