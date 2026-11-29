/**
 * PAZARLAMA-AJAN-01 — cron (CRON_SECRET) or founder session. Unsub/tracking have their own gates.
 */
import { NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient, User } from '@supabase/supabase-js'
import { cronYetkiliMi } from '@/lib/cronYetki'
import { servisSupabase } from '@/lib/doktor/serverAuth'
import { kurucuOturumu, yokCevabi } from '@/lib/kurucu/erisim'

export { yokCevabi }

export type PazarlamaYetki =
  | { tur: 'cron'; supabase: SupabaseClient }
  | { tur: 'kurucu'; supabase: SupabaseClient; user: User }
  | { tur: 'yok'; yanit: NextResponse }

export async function pazarlamaYetki(req: NextRequest): Promise<PazarlamaYetki> {
  if (cronYetkiliMi(req)) return { tur: 'cron', supabase: servisSupabase() }
  const supabase = servisSupabase()
  const user = await kurucuOturumu(req, supabase)
  if (user) return { tur: 'kurucu', supabase, user }
  return { tur: 'yok', yanit: yokCevabi() }
}

export function json(govde: Record<string, unknown>, durum = 200) {
  return NextResponse.json(govde, { status: durum, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } })
}
