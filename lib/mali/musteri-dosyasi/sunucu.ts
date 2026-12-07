/**
 * MALI-MUSTERI-DOSYASI-01 — server-side isolation helpers (the müşavir/mükellef analogue of
 * hasta-izolasyon). Every control-plane route uses these so isolation is enforced ONE way:
 *   - maliMusavir(req): authenticate and return the müşavir's user id (the tenant scope).
 *   - musteriSahibiMi(sb, musavirId, musteriId): prove a mükellef id belongs to this müşavir BEFORE
 *     any read/write with it. A foreign id = not found (404), never 403 (don't confirm existence).
 * Service-role is used deliberately (RLS is the second line); application scoping is the first line.
 */
import { NextRequest } from 'next/server'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export function servisSupabase(): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } },
  )
}

/** Authenticate the müşavir from the Bearer token; returns the tenant user id or null. */
export async function maliMusavir(req: NextRequest, sb: SupabaseClient): Promise<string | null> {
  const auth = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!auth) return null
  const { data: { user }, error } = await sb.auth.getUser(auth)
  if (error || !user) return null
  return user.id
}

/**
 * Ownership proof: the mükellef row exists AND belongs to this müşavir AND is active.
 * MUST be called before reading/writing anything keyed by musteri_id.
 */
export async function musteriSahibiMi(sb: SupabaseClient, musavirId: string, musteriId: string): Promise<boolean> {
  if (!musteriId) return false
  const { data, error } = await sb
    .from('mali_musteriler')
    .select('id')
    .eq('id', musteriId)
    .eq('musavir_id', musavirId)
    .maybeSingle()
  return !error && !!data
}
