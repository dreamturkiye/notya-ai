/** PAZARLAMA-POST-CLICK — daily effectiveness memo. Cron 37 12 * * * (7:37am ET winter). */
import { NextRequest } from 'next/server'
import { gunlukOzetCalistir } from '@/lib/pazarlama/gunlukOzet'
import { ajanKapisi, json } from '../_ortak'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(req: NextRequest) {
  const k = await ajanKapisi(req)
  if (!k.ok) return k.yanit
  const ozet = await gunlukOzetCalistir(k.supabase)
  return json({
    tamam: true,
    gunEt: ozet.gunEt,
    sent: ozet.omur.sent,
    uniqueSent: ozet.omur.uniqueSent,
    openPct: ozet.omur.openPct,
    clickPct: ozet.omur.clickPct,
    trials: ozet.omur.trials,
    paid: ozet.omur.paid,
    bounceKisi: ozet.bounceBastir.kisi,
    bounceKuyruk: ozet.bounceBastir.kuyruk,
  })
}

export async function POST(req: NextRequest) {
  return GET(req)
}
