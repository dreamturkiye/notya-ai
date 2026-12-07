/**
 * Notya Mali — Derya revizyon öğrenme (müşavirin düzeltmelerinden öğrenme). Area #8.
 *
 * Same mechanism as the doctor-side SOAP-revision learning (Ayşe): observe Derya's draft vs the
 * müşavir's approved final, extract the delta, and turn it into evidence that improves the next draft.
 * It REUSES the shared free-text diff engine (`lib/doktor/ogrenme/duzeltmeAnaliz`) for the description
 * field, and for the STRUCTURED mali fields (hesap kodu, KDV oranı) it produces learning records —
 * a hesap-kodu correction flows straight into the learned-account store (`hesapKoduOgrenme`), closing
 * the loop. Pure.
 */
import { duzeltmeAnaliz } from '@/lib/doktor/ogrenme/duzeltmeAnaliz'
import type { OgrenmeKaydi } from '@/lib/mali/muhasebe/hesapKoduOgrenme'

export interface MaliTaslakAlanlari {
  firmaAdi?: string | null
  hesapKodu?: string | null
  kdvOrani?: number | null
  aciklama?: string | null
}

export type MaliRevizyonAlan = 'hesapKodu' | 'kdvOrani' | 'aciklama'

export interface MaliRevizyonDelta {
  alan: MaliRevizyonAlan
  oncesi: string
  sonrasi: string
  tur: 'yapisal' | 'metin'
}

/** Compare Derya's draft with the müşavir-approved final; return the mali-field deltas. */
export function maliRevizyonAnaliz(taslak: MaliTaslakAlanlari, onaylanan: MaliTaslakAlanlari): MaliRevizyonDelta[] {
  const deltalar: MaliRevizyonDelta[] = []

  if (taslak.hesapKodu != null && onaylanan.hesapKodu != null && taslak.hesapKodu !== onaylanan.hesapKodu) {
    deltalar.push({ alan: 'hesapKodu', oncesi: String(taslak.hesapKodu), sonrasi: String(onaylanan.hesapKodu), tur: 'yapisal' })
  }
  if (taslak.kdvOrani != null && onaylanan.kdvOrani != null && taslak.kdvOrani !== onaylanan.kdvOrani) {
    deltalar.push({ alan: 'kdvOrani', oncesi: String(taslak.kdvOrani), sonrasi: String(onaylanan.kdvOrani), tur: 'yapisal' })
  }
  // Free-text açıklama → reuse the shared SOAP-revision text engine (mapped to one field).
  if (taslak.aciklama && onaylanan.aciklama && taslak.aciklama !== onaylanan.aciklama) {
    const satirDeltalar = duzeltmeAnaliz({ degerlendirme: taslak.aciklama }, { degerlendirme: onaylanan.aciklama })
    if (satirDeltalar.length) {
      deltalar.push({ alan: 'aciklama', oncesi: taslak.aciklama, sonrasi: onaylanan.aciklama, tur: 'metin' })
    }
  }
  return deltalar
}

/**
 * Turn a hesap-kodu correction into a learning record for the office's learned-account store, so the
 * next draft for this supplier proposes what the müşavir actually used. Returns null for non-account
 * deltas (those become memory notes, not account records).
 */
export function revizyondanOgrenme(
  firmaAdi: string | null,
  deltalar: MaliRevizyonDelta[],
  onayTarihi: string = new Date().toISOString(),
): OgrenmeKaydi | null {
  const hk = deltalar.find((d) => d.alan === 'hesapKodu')
  if (!hk) return null
  return { firmaAdi, hesapKodu: hk.sonrasi, onayTarihi }
}

/** Short, müşavir-facing note of what Derya learned from this revision (for the colleague memory). */
export function revizyonNotu(deltalar: MaliRevizyonDelta[]): string | null {
  if (!deltalar.length) return null
  const parcalar = deltalar.map((d) => {
    if (d.alan === 'hesapKodu') return `hesap kodunu ${d.oncesi} yerine ${d.sonrasi} kullanıyorsunuz`
    if (d.alan === 'kdvOrani') return `KDV oranını %${d.oncesi} yerine %${d.sonrasi} giriyorsunuz`
    return 'açıklama üslubunuzu not aldım'
  })
  return `Not aldım: ${parcalar.join('; ')}.`
}
