/**
 * MALI-EKIP-01 — append-only audit of office-staff invites, role changes, (de)activations, scope
 * changes and removals. Reuses the mali audit trail (mali_islem_log) and the same sanitizer
 * (denetimKaydi.ts) as the rest of the mali vertical, so a careless caller cannot leak a secret into
 * the log — ids/counts/enums/hashes ONLY. Best effort: never block the action it records (the table
 * or the eylem is unavailable before migration 236 → the insert simply fails and is ignored).
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { denetimKaydiOlustur, type DenetimEylem } from '../musteri-dosyasi/denetimKaydi'

export type MaliPersonelOlayi = Extract<
  DenetimEylem,
  'personel_davet' | 'personel_rol' | 'personel_aktif' | 'personel_kapsam' | 'personel_kaldir'
>

export async function maliPersonelGunlugeYaz(
  sb: SupabaseClient,
  g: {
    musavirId: string
    personelId?: string | null
    olay: MaliPersonelOlayi
    detay?: Record<string, unknown>
  },
): Promise<void> {
  try {
    await sb.from('mali_islem_log').insert(
      denetimKaydiOlustur({
        musavir_id: g.musavirId,
        // personel_id is carried in detay (the log's is_id column is for worker jobs); detay is sanitized.
        eylem: g.olay,
        detay: { ...(g.detay ?? {}), personel_id: g.personelId ?? '' },
      }),
    )
  } catch {
    /* table / eylem missing (236 not applied) or transient — never block the action */
  }
}
