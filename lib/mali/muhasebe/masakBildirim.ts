/**
 * Notya Mali — MASAK bildirim TASLAĞI (şüpheli işlem + nakit). Area #7 depth.
 *
 * Pure. Turns detected cash-threshold crossings and suspicious patterns (`masakDesen` /
 * `masakEngine`) into a review-ready bildirim draft for the müşavir. It does NOT file — MASAK
 * filing happens on MASAK's own portal (no public API), so the draft ends in a "MASAK portalından
 * bildirilecek" state. Dayanak: 5549 sayılı Kanun + MASAK Genel Tebliğleri.
 */
import type { MasakIslem } from '@/lib/mali/masakEngine'
import { masakDesenBul, NAKIT_SINIRI, type MasakDesen } from './masakDesen'

export type BildirimTuru = 'supheli_islem' | 'nakit_islem'

export interface MasakBildirimTaslak {
  tur: BildirimTuru
  musteriId: string
  müşteriAdi: string
  gun: string
  tutar: number
  gerekce: string[]
  yasalDayanak: string[]
  /** Review-only; filing is manual on the MASAK portal. */
  durum: 'taslak_bildirilecek'
}

export interface MasakBildirimSonuc {
  taslaklar: MasakBildirimTaslak[]
  desenler: MasakDesen[]
  ozet: string
}

/** Build MASAK bildirim drafts from a period's transactions. */
export function masakBildirimUret(islemler: MasakIslem[]): MasakBildirimSonuc {
  const taslaklar: MasakBildirimTaslak[] = []

  // 1) Single cash transactions at/above the threshold → nakit işlem bildirimi.
  for (const t of islemler) {
    if ((t.islemTipi === 'nakit_tahsilat' || t.islemTipi === 'nakit_odeme') && t.tutar >= NAKIT_SINIRI) {
      taslaklar.push({
        tur: 'nakit_islem',
        musteriId: t.musteriId,
        müşteriAdi: t.müşteriAdi,
        gun: (t.tarih ?? '').slice(0, 10),
        tutar: t.tutar,
        gerekce: [`${t.tutar.toLocaleString('tr-TR')} TL nakit işlem — 30.000 TL sınırında/üzerinde`],
        yasalDayanak: ['5549 s.K.', 'MASAK Genel Tebliği (nakit işlem bildirimi)'],
        durum: 'taslak_bildirilecek',
      })
    }
  }

  // 2) Suspicious patterns (structuring/clustering) → şüpheli işlem bildirimi.
  const desenler = masakDesenBul(islemler)
  for (const d of desenler) {
    if (d.ciddiyet === 'yuksek') {
      taslaklar.push({
        tur: 'supheli_islem',
        musteriId: d.musteriId,
        müşteriAdi: d.müşteriAdi,
        gun: d.gun,
        tutar: d.toplamTutar,
        gerekce: [d.mesaj],
        yasalDayanak: d.yasalDayanak,
        durum: 'taslak_bildirilecek',
      })
    }
  }

  const sup = taslaklar.filter((t) => t.tur === 'supheli_islem').length
  const nak = taslaklar.filter((t) => t.tur === 'nakit_islem').length
  const ozet = taslaklar.length
    ? `${taslaklar.length} MASAK bildirim taslağı hazır (${sup} şüpheli işlem, ${nak} nakit) — MASAK portalından bildirilecek.`
    : 'Bu dönem MASAK bildirimi gerektiren işlem tespit edilmedi.'

  return { taslaklar, desenler, ozet }
}
