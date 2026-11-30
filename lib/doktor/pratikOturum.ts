/**
 * NOTYA-RANDEVU-01 — THE convention for authenticating a PRACTICE (doktor + personel) on the
 * server, wherever a route serves both a doctor and their secretary on the same data.
 *
 * doktorOturum() (serverAuth.ts) resolves a user to themself: it assumes doctor_id === auth.uid().
 * That assumption breaks the moment a secretary logs in — their own auth.uid() is a `personel`
 * row, not a doctor. Since every route uses a SERVICE-ROLE client and enforces ownership in
 * application code (RLS is bypassed on purpose — see serverAuth.ts), "which doctor's data can
 * this caller touch" has to be resolved explicitly, once, here — not re-derived per route.
 *
 * Resolution: if the authenticated user has an active `personel` row (their own auth id in
 * personel.user_id), they act for personel.doktor_id with role 'sekreter'. Otherwise they are
 * the doctor themself, doktorId = their own id, role 'doktor'.
 *
 * Usage:
 *   const oturum = await pratikOturum(req)
 *   if ('hata' in oturum) return oturum.hata
 *   const { user, supabase, doktorId, rol } = oturum
 *   // ALWAYS scope queries by doktorId, never by user.id — user.id is who is logged in,
 *   // doktorId is whose practice/calendar/patient roster this request touches.
 *
 * Routes that must stay doctor-only (clinical notes, e-reçete, SGK, billing) should keep using
 * doktorOturum() so a secretary account can never reach them, even by URL.
 */
import { NextRequest, NextResponse } from 'next/server'
import { type SupabaseClient, type User } from '@supabase/supabase-js'
import { servisSupabase, OTURUM_YOK } from './serverAuth'
import { HEKIM_SECIM_BASLIGI } from './hekimSecimi'
import { izinVarMi, personelRoluMu, yolIzniVarMi, type PersonelRol, type PratikRol, type Yetki } from './personelYetki'

/**
 * MOBIL-PERSONEL-01: 'doktor' | 'sekreter' | 'asistan' | 'hasta_danismani'. The permission map lives in
 * lib/doktor/personelYetki.ts. NEVER test `rol === 'sekreter'` to mean "is staff" — use personelMi().
 */
export type { PratikRol } from './personelYetki'

export type PratikOturum = {
  user: User
  supabase: SupabaseClient
  /** Whose practice this request acts on — always the scoping key for patients/randevular/etc. */
  doktorId: string
  rol: PratikRol
  /** Present for every staff role (sekreter / asistan / hasta_danismani); absent for the doctor. */
  personelId?: string
  /** SEKRETER-DENETIM-2026-11: every doctor this staff account actively works for (one entry for most staff). */
  hekimler?: { doktorId: string; personelId: string; rol: PersonelRol }[]
}

/** Request header the browser sends to pick which employing doctor a multi-doctor staff member acts for. */
export { HEKIM_SECIM_BASLIGI }
const PERSONEL_SATIR_SINIRI = 50
export const PERSONEL_KAPALI_MESAJI = 'Personel erişiminiz kapatılmış. Doktorunuzla görüşün.'

type PersonelSatiri = { id: string; doktor_id: string; aktif: boolean | null; rol: string | null; davet_kabul_edildi_at: string | null }

/**
 * Which active personel row a request acts through. One active row: that row. Several: the one whose doctor the header
 * names — and ONLY a doctor that actually employs this user; an unknown or foreign id never selects anything, it falls
 * back to the default. Default = the earliest accepted invite (stable across requests). Pure; exported for the tests.
 */
export function personelSecimi<T extends { doktor_id: string; aktif: boolean | null; davet_kabul_edildi_at: string | null }>(
  satirlar: readonly T[],
  secilenHekim: string | null | undefined,
): T | null {
  const aktifler = satirlar.filter((s) => s.aktif === true)
  if (aktifler.length === 0) return null
  if (aktifler.length === 1) return aktifler[0]
  const secim = String(secilenHekim || '').trim()
  const eslesen = secim ? aktifler.find((s) => String(s.doktor_id) === secim) : undefined
  if (eslesen) return eslesen
  return [...aktifler].sort((a, b) => String(a.davet_kabul_edildi_at || '').localeCompare(String(b.davet_kabul_edildi_at || '')) || String(a.doktor_id).localeCompare(String(b.doktor_id)))[0]
}

export async function pratikOturum(
  req: NextRequest
): Promise<PratikOturum | { hata: NextResponse }> {
  const auth = req.headers.get('authorization')
  const token = auth?.startsWith('Bearer ') ? auth.slice(7).trim() : ''
  const hata = () => ({ hata: NextResponse.json({ error: OTURUM_YOK }, { status: 401 }) })
  if (!token || token === 'null' || token === 'undefined') return hata()

  const supabase = servisSupabase()
  const { data, error } = await supabase.auth.getUser(token)
  if (error || !data.user) return hata()
  const user = data.user

  // SEKRETER-DENETIM-2026-11: one staff account may work for several doctors (a shared secretary, a Notya Klinik front
  // desk). Each doctor invites her separately, so she has one personel row per doctor. A `.maybeSingle()` here used to
  // fail on the second row and drop her into "the doctor of her own empty practice". Read every row of this user instead.
  const { data: personelSatirlari } = await supabase
    .from('personel')
    .select('id, doktor_id, aktif, rol, davet_kabul_edildi_at')
    .eq('user_id', user.id)
    .limit(PERSONEL_SATIR_SINIRI)
  const satirlar = (personelSatirlari || []) as PersonelSatiri[]
  const personelRow = personelSecimi(satirlar, req.headers.get(HEKIM_SECIM_BASLIGI))

  if (personelRow) {
    // A row written before migration 172 has rol 'sekreter' (the only value the old CHECK allowed).
    const hamRol = personelRow.rol ?? 'sekreter'
    if (!personelRoluMu(hamRol)) {
      return { hata: NextResponse.json({ error: 'Hesap rolü tanınmıyor. Doktorunuzla görüşün.' }, { status: 403 }) }
    }
    // Server-side role gate. The doctor and the (unchanged) secretary pass; asistan / hasta_danismani only
    // reach the paths listed for them in personelYetki.ts. UI hiding is cosmetic — this is the enforcement.
    const yol = req.nextUrl?.pathname ?? new URL(req.url).pathname
    const karar = yolIzniVarMi(hamRol, yol, req.method)
    if (!karar.izin) {
      return { hata: NextResponse.json({ error: ROL_ENGEL_MESAJI }, { status: 403 }) }
    }
    const hekimler = satirlar
      .filter((s) => s.aktif === true)
      .map((s) => ({ doktorId: String(s.doktor_id), personelId: String(s.id), rol: (personelRoluMu(s.rol ?? 'sekreter') ? (s.rol ?? 'sekreter') : 'sekreter') as PersonelRol }))
    return { user, supabase, doktorId: personelRow.doktor_id, rol: hamRol, personelId: personelRow.id, hekimler }
  }

  // MOBIL-PERSONEL-08: a staff account whose access was switched off (or removed) must not fall through as "the doctor of
  // her own empty practice". Staff accounts are marked at invite acceptance (user_metadata.personel); a doctor account is
  // never linked to a personel row (app/api/personel/kabul refuses doctor e-mails).
  if (satirlar.length > 0 || (user.user_metadata as Record<string, unknown> | undefined)?.personel === true) {
    return { hata: NextResponse.json({ error: PERSONEL_KAPALI_MESAJI }, { status: 403 }) }
  }

  return { user, supabase, doktorId: user.id, rol: 'doktor' }
}

export const ROL_ENGEL_MESAJI = 'Bu işlem için rolünüzün yetkisi yok.'

/** True for every staff role (secretary, assistant, patient liaison); false for the doctor. */
export function personelMi(oturum: Pick<PratikOturum, 'rol'>): boolean {
  return oturum.rol !== 'doktor'
}

/**
 * In-route capability check for routes that serve several roles with different field sets
 * (e.g. patient file: the liaison gets contact data only). Returns a 403 response, or null when allowed.
 */
export function yetkiYoksa(oturum: Pick<PratikOturum, 'rol'>, yetki: Yetki): NextResponse | null {
  if (izinVarMi(oturum.rol, yetki)) return null
  return NextResponse.json({ error: ROL_ENGEL_MESAJI }, { status: 403 })
}

/** Guard for routes a secretary must never reach (clinical notes, e-reçete, SGK, billing, staff mgmt). */
export function sadeceDoktor(oturum: PratikOturum): NextResponse | null {
  if (oturum.rol !== 'doktor') {
    return NextResponse.json({ error: 'Bu işlem yalnızca doktor hesabı içindir.' }, { status: 403 })
  }
  return null
}
