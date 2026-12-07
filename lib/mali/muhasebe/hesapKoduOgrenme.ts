/**
 * Notya Mali — learned hesap-kodu (account-code) suggestion. Magic-trio support for area #2.
 *
 * Pure. The müşavir's past *approved* expense vouchers are the only teacher: when Derya drafts a
 * voucher for a new gider belgesi she proposes the expense account the office itself has used for
 * that supplier / that keyword before, with a confidence she earned, not a guess.
 *
 * No I/O, no model call. The caller fetches the office's approved history (always filtered to the
 * signed-in müşavir — MÜKELLEF/tenant isolation lives at the query, never here) and passes it in.
 * Matching is Turkish-folded and token-based so "MIGROS TIC." and "Migros Ticaret" collapse together.
 */

export interface OgrenmeKaydi {
  /** Supplier / counterparty name as read from the document. */
  firmaAdi: string | null
  /** The account code the müşavir approved for it (Tek Düzen, e.g. "770.01", "153"). */
  hesapKodu: string
  /** When it was approved (ISO) — recency breaks ties, newer wins. */
  onayTarihi?: string | null
}

export interface HesapKoduOnerisi {
  hesapKodu: string
  /** 0..1. Share of matching history that agreed on this code, nudged by how much evidence there is. */
  guven: number
  /** How many approved records backed the winning code. */
  ornekSayisi: number
  gerekce: string
}

/** Turkish-fold + collapse to comparable tokens (drops company-form suffixes and punctuation). */
export function firmaAnahtari(ad: string | null | undefined): string {
  if (!ad) return ''
  const fold = ad
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/[çğöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ö: 'o', ş: 's', ü: 'u' })[c] ?? c)
  const stop = new Set(['as', 'ltd', 'sti', 'tic', 'san', 've', 'a', 'ş', 'aş', 'anonim', 'sirketi', 'limited', 'ticaret', 'sanayi'])
  return fold
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !stop.has(t))
    .sort()
    .join(' ')
    .trim()
}

/** Do two names share a meaningful token (so "migros market" ~ "migros ticaret")? */
function benzer(a: string, b: string): boolean {
  if (!a || !b) return false
  if (a === b) return true
  const at = new Set(a.split(' '))
  const bt = b.split(' ')
  return bt.some((t) => at.has(t))
}

/**
 * Suggest the expense account for a new document from the office's approved history.
 * Returns null when there is no comparable precedent (Derya then leaves the code blank for the
 * müşavir rather than guessing). `esikGuven` is the floor below which we return null.
 */
export function hesapKoduOner(
  firmaAdi: string | null,
  gecmis: OgrenmeKaydi[],
  esikGuven = 0.34,
): HesapKoduOnerisi | null {
  const hedef = firmaAnahtari(firmaAdi)
  if (!hedef) return null

  const eslesen = gecmis.filter((k) => benzer(firmaAnahtari(k.firmaAdi), hedef) && k.hesapKodu)
  if (!eslesen.length) return null

  // Tally codes; recency gives a small weight so a corrected newer code can overtake an old one.
  const now = Date.now()
  const puan = new Map<string, { agirlik: number; adet: number }>()
  for (const k of eslesen) {
    const yas = k.onayTarihi ? (now - new Date(k.onayTarihi).getTime()) / (1000 * 60 * 60 * 24) : 180
    const agirlik = 1 + Math.max(0, 1 - yas / 365) * 0.5 // 1.0..1.5, newer heavier
    const cur = puan.get(k.hesapKodu) ?? { agirlik: 0, adet: 0 }
    puan.set(k.hesapKodu, { agirlik: cur.agirlik + agirlik, adet: cur.adet + 1 })
  }

  let kazanan = ''
  let enAgirlik = 0
  let toplamAgirlik = 0
  for (const [kod, v] of puan) {
    toplamAgirlik += v.agirlik
    if (v.agirlik > enAgirlik) {
      enAgirlik = v.agirlik
      kazanan = kod
    }
  }

  const ornekSayisi = puan.get(kazanan)?.adet ?? 0
  // Confidence = agreement among matches, lightly discounted when there is very little evidence.
  const uzlasma = toplamAgirlik > 0 ? enAgirlik / toplamAgirlik : 0
  const kanitKatsayi = Math.min(1, eslesen.length / 3)
  const guven = Math.round(uzlasma * (0.6 + 0.4 * kanitKatsayi) * 100) / 100

  if (guven < esikGuven) return null

  return {
    hesapKodu: kazanan,
    guven,
    ornekSayisi,
    gerekce: `${firmaAdi ?? 'Bu tedarikçi'} için ${ornekSayisi} onaylı kayıtta ${kazanan} kullanılmış`,
  }
}
