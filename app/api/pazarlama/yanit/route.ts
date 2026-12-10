/**
 * PAZARLAMA-DONUSUM-P0 — founder logs an inbound reply in <5s (e-mail → CRM `replied`).
 * Resend inbound / DNS for dr.gokhan@notya.ai is a Kaan-only gap (OPEN-COMMITMENTS).
 */
import { NextRequest } from 'next/server'
import { yanitEmailIsle } from '@/lib/pazarlama/donusum'
import { json, pazarlamaYetki, yokCevabi } from '@/lib/pazarlama/yetki'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const y = await pazarlamaYetki(req)
  if (y.tur !== 'kurucu') return yokCevabi()
  const ham = await req.json().catch(() => ({})) as { email?: unknown; metin?: unknown }
  const r = await yanitEmailIsle(y.supabase, {
    email: ham.email,
    metin: typeof ham.metin === 'string' ? ham.metin : undefined,
  })
  if (!r.ok) return json({ hata: r.neden || 'yazilamadi' }, r.neden === 'kisi-yok' ? 404 : 400)
  return json({ ok: true })
}
