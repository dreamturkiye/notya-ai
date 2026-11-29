/** PAZARLAMA-AJAN-01 — daily optimizer: kill losers, promote winners. */
import { NextRequest } from 'next/server'
import { optimizerCalistir } from '@/lib/pazarlama/ajanlar'
import { ajanKapisi, json } from '../_ortak'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const k = await ajanKapisi(req)
  if (!k.ok) return k.yanit
  const r = await optimizerCalistir(k.supabase)
  return json({ tamam: true, ...r })
}

export async function POST(req: NextRequest) {
  return GET(req)
}
