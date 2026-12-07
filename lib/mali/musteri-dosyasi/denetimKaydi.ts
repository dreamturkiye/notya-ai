/**
 * MALI-MUSTERI-DOSYASI-01 — audit-log entry builder.
 *
 * The audit log (mali_islem_log) records kim/ne zaman/hangi mükellef/hangi işlem — as ids, counts,
 * enums and hashes ONLY. This builder STRIPS anything that looks like a secret or free-form content
 * before it can reach the row, so a careless caller cannot leak a credential or document text into
 * the audit trail. Enforced by denetimKaydi.test.ts.
 */
import { createHash } from 'crypto'

export type DenetimEylem =
  | 'is_kuyruga'
  | 'is_claim'
  | 'yetki_dogrula'
  | 'kimlik_coz'
  | 'kimlik_sakla'
  | 'kimlik_sil'
  | 'baglanti_kes'
  | 'sonuc_yaz'
  | 'onay'
  | 'red'
  | 'duzelt'
  | 'baglanti_test'
  | 'mudahale_gerekli'
  // MALI-EKIP-01 — office staff management events (mali_personel).
  | 'personel_davet'
  | 'personel_rol'
  | 'personel_aktif'
  | 'personel_kapsam'
  | 'personel_kaldir'
  // MALI-GOREV-01 — office task (görev) lifecycle events (mali_gorevler).
  | 'gorev_olustur'
  | 'gorev_durum'
  | 'gorev_ata'

export interface DenetimKaydi {
  musavir_id: string
  musteri_id?: string | null
  is_id?: string | null
  eylem: DenetimEylem
  detay: Record<string, number | string | boolean>
}

/** Keys whose VALUES must never be logged verbatim (secret-shaped). */
const YASAK_ANAHTAR = /(sifre|parola|password|secret|token|apikey|api_key|protect|kimlik|credential|iban|vkn|tckn|pin)/i
/** A value is "id-shaped/enum/short code" and safe; anything else that is a long free string is hashed. */
const GUVENLI_KISA = 40

export function sha256(s: string): string {
  return createHash('sha256').update(s, 'utf8').digest('hex')
}

/**
 * Sanitize a free-form detail object into log-safe fields:
 *  - secret-shaped keys → replaced with a `*_hash` of the value (so you can correlate without the value)
 *  - long strings → replaced with `<key>_hash`
 *  - numbers/booleans/short codes → kept as-is
 */
export function detayTemizle(ham: Record<string, unknown>): Record<string, number | string | boolean> {
  const out: Record<string, number | string | boolean> = {}
  for (const [k, v] of Object.entries(ham)) {
    if (v === null || v === undefined) continue
    if (typeof v === 'number' || typeof v === 'boolean') {
      out[k] = v
      continue
    }
    if (typeof v === 'string') {
      if (YASAK_ANAHTAR.test(k)) {
        out[`${k}_hash`] = sha256(v)
      } else if (v.length > GUVENLI_KISA) {
        out[`${k}_hash`] = sha256(v)
      } else {
        out[k] = v
      }
      continue
    }
    // objects / arrays → never logged verbatim; record a stable hash + count only
    try {
      const s = JSON.stringify(v)
      out[`${k}_hash`] = sha256(s)
      if (Array.isArray(v)) out[`${k}_sayi`] = v.length
    } catch {
      /* ignore unserializable */
    }
  }
  return out
}

export function denetimKaydiOlustur(input: {
  musavir_id: string
  musteri_id?: string | null
  is_id?: string | null
  eylem: DenetimEylem
  detay?: Record<string, unknown>
}): DenetimKaydi {
  return {
    musavir_id: input.musavir_id,
    musteri_id: input.musteri_id ?? null,
    is_id: input.is_id ?? null,
    eylem: input.eylem,
    detay: detayTemizle(input.detay ?? {}),
  }
}
