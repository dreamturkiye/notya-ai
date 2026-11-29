/** PAZARLAMA-AJAN-01 — enqueue next sequence steps (daily + event-driven). */
import { NextRequest } from 'next/server'
import { nurtureCalistir } from '@/lib/pazarlama/ajanlar'
import { ajanKapisi, json } from '../_ortak'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(req: NextRequest) {
  const k = await ajanKapisi(req)
  if (!k.ok) return k.yanit
  const r = await nurtureCalistir(k.supabase)
  return json({ tamam: true, ...r })
}

export async function POST(req: NextRequest) {
  return GET(req)
}
