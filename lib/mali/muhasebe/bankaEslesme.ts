/**
 * Notya Mali — banka/POS ekstre line classification + reconciliation. Magic-trio area #3 depth.
 *
 * Pure. Sits on top of the foundation parser (`ekstre.ts`, which already normalises every line to
 * signed kuruş with an idempotency key). This layer:
 *   1. `satiriSiniflandir` — labels each line (POS tahsilat, komisyon, kira, maaş, SGK, vergi,
 *      stopaj, faiz, EFT/havale, masraf, nakit çekim…) from its narrative, Turkish-folded.
 *   2. `satiriEslestir` — matches a line to a candidate document (Z raporu / fatura / fiş) by amount
 *      and date, respecting direction (credit→gelir belgesi, debit→gider belgesi).
 *   3. `mutabakatRaporu` — runs both over a statement and produces the reconciliation: matched,
 *      unmatched, and the lines to ASK THE MÜKELLEF about (unknown + unmatched). Differences are
 *      flagged (`fark: true`) so the console can paint them red — the engine never hides a gap.
 *
 * No I/O, no model call. Candidate docs are supplied by the caller (scoped to the müşavir/mükellef).
 */
import type { EkstreSatiri } from './ekstre'

export type BankaKategori =
  | 'pos_tahsilat'
  | 'komisyon'
  | 'eft_havale'
  | 'kira'
  | 'maas'
  | 'sgk'
  | 'vergi'
  | 'stopaj'
  | 'faiz'
  | 'masraf'
  | 'nakit_cekim'
  | 'bilinmiyor'

const ANAHTARLAR: { kategori: BankaKategori; re: RegExp }[] = [
  // komisyon before pos_tahsilat: "POS KOMİSYON" is a fee, not a collection.
  { kategori: 'komisyon', re: /komisyon|bsmv/ },
  { kategori: 'pos_tahsilat', re: /\bpos\b|uye\s?isyeri|kredi\s?karti\s?tahsil|sanal\s?pos|iyzico|param|payten/ },
  { kategori: 'kira', re: /kira/ },
  { kategori: 'maas', re: /maas|ucret\s?odeme|personel\s?odeme|bordro/ },
  { kategori: 'sgk', re: /sgk|sosyal\s?guvenlik|prim\s?odeme/ },
  { kategori: 'stopaj', re: /stopaj|tevkifat|muhtasar/ },
  { kategori: 'vergi', re: /vergi|kdv\s?odeme|gelir\s?idaresi|gib|damga/ },
  { kategori: 'faiz', re: /faiz|mevduat\s?getiri|repo/ },
  { kategori: 'nakit_cekim', re: /nakit\s?cekim|atm|para\s?cekme/ },
  { kategori: 'eft_havale', re: /\beft\b|havale|fast|virman|gelen\s?transfer|giden\s?transfer/ },
  { kategori: 'masraf', re: /masraf|islem\s?ucreti|hesap\s?isletim|ekstre\s?ucreti|kart\s?aidat/ },
]

/** Turkish-fold a narrative to ASCII lowercase for keyword matching. */
function fold(s: string): string {
  return (s ?? '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/[çğöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ö: 'o', ş: 's', ü: 'u' })[c] ?? c)
}

export interface Siniflama {
  kategori: BankaKategori
  guven: number
}

/** Label a line from its narrative. First keyword family to hit wins (ordered by specificity). */
export function satiriSiniflandir(satir: EkstreSatiri): Siniflama {
  const metin = fold(`${satir.etiket ?? ''} ${satir.aciklama ?? ''}`)
  for (const a of ANAHTARLAR) {
    if (a.re.test(metin)) return { kategori: a.kategori, guven: 0.8 }
  }
  return { kategori: 'bilinmiyor', guven: 0 }
}

export interface EslesmeAday {
  id: string
  tarih: string
  /** Document amount, integer kuruş, POSITIVE magnitude. */
  tutarKurus: number
  tur: 'z_raporu' | 'fatura' | 'fis'
  /** Does the document represent money IN (gelir) or OUT (gider)? */
  yon: 'giris' | 'cikis'
}

export type EslesmeDurumu = 'eslesti' | 'coklu' | 'eslesmedi'

export interface SatirEslesme {
  satir: EkstreSatiri
  siniflama: Siniflama
  durum: EslesmeDurumu
  aday: EslesmeAday | null
  adaylar: EslesmeAday[]
  /** True when the line could not be reconciled — the console paints it red. */
  fark: boolean
  /** True when Derya should ask the mükellef (unknown classification AND unmatched). */
  mukellefeSor: boolean
}

function gunFarki(a: string, b: string): number {
  const da = new Date(a).getTime()
  const db = new Date(b).getTime()
  if (isNaN(da) || isNaN(db)) return Infinity
  return Math.abs(da - db) / (1000 * 60 * 60 * 24)
}

/**
 * Match a line to a candidate document by amount (within `kurusTolerans`) and date (within
 * `gunTolerans` days — POS settles T+1..T+3), respecting direction. Returns 'coklu' when more than
 * one candidate fits, so the müşavir disambiguates rather than Derya picking one.
 */
export function satiriEslestir(
  satir: EkstreSatiri,
  adaylar: EslesmeAday[],
  opts: { gunTolerans?: number; kurusTolerans?: number } = {},
): { durum: EslesmeDurumu; aday: EslesmeAday | null; adaylar: EslesmeAday[] } {
  const gunTolerans = opts.gunTolerans ?? 3
  const kurusTolerans = opts.kurusTolerans ?? 1
  const yon: 'giris' | 'cikis' = satir.tutarKurus >= 0 ? 'giris' : 'cikis'
  const mutlak = Math.abs(satir.tutarKurus)

  const uygun = adaylar.filter(
    (a) => a.yon === yon && Math.abs(a.tutarKurus - mutlak) <= kurusTolerans && satir.tarih != null && gunFarki(satir.tarih, a.tarih) <= gunTolerans,
  )
  if (uygun.length === 1) return { durum: 'eslesti', aday: uygun[0], adaylar: uygun }
  if (uygun.length > 1) {
    // Prefer the nearest date; still report it as multi so the müşavir confirms.
    const sirali = [...uygun].sort((x, y) => gunFarki(satir.tarih!, x.tarih) - gunFarki(satir.tarih!, y.tarih))
    return { durum: 'coklu', aday: sirali[0], adaylar: sirali }
  }
  return { durum: 'eslesmedi', aday: null, adaylar: [] }
}

export interface MutabakatOzet {
  toplamSatir: number
  eslesen: number
  coklu: number
  eslesmeyen: number
  mukellefeSorulacak: number
  girisToplamKurus: number
  cikisToplamKurus: number
  kategoriDagilimi: Record<string, number>
}

export interface MutabakatRaporu {
  satirlar: SatirEslesme[]
  ozet: MutabakatOzet
  /** Human summary Derya speaks/writes. */
  mesaj: string
}

/** Reconcile a whole statement against the candidate documents. */
export function mutabakatRaporu(
  satirlar: EkstreSatiri[],
  adaylar: EslesmeAday[],
  opts: { gunTolerans?: number; kurusTolerans?: number } = {},
): MutabakatRaporu {
  const kategoriDagilimi: Record<string, number> = {}
  let girisToplamKurus = 0
  let cikisToplamKurus = 0

  const sonuc: SatirEslesme[] = satirlar.map((satir) => {
    const siniflama = satiriSiniflandir(satir)
    kategoriDagilimi[siniflama.kategori] = (kategoriDagilimi[siniflama.kategori] ?? 0) + 1
    if (satir.tutarKurus >= 0) girisToplamKurus += satir.tutarKurus
    else cikisToplamKurus += Math.abs(satir.tutarKurus)

    // Commissions/bank fees/interest are expected not to have a source document — not a "difference".
    const belgeGerekmez = siniflama.kategori === 'komisyon' || siniflama.kategori === 'masraf' || siniflama.kategori === 'faiz'
    const m = satiriEslestir(satir, adaylar, opts)
    const fark = !belgeGerekmez && m.durum !== 'eslesti'
    const mukellefeSor = m.durum === 'eslesmedi' && siniflama.kategori === 'bilinmiyor'
    return { satir, siniflama, durum: m.durum, aday: m.aday, adaylar: m.adaylar, fark, mukellefeSor }
  })

  const eslesen = sonuc.filter((s) => s.durum === 'eslesti').length
  const coklu = sonuc.filter((s) => s.durum === 'coklu').length
  const eslesmeyen = sonuc.filter((s) => s.durum === 'eslesmedi').length
  const mukellefeSorulacak = sonuc.filter((s) => s.mukellefeSor).length

  const ozet: MutabakatOzet = {
    toplamSatir: sonuc.length,
    eslesen,
    coklu,
    eslesmeyen,
    mukellefeSorulacak,
    girisToplamKurus,
    cikisToplamKurus,
    kategoriDagilimi,
  }

  const mesaj =
    sonuc.length === 0
      ? 'Ekstrede okunabilir hareket yok.'
      : `${sonuc.length} hareketten ${eslesen}'i belgeyle eşleşti` +
        (coklu ? `, ${coklu}'i birden çok belgeyle eşleşti (onay bekliyor)` : '') +
        (mukellefeSorulacak ? `, ${mukellefeSorulacak} hareket mükellefe sorulacak` : '') +
        '.'

  return { satirlar: sonuc, ozet, mesaj }
}
