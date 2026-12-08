/**
 * NOTYA-OZELBRANS-RECETE-ROUTE-LOCK — server-side prescription lock for allied-health (müttefik).
 *
 * The five müttefik (allied-health) Özel Branşlar — fizyoterapi, klinik-psikolog, diyetisyen,
 * ergoterapi, odyoloji — legally CANNOT prescribe, order tests/imaging, issue SGK reports or
 * submit to SGK-Medula / e-Nabız (müttefik sözleşmesi 29.03.2025 md.16: "tanı koyamaz; tetkik
 * istenemez; ICD/reçete yok").
 *
 * PR #775 hid the prescription-family tools from their catalog (klinikDikey.RECETE_ARAC_YOLLARI),
 * so a müttefik account no longer SEES them — but the server handlers were not slug-gated, so a
 * müttefik could still reach them by deep link. This module is the server lock: a pure decision
 * (receteYoluAcikMi) plus a resolver (assertReceteYetkili) that reads the account's active
 * specialty the same way the other server guards do (hekimBransi → users.specialty) and denies a
 * müttefik account with a clean 403.
 *
 * The lock keys on the SLUG, never on bransAnahtari / the SpecialtyKey union — the Özel Branş
 * slugs deliberately map to null there and a regression guard depends on that. See
 * lib/specialties/klinikDikey.ts (muttefikMeslekMi / KLINIK_MUTTEFIK_SLUGS).
 */
import { NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { muttefikMeslekMi } from '@/lib/specialties/klinikDikey'
import { hekimBransi } from '@/lib/doktor/hekimAdi'

/** Doctor- and patient-facing denial reason (TR). */
export const RECETE_YETKI_YOK =
  'Bu işlem (reçete, tetkik/rapor istemi, SGK-Medula/e-Nabız bildirimi) müttefik sağlık meslek mensupları için kapalıdır (29.03.2025 müttefik sözleşmesi md.16).'

/**
 * Pure, synchronous decision: is the prescription / test-order / SGK-report capability family open
 * for this specialty label-or-slug?
 *
 * - Allied-health (müttefik) slug → false (denied).
 * - Everyone else → true: the five hekim-klinik Özel Branşlar, the 30 medical branches, and any
 *   unmapped medical specialty label (klinikSlugCoz returns null → not müttefik → allowed). A bare
 *   `fizik-tedavi` (the medical FTR physician) is NOT `fizyoterapi` (the allied-health slug) and is
 *   allowed. Never throws; null/undefined/unknown → allowed (fails open only for medical doctors,
 *   never granting a müttefik account access).
 */
export function receteYoluAcikMi(brans: string | null | undefined): boolean {
  return !muttefikMeslekMi(brans)
}

/**
 * Server resolver for API routes. Reads the authenticated DOCTOR's specialty (users.specialty via
 * hekimBransi) with the given service-role client and returns a 403 NextResponse when the account
 * is a müttefik branch, or null when the capability is allowed.
 *
 * `doktorId` must be the DOCTOR's id, never the secretary's: pratikOturum → `doktorId`,
 * doktorOturum → `user.id`. The 403 body carries both `error` and `hata` so it matches either
 * route response convention in this codebase.
 */
export async function assertReceteYetkili(
  supabase: SupabaseClient,
  doktorId: string
): Promise<NextResponse | null> {
  const brans = await hekimBransi(supabase, doktorId)
  if (receteYoluAcikMi(brans)) return null
  return NextResponse.json({ error: RECETE_YETKI_YOK, hata: RECETE_YETKI_YOK }, { status: 403 })
}
