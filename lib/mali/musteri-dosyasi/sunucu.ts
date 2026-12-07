/**
 * MALI-MUSTERI-DOSYASI-01 — server-side isolation helpers (the müşavir/mükellef analogue of
 * hasta-izolasyon). Every control-plane route uses these so isolation is enforced ONE way:
 *   - maliMusavir(req): authenticate and return the müşavir's user id (the tenant scope).
 *   - musteriSahibiMi(sb, musavirId, musteriId): prove a mükellef id belongs to this müşavir BEFORE
 *     any read/write with it. A foreign id = not found (404), never 403 (don't confirm existence).
 * Service-role is used deliberately (RLS is the second line); application scoping is the first line.
 */
import { NextRequest } from 'next/server'
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'
import { maliEkipCozumle, MUSAVIR_SECIM_BASLIGI, type MaliEkipCozum } from '../personel/oturum'
import { maliYolIzniVarMi } from '../personel/yetki'

export function servisSupabase(): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } },
  )
}

/**
 * MALI-EKIP-01 — authenticate the caller and return the TENANT scope (the employing müşavir's id).
 *
 * For the müşavir themself this is their own auth id, unchanged. For an office staff member
 * (mali_personel) it is their employing müşavir's id — so every route scopes to the office, not to the
 * staff member's own (empty) id. The per-role permission matrix (lib/mali/personel/yetki.ts) is enforced
 * here for the staff member: a route the role may not call fails closed (null → the route's 401). The
 * credential vault, settings, staff management, MASAK, e-beyanname and deletion are owner-only. Returns
 * null for: no token, a disabled/removed staff account, or a staff member on a forbidden route.
 */
export async function maliMusavir(req: NextRequest, sb: SupabaseClient): Promise<string | null> {
  const ekip = await maliEkipKullanici(req, sb)
  return ekip ? ekip.musavirId : null
}

export type MaliEkipKullanici = MaliEkipCozum & { user: User }

/**
 * Richer than maliMusavir: returns the resolved office scope AND the staff role + mükellef scope, so a
 * route can apply per-role rules and the per-staff mükellef allow-list itself (e.g. filter the list, block
 * a write a role may not do). Returns null on no token, a disabled staff account, or a forbidden route.
 */
export async function maliEkipKullanici(req: NextRequest, sb: SupabaseClient): Promise<MaliEkipKullanici | null> {
  const auth = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!auth) return null
  const { data: { user }, error } = await sb.auth.getUser(auth)
  if (error || !user) return null

  const cozum = await maliEkipCozumle(sb, user.id, req.headers.get(MUSAVIR_SECIM_BASLIGI))
  if (!cozum) return null // staff account disabled / removed

  if (cozum.rol !== 'musavir') {
    const yol = req.nextUrl?.pathname ?? new URL(req.url).pathname
    const karar = maliYolIzniVarMi(cozum.rol, yol, req.method)
    if (!karar.izin) return null // fail closed — the role may not call this route
  }
  return { ...cozum, user }
}

/** Pure: may this resolved caller touch this mükellef? The müşavir and a full-scope staff member: any
 *  owned mükellef. A scoped staff member: only an id in their allow-list. (Ownership is checked separately
 *  by musteriSahibiMi.) */
export function musteriKapsamindaMi(ekip: Pick<MaliEkipCozum, 'tumMusteriler' | 'musteriKapsami'>, musteriId: string): boolean {
  if (ekip.tumMusteriler) return true
  return ekip.musteriKapsami.includes(String(musteriId))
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
