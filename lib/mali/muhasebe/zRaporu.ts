/**
 * Notya Mali — Z Raporu (ÖKC günlük kapanışı) → fiş/yevmiye taslağı engine. Magic-trio area #1.
 *
 * Pure. Takes the structured Z-report fields read by `lib/ingestion/pipeline.ts` (date, Z no, the
 * per-rate KDV breakdown, cash/card split) and produces:
 *   1. `zRaporuDogrula` — dip-toplam (foot) validation: Σ(matrah+KDV) over the rate rows must equal
 *      the reported daily total, nakit+kart must equal the total, and every rate must be a legal
 *      KDV rate. Flags the exact mismatch — nothing is "corrected" silently.
 *   2. `zRaporuFisTaslagi` — a balanced sales voucher (debit Kasa + POS, credit 600/391 per rate).
 *      **borç = alacak or it throws `FisDengeHatasi`** (reuses the trio's money + voucher types).
 *
 * All money is integer kuruş; arithmetic goes through `lib/accounting/ledger/money`, never floats.
 * This is a draft the müşavir reviews — it posts nothing on its own (posting is gated on MALI-ORKA-01
 * / MALI-DBS-01, see docs/OPEN-COMMITMENTS.md).
 */
import { addKurus, assertKurus, roundKurus } from '@/lib/accounting/ledger/money'
import { hesapAdi } from './hesapPlani'
import { FisDengeHatasi, type Fis, type FisSatiri } from './fisMotoru'

/** Legal Turkish KDV rates, in basis points (2024+). */
export const YASAL_KDV_BP = [100, 1000, 2000] as const

export interface ZKdvSatiri {
  /** KDV rate in basis points (100 = %1, 1000 = %10, 2000 = %20). */
  oranBp: number
  /** Taxable base for this rate, integer kuruş. */
  matrahKurus: number
  /** KDV amount for this rate, integer kuruş. */
  kdvKurus: number
}

export interface ZRaporuGirdi {
  tarih: string
  belgeNo: string | null
  firmaAdi?: string | null
  /** KDV breakdown, one row per rate. */
  kdvDetay: ZKdvSatiri[]
  /** Reported KDV-inclusive daily total (if the device printed a grand total). */
  toplamKurus?: number | null
  /** Cash part of the daily take, integer kuruş. */
  nakitKurus?: number | null
  /** Card/POS part of the daily take, integer kuruş. */
  kartKurus?: number | null
  hesaplar?: Partial<ZHesaplar>
}

export interface ZHesaplar {
  kasa: string
  /** POS / card slips in transit (Diğer Hazır Değerler). */
  pos: string
  satisGelir: string
  hesaplananKdv: string
}

export const Z_VARSAYILAN_HESAPLAR: ZHesaplar = {
  kasa: '100',
  pos: '108',
  satisGelir: '600',
  hesaplananKdv: '391',
}

export interface ZDogrulamaSonuc {
  gecerli: boolean
  /** Σ(matrah+KDV) over the rate rows, integer kuruş — the computed foot. */
  hesaplananToplamKurus: number
  matrahToplamKurus: number
  kdvToplamKurus: number
  /** Blocking problems (HATA): the draft must not be auto-posted while any exists. */
  hatalar: string[]
  /** Non-blocking notes (UYARI). */
  uyarilar: string[]
}

function bpYuzde(bp: number): string {
  return `%${(bp / 100).toString().replace('.', ',')}`
}

/** Is a KDV rate (bp) one of the legal rates? */
export function zOraniYasal(oranBp: number): boolean {
  return (YASAL_KDV_BP as readonly number[]).includes(oranBp)
}

/**
 * Dip-toplam (foot) validation. Pure. Never mutates the input. A one-kuruş tolerance absorbs the
 * device's own rounding across rate rows; anything larger is a real HATA.
 */
export function zRaporuDogrula(girdi: ZRaporuGirdi): ZDogrulamaSonuc {
  const hatalar: string[] = []
  const uyarilar: string[] = []

  if (!girdi.kdvDetay.length) hatalar.push('HATA: KDV kırılımı yok — matrah/KDV oranlara ayrılmamış')

  let matrahToplamKurus = 0
  let kdvToplamKurus = 0
  for (const s of girdi.kdvDetay) {
    assertKurus(s.matrahKurus, 'matrah')
    assertKurus(s.kdvKurus, 'kdv')
    if (!zOraniYasal(s.oranBp)) {
      hatalar.push(`HATA: Geçersiz KDV oranı ${bpYuzde(s.oranBp)} (yasal: %1 %10 %20)`)
    } else {
      // Expected KDV for this base at this rate, within a kuruş of what the device printed.
      const beklenen = roundKurus((s.matrahKurus * s.oranBp) / 10000)
      if (Math.abs(beklenen - s.kdvKurus) > 1) {
        hatalar.push(`HATA: ${bpYuzde(s.oranBp)} satırında KDV tutarsız — matrah için beklenen ${beklenen}, rapor ${s.kdvKurus} kuruş`)
      }
    }
    matrahToplamKurus = addKurus(matrahToplamKurus, s.matrahKurus)
    kdvToplamKurus = addKurus(kdvToplamKurus, s.kdvKurus)
  }

  const hesaplananToplamKurus = addKurus(matrahToplamKurus, kdvToplamKurus)

  if (girdi.toplamKurus != null) {
    assertKurus(girdi.toplamKurus, 'toplam')
    if (Math.abs(girdi.toplamKurus - hesaplananToplamKurus) > 1) {
      hatalar.push(`HATA: Dip toplam tutmuyor — satırlar ${hesaplananToplamKurus}, rapor toplamı ${girdi.toplamKurus} kuruş`)
    }
  }

  const nakit = girdi.nakitKurus ?? null
  const kart = girdi.kartKurus ?? null
  if (nakit != null && kart != null) {
    assertKurus(nakit, 'nakit')
    assertKurus(kart, 'kart')
    if (Math.abs(addKurus(nakit, kart) - hesaplananToplamKurus) > 1) {
      hatalar.push(`HATA: Nakit+kart (${addKurus(nakit, kart)}) günlük toplamdan (${hesaplananToplamKurus}) farklı — tahsilat eksik`)
    }
  } else if (nakit == null && kart == null) {
    uyarilar.push('UYARI: Nakit/kart dağılımı okunamadı — tahsilat tamamı kasaya varsayıldı')
  }

  if (!girdi.belgeNo) uyarilar.push('EKSIK: Z rapor numarası yok — ÖKC kaydıyla eşleştirilemiyor')

  return {
    gecerli: hatalar.length === 0,
    hesaplananToplamKurus,
    matrahToplamKurus,
    kdvToplamKurus,
    hatalar,
    uyarilar,
  }
}

function satir(kod: string, borc: number, alacak: number, aciklama?: string): FisSatiri {
  return { hesapKodu: kod, hesapAdi: hesapAdi(kod), borcKurus: borc, alacakKurus: alacak, aciklama }
}

/**
 * Build the day's sales voucher from a validated Z report. Debit side is the collection (Kasa for
 * cash, 108 for card slips); credit side is revenue (600) and output VAT (391), one line per rate.
 * When no cash/card split is available the whole take is debited to Kasa.
 *
 * Throws `FisDengeHatasi` if it does not balance (it always should — the credit foot is the day's
 * total — so an imbalance means the input failed validation; callers run `zRaporuDogrula` first).
 */
export function zRaporuFisTaslagi(girdi: ZRaporuGirdi): Fis {
  const h: ZHesaplar = { ...Z_VARSAYILAN_HESAPLAR, ...(girdi.hesaplar ?? {}) }
  const satirlar: FisSatiri[] = []

  const matrahToplam = addKurus(...girdi.kdvDetay.map((s) => assertKurus(s.matrahKurus, 'matrah')))
  const kdvToplam = addKurus(...girdi.kdvDetay.map((s) => assertKurus(s.kdvKurus, 'kdv')))
  const gunlukToplam = addKurus(matrahToplam, kdvToplam)

  // Debit: collection split.
  const nakit = girdi.nakitKurus ?? null
  const kart = girdi.kartKurus ?? null
  if (nakit != null && kart != null) {
    if (nakit > 0) satirlar.push(satir(h.kasa, nakit, 0, 'Günlük nakit tahsilat'))
    if (kart > 0) satirlar.push(satir(h.pos, kart, 0, 'Günlük kart (POS) tahsilat'))
  } else {
    satirlar.push(satir(h.kasa, gunlukToplam, 0, 'Günlük tahsilat'))
  }

  // Credit: revenue + output VAT per rate.
  for (const s of girdi.kdvDetay) {
    if (s.matrahKurus > 0) satirlar.push(satir(h.satisGelir, 0, s.matrahKurus, `Yurtiçi satış ${bpYuzde(s.oranBp)}`))
    if (s.kdvKurus > 0) satirlar.push(satir(h.hesaplananKdv, 0, s.kdvKurus, `Hesaplanan KDV ${bpYuzde(s.oranBp)}`))
  }

  const borcToplamKurus = addKurus(...satirlar.map((s) => s.borcKurus))
  const alacakToplamKurus = addKurus(...satirlar.map((s) => s.alacakKurus))
  const dengeli = borcToplamKurus === alacakToplamKurus
  if (!dengeli) throw new FisDengeHatasi(borcToplamKurus, alacakToplamKurus)

  return {
    yon: 'satis',
    tarih: girdi.tarih,
    aciklama: `Z Raporu ${girdi.belgeNo ?? ''} — günlük satış`.trim(),
    satirlar,
    borcToplamKurus,
    alacakToplamKurus,
    dengeli,
  }
}

/**
 * Map the pipeline's loose extraction JSON (TRY numbers, percent rates) onto a strict kuruş/bp
 * `ZRaporuGirdi`. Tolerant: unreadable fields drop out and surface in validation, nothing is
 * invented. `kdvDetay` on the analiz is expected as `[{ oran, matrah, kdv }]` (TRY); when absent it
 * falls back to the single top-level rate/base/VAT triple.
 */
export function zRaporuGirdiHazirla(analiz: Record<string, unknown>): ZRaporuGirdi {
  const tl = (v: unknown): number | null => {
    if (v == null || v === '') return null
    const n = typeof v === 'number' ? v : Number(String(v).replace(/[^\d.-]/g, ''))
    return Number.isFinite(n) ? roundKurus(n * 100) : null
  }
  const bp = (v: unknown): number | null => {
    if (v == null || v === '') return null
    const n = typeof v === 'number' ? v : Number(String(v).replace(/[^\d.,]/g, '').replace(',', '.'))
    return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null
  }

  const detayHam = Array.isArray(analiz.kdvDetay) ? (analiz.kdvDetay as Record<string, unknown>[]) : []
  let kdvDetay: ZKdvSatiri[] = detayHam
    .map((d) => ({ oranBp: bp(d.oran ?? d.oranBp ?? d.kdvOrani), matrahKurus: tl(d.matrah ?? d.matrahKurus), kdvKurus: tl(d.kdv ?? d.kdvKurus) }))
    .filter((d): d is ZKdvSatiri => d.oranBp != null && d.matrahKurus != null && d.kdvKurus != null)

  if (!kdvDetay.length) {
    const oranBp = bp(analiz.kdvOrani)
    const matrahKurus = tl(analiz.kdvHaricTutar)
    const kdvKurus = tl(analiz.kdvTutari)
    if (oranBp != null && matrahKurus != null && kdvKurus != null) {
      kdvDetay = [{ oranBp, matrahKurus, kdvKurus }]
    }
  }

  return {
    tarih: typeof analiz.tarih === 'string' ? analiz.tarih : '',
    belgeNo: typeof analiz.belgeNo === 'string' ? analiz.belgeNo : null,
    firmaAdi: typeof analiz.firmaAdi === 'string' ? analiz.firmaAdi : null,
    kdvDetay,
    toplamKurus: tl(analiz.toplamTutar),
    nakitKurus: tl(analiz.nakit),
    kartKurus: tl(analiz.krediKarti),
  }
}
