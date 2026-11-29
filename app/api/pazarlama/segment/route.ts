/** PAZARLAMA-AJAN-01 — daily re-segment. */
import { NextRequest } from 'next/server'
import { segmentCalistir } from '@/lib/pazarlama/ajanlar'
import { ajanKapisi, json } from '../_ortak'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(req: NextRequest) {
  const k = await ajanKapisi(req)
  if (!k.ok) return k.yanit
  const r = await segmentCalistir(k.supabase)
  return json({ tamam: true, ...r })
}

export async function POST(req: NextRequest) {
  return GET(req)
}
