/**
 * MALI-EKIP-01 — resolve WHICH müşavir office a logged-in user acts for, and with WHICH role.
 *
 * The müşavir/mükellef analogue of lib/doktor/pratikOturum.ts. Mali routes authenticate a Bearer token
 * and use the user's id AS the tenant scope (musavir_id). That assumption breaks the moment an office
 * staff member logs in — their own auth id is a `mali_personel` row, not a müşavir. This module resolves
 * it ONE way, so every route scopes to the employing müşavir, not to the staff member's own (empty) id.
 *
 * Resolution: if the authenticated user has an active `mali_personel` row (their auth id in
 * mali_personel.user_id), they act for mali_personel.musavir_id with that row's role. Otherwise they are
 * the müşavir themself (rol 'musavir', musavirId = their own id).
 *
 * Enforcement of the per-role matrix lives in lib/mali/personel/yetki.ts; maliMusavir (sunucu.ts) applies
 * it. The credential vault, settings, staff management, MASAK, e-beyanname and deletion are owner-only.
 *
 * Pure except for the DB read; no secrets handled here.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { maliPersonelRoluMu, type MaliPersonelRol, type MaliRol } from './yetki'

/** Header the browser sends to pick which employing müşavir a multi-office staff member acts for. */
export const MUSAVIR_SECIM_BASLIGI = 'x-notya-mali-musavir'

export const MALI_PERSONEL_SATIR_SINIRI = 50

export type MaliEkipCozum = {
  /** Whose office this request acts on — always the scoping key for mükellef/belge/etc. */
  musavirId: string
  rol: MaliRol
  /** Present for a staff member; absent for the müşavir (owner). */
  personelId?: string
  /** true = the staff member may reach every mükellef of the office; false = only musteriKapsami ids. */
  tumMusteriler: boolean
  /** Explicit mükellef allow-list when tumMusteriler is false (empty → no mükellef access). */
  musteriKapsami: string[]
}

type MaliPersonelSatiri = {
  id: string
  musavir_id: string
  aktif: boolean | null
  rol: string | null
  tum_musteriler: boolean | null
  davet_kabul_edildi_at: string | null
}

/**
 * Which active mali_personel row a request acts through. One active row: that row. Several: the one whose
 * müşavir the header names — and ONLY a müşavir that actually employs this user. Default = the earliest
 * accepted invite (stable). Pure; exported for tests.
 */
export function maliPersonelSecimi<T extends { musavir_id: string; aktif: boolean | null; davet_kabul_edildi_at: string | null }>(
  satirlar: readonly T[],
  secilenMusavir: string | null | undefined,
): T | null {
  const aktifler = satirlar.filter((s) => s.aktif === true)
  if (aktifler.length === 0) return null
  if (aktifler.length === 1) return aktifler[0]
  const secim = String(secilenMusavir || '').trim()
  const eslesen = secim ? aktifler.find((s) => String(s.musavir_id) === secim) : undefined
  if (eslesen) return eslesen
  return [...aktifler].sort((a, b) =>
    String(a.davet_kabul_edildi_at || '').localeCompare(String(b.davet_kabul_edildi_at || '')) ||
    String(a.musavir_id).localeCompare(String(b.musavir_id)),
  )[0]
}

/**
 * Resolve the effective office + role for an authenticated user id. Returns the müşavir (owner) by default,
 * or the staff resolution when an active mali_personel row exists. `null` means a staff account whose access
 * was switched off / removed (every row inactive) — the caller must deny, not fall through as "owner".
 */
export async function maliEkipCozumle(
  sb: SupabaseClient,
  userId: string,
  secilenMusavir?: string | null,
): Promise<MaliEkipCozum | null> {
  // The table may not exist before migration 236 — treat any read error as "no staff rows" (owner).
  let satirlar: MaliPersonelSatiri[] = []
  try {
    const { data } = await sb
      .from('mali_personel')
      .select('id, musavir_id, aktif, rol, tum_musteriler, davet_kabul_edildi_at')
      .eq('user_id', userId)
      .limit(MALI_PERSONEL_SATIR_SINIRI)
    satirlar = (data || []) as MaliPersonelSatiri[]
  } catch {
    satirlar = []
  }

  if (satirlar.length === 0) {
    // Not a staff member → the müşavir themself.
    return { musavirId: userId, rol: 'musavir', tumMusteriler: true, musteriKapsami: [] }
  }

  const secim = maliPersonelSecimi(satirlar, secilenMusavir)
  if (!secim) return null // all rows inactive — deny

  const hamRol = secim.rol ?? 'sekreter'
  const rol: MaliPersonelRol = maliPersonelRoluMu(hamRol) ? hamRol : 'sekreter'
  const tumMusteriler = secim.tum_musteriler !== false

  let musteriKapsami: string[] = []
  if (!tumMusteriler) {
    try {
      const { data } = await sb
        .from('mali_personel_musteri')
        .select('musteri_id')
        .eq('personel_id', secim.id)
      musteriKapsami = (data || []).map((r) => String((r as { musteri_id: string }).musteri_id))
    } catch {
      musteriKapsami = []
    }
  }

  return { musavirId: secim.musavir_id, rol, personelId: secim.id, tumMusteriler, musteriKapsami }
}
