/** PAZARLAMA-AJAN-01 — throttled send tick. Cron every 6 min; at most one email per tick. */
import { NextRequest } from 'next/server'
import { sendCalistir } from '@/lib/pazarlama/ajanlar'
import { ajanKapisi, json } from '../_ortak'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(req: NextRequest) {
  const k = await ajanKapisi(req)
  if (!k.ok) return k.yanit
  const r = await sendCalistir(k.supabase)
  return json({ tamam: true, ...r })
}

export async function POST(req: NextRequest) {
  return GET(req)
}
