/**
 * PAZARLAMA-AJAN-01 — shared agent-route gate (cron or founder). Not a clinical surface.
 */
import type { NextRequest } from 'next/server'
import { json, pazarlamaYetki } from '@/lib/pazarlama/yetki'

export { json }

export async function ajanKapisi(req: NextRequest) {
  const y = await pazarlamaYetki(req)
  if (y.tur === 'yok') return { ok: false as const, yanit: y.yanit }
  return { ok: true as const, supabase: y.supabase, tur: y.tur }
}
