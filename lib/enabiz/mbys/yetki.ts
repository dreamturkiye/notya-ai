/**
 * SEKRETER-01 (Kaan, 2026-11-30) — who may fill the FULL MBYS package (identity + muayene + tanılar) and run
 * "Muayeneyi Bildir" for a doctor.
 *
 *   doktor                          → always (his own practice).
 *   sekreter, switch ON             → yes, for the doctor whose personel row has the switch (personel.mbys_bildirim),
 *                                     i.e. the doctor this request acts for (pratikOturum.doktorId / personelId).
 *   sekreter, switch OFF            → no: identity part only, exactly as before SEKRETER-01.
 *   asistan / hasta_danismani       → no (the switch is offered for secretaries only).
 *
 * The switch is read on every request from the row pratikOturum selected (id AND doktor_id), so turning it off takes
 * effect on the next request. A read error answers "no" (fail closed).
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import type { PratikRol } from '@/lib/doktor/personelYetki'

export const MBYS_YETKI_YOK_MESAJI = 'MBYS bildirimi için hekiminizin izni gerekli (Ayarlar › Personel).'

/** Pure part, for the tests and the UI. */
export function mbysTamYetkiKarari(rol: PratikRol, sekreterAnahtari: boolean): boolean {
  if (rol === 'doktor') return true
  return rol === 'sekreter' && sekreterAnahtari === true
}

export async function mbysTamYetki(
  supabase: SupabaseClient,
  o: { rol: PratikRol; doktorId: string; personelId?: string },
): Promise<boolean> {
  if (o.rol === 'doktor') return true
  if (o.rol !== 'sekreter' || !o.personelId) return false
  try {
    const { data, error } = await supabase
      .from('personel')
      .select('mbys_bildirim, aktif')
      .eq('id', o.personelId)
      .eq('doktor_id', o.doktorId)
      .maybeSingle()
    if (error || !data) return false
    const r = data as { mbys_bildirim?: unknown; aktif?: unknown }
    return mbysTamYetkiKarari(o.rol, r.aktif === true && r.mbys_bildirim === true)
  } catch {
    return false
  }
}
