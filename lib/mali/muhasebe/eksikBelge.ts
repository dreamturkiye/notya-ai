/**
 * Notya Mali — eksik belge tespiti + Derya hatırlatması. Area #4 depth (belge toplama + portal).
 *
 * Pure. Each işletme (business) type has an expected monthly document set; given what actually
 * arrived this period, Derya works out what is missing and writes the reminder the müşavir sends the
 * mükellef (one tap, no phone call). No I/O — the caller supplies received types and the mükellef
 * name. The expected-set table mirrors the ingestion page's işletme profiles, in canonical belge_turu.
 */

export type BelgeTuru = 'z_raporu' | 'efatura' | 'kagit_fatura' | 'banka' | 'puantaj' | 'kira'

export interface BeklenenBelge {
  turu: BelgeTuru
  ad: string
  /** Rough expected monthly count — 'gunluk' documents are flagged when the month looks short. */
  siklik: 'gunluk' | 'aylik'
}

/** Expected monthly document set per business type (mirrors ISLETME_TIPLERI on the upload screen). */
export const ISLETME_BEKLENEN: Record<string, BeklenenBelge[]> = {
  kafe: [
    { turu: 'z_raporu', ad: 'Günlük Z Raporu', siklik: 'gunluk' },
    { turu: 'kagit_fatura', ad: 'Malzeme/gider faturaları', siklik: 'aylik' },
    { turu: 'puantaj', ad: 'Personel puantajı', siklik: 'aylik' },
    { turu: 'kira', ad: 'Kira makbuzu', siklik: 'aylik' },
    { turu: 'banka', ad: 'POS/banka ekstresi', siklik: 'aylik' },
  ],
  kuafor: [
    { turu: 'z_raporu', ad: 'Günlük Z Raporu', siklik: 'gunluk' },
    { turu: 'kira', ad: 'Kira makbuzu', siklik: 'aylik' },
    { turu: 'kagit_fatura', ad: 'Malzeme faturaları', siklik: 'aylik' },
    { turu: 'puantaj', ad: 'Personel puantajı', siklik: 'aylik' },
  ],
  butik: [
    { turu: 'z_raporu', ad: 'Z Raporu', siklik: 'gunluk' },
    { turu: 'efatura', ad: 'e-Fatura / e-Arşiv', siklik: 'aylik' },
    { turu: 'kagit_fatura', ad: 'Tedarikçi faturaları', siklik: 'aylik' },
    { turu: 'banka', ad: 'Banka ekstresi', siklik: 'aylik' },
    { turu: 'puantaj', ad: 'Personel puantajı', siklik: 'aylik' },
  ],
  market: [
    { turu: 'z_raporu', ad: 'Günlük Z Raporu', siklik: 'gunluk' },
    { turu: 'kagit_fatura', ad: 'Tedarikçi faturaları', siklik: 'aylik' },
    { turu: 'banka', ad: 'Banka/POS ekstresi', siklik: 'aylik' },
  ],
  hizmet: [
    { turu: 'efatura', ad: 'Hizmet faturaları', siklik: 'aylik' },
    { turu: 'kagit_fatura', ad: 'Masraf fişleri', siklik: 'aylik' },
    { turu: 'banka', ad: 'Banka ekstresi', siklik: 'aylik' },
    { turu: 'puantaj', ad: 'Personel puantajı', siklik: 'aylik' },
  ],
}

/** Map a mükellef's faaliyet alanı free text to an işletme-tipi key for the expected-doc set. */
export function isletmeTipiCoz(faaliyet: string | null | undefined): string {
  const f = (faaliyet || '').toLocaleLowerCase('tr-TR')
  if (/kafe|restoran|lokanta|yeme/.test(f)) return 'kafe'
  if (/kuaf|berber|güzel|guzel|estetik/.test(f)) return 'kuafor'
  if (/butik|giyim|tekstil|mağaza|magaza/.test(f)) return 'butik'
  if (/market|bakkal|gıda|gida|şarküteri|sarkuteri/.test(f)) return 'market'
  return 'hizmet'
}

export interface EksikRapor {
  eksikler: BeklenenBelge[]
  gelenTurler: BelgeTuru[]
  /** Derya-written reminder text for the mükellef; null when nothing is missing. */
  hatirlatma: string | null
}

/**
 * Compare expected vs received for the period. `gelenTurler` is the set of belge_turu received.
 * `zRaporGun` (optional): how many distinct Z-report days arrived — a daily business with very few
 * days is flagged as "günlük Z raporları eksik görünüyor" even if at least one came.
 */
export function eksikBelgeBul(
  isletmeTipi: string,
  gelenTurler: BelgeTuru[],
  mukellefAdi: string,
  opts: { zRaporGun?: number; ayGunSayisi?: number } = {},
): EksikRapor {
  const beklenen = ISLETME_BEKLENEN[isletmeTipi] ?? ISLETME_BEKLENEN.hizmet
  const gelen = new Set(gelenTurler)
  const eksikler = beklenen.filter((b) => !gelen.has(b.turu))

  // Daily Z-report sparseness: a kafe/market that sent only a handful of days is effectively missing.
  const zBeklenir = beklenen.some((b) => b.turu === 'z_raporu')
  const gunBeklenen = opts.ayGunSayisi ?? 26 // ~working days
  if (zBeklenir && gelen.has('z_raporu') && opts.zRaporGun != null && opts.zRaporGun < gunBeklenen * 0.5) {
    eksikler.unshift({ turu: 'z_raporu', ad: `Eksik günlerin Z raporları (bu dönem ${opts.zRaporGun} gün geldi)`, siklik: 'gunluk' })
  }

  if (!eksikler.length) return { eksikler: [], gelenTurler, hatirlatma: null }

  const liste = eksikler.map((e) => `• ${e.ad}`).join('\n')
  const hatirlatma =
    `Merhaba${mukellefAdi ? ' ' + mukellefAdi : ''}, bu dönem muhasebenizi tamamlamam için şu belgeler eksik:\n${liste}\n` +
    `Uygun olduğunuzda portaldan yükleyebilir ya da bana iletebilirsiniz. Teşekkürler. — Uzman Derya Yılmaz`

  return { eksikler, gelenTurler, hatirlatma }
}
