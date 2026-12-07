/**
 * Notya Mali — serbest meslek makbuzu (e-SMM) + tevkifat/stopaj fiş taslağı. Area #2 depth.
 *
 * Pure. An e-SMM received by the client (service buyer) splits into: gider matrahı + indirilecek KDV
 * (debit), GV stopajı (GVK 94) + KDV tevkifatı → 360 Ödenecek Vergi (credit, withheld by the payer),
 * and the net paid to the freelancer → 320 (credit). **borç = alacak or it throws** (reuses the trio
 * money + voucher types). Integer kuruş.
 *
 * Rates are a date-ranged, cited table (koda gömülmez) — confirm against the current GVK 94 and the
 * KDV Genel Uygulama Tebliği; add a row when the law changes.
 */
import { addKurus, assertKurus, roundKurus } from '@/lib/accounting/ledger/money'
import { hesapAdi } from './hesapPlani'
import { FisDengeHatasi, type Fis, type FisSatiri } from './fisMotoru'

/** GVK 94 income-tax withholding (stopaj) rates, basis points. Confirm vs current GVK 94. */
export const STOPAJ_ORANLARI: Record<string, { oranBp: number; dayanak: string }> = {
  serbest_meslek: { oranBp: 2000, dayanak: 'GVK 94/2 — serbest meslek %20' },
  kira_isyeri: { oranBp: 2000, dayanak: 'GVK 94/5 — işyeri kira %20' },
  yillara_sari_insaat: { oranBp: 500, dayanak: 'GVK 94/3 — yıllara sari inşaat %5' },
}

/** Common KDV tevkifat ratios (pay/payda), KDV Genel Uygulama Tebliği. Confirm vs current tebliğ. */
export const KDV_TEVKIFAT_ORANLARI: Record<string, { pay: number; payda: number; dayanak: string }> = {
  serbest_meslek: { pay: 5, payda: 10, dayanak: 'KDV GUT — serbest meslek 5/10 (uygulanan işlerde)' },
  yapim_isleri: { pay: 4, payda: 10, dayanak: 'KDV GUT — yapım işleri 4/10' },
  temizlik: { pay: 9, payda: 10, dayanak: 'KDV GUT — temizlik 9/10' },
  danismanlik: { pay: 5, payda: 10, dayanak: 'KDV GUT — etüt/danışmanlık 5/10' },
}

/** Withheld KDV (tevkifat) = KDV * pay/payda, rounded to kuruş. */
export function kdvTevkifatHesapla(kdvKurus: number, pay: number, payda: number): number {
  assertKurus(kdvKurus, 'kdv')
  if (payda <= 0 || pay < 0 || pay > payda) return 0
  return roundKurus((kdvKurus * pay) / payda)
}

export interface SerbestMeslekGirdi {
  tarih: string
  firmaAdi: string | null
  belgeNo: string | null
  /** Brüt serbest meslek bedeli (matrah), integer kuruş. */
  matrahKurus: number
  kdvKurus: number
  /** Income-tax withholding type (default serbest_meslek). */
  stopajTuru?: keyof typeof STOPAJ_ORANLARI
  /** KDV tevkifat type (optional — many e-SMM have no KDV tevkifat). */
  kdvTevkifatTuru?: keyof typeof KDV_TEVKIFAT_ORANLARI | null
  /** Expense account (default 770). */
  giderHesabi?: string
}

export interface SerbestMeslekTaslak {
  fis: Fis
  stopajKurus: number
  kdvTevkifatKurus: number
  netOdemeKurus: number
  notlar: string[]
}

function satir(kod: string, borc: number, alacak: number, aciklama?: string): FisSatiri {
  return { hesapKodu: kod, hesapAdi: hesapAdi(kod), borcKurus: borc, alacakKurus: alacak, aciklama }
}

export function serbestMeslekFisTaslagi(g: SerbestMeslekGirdi): SerbestMeslekTaslak {
  const matrah = assertKurus(g.matrahKurus, 'matrah')
  const kdv = assertKurus(g.kdvKurus, 'kdv')
  const notlar: string[] = []

  const stopajTuru = g.stopajTuru ?? 'serbest_meslek'
  const stopajOran = STOPAJ_ORANLARI[stopajTuru]?.oranBp ?? 2000
  const stopajKurus = roundKurus((matrah * stopajOran) / 10000)
  notlar.push(`GV stopajı %${stopajOran / 100} (${STOPAJ_ORANLARI[stopajTuru]?.dayanak ?? 'GVK 94'})`)

  let kdvTevkifatKurus = 0
  if (g.kdvTevkifatTuru) {
    const t = KDV_TEVKIFAT_ORANLARI[g.kdvTevkifatTuru]
    if (t) {
      kdvTevkifatKurus = kdvTevkifatHesapla(kdv, t.pay, t.payda)
      notlar.push(`KDV tevkifatı ${t.pay}/${t.payda} (${t.dayanak})`)
    }
  }

  const giderHesabi = g.giderHesabi ?? '770'
  const satirlar: FisSatiri[] = []
  // Debit: expense + deductible input VAT (full KDV is deductible; the tevkifat part is paid to the state)
  satirlar.push(satir(giderHesabi, matrah, 0, 'Serbest meslek gideri'))
  if (kdv > 0) satirlar.push(satir('191', kdv, 0, 'İndirilecek KDV'))
  // Credit: withholdings to 360, then the net to the freelancer (320)
  const vergiFon = addKurus(stopajKurus, kdvTevkifatKurus)
  if (vergiFon > 0) satirlar.push(satir('360', 0, vergiFon, 'Stopaj + KDV tevkifatı'))
  const netOdemeKurus = matrah + kdv - stopajKurus - kdvTevkifatKurus
  satirlar.push(satir('320', 0, netOdemeKurus, g.firmaAdi ?? 'Serbest meslek erbabı'))

  const borcToplamKurus = addKurus(...satirlar.map((s) => s.borcKurus))
  const alacakToplamKurus = addKurus(...satirlar.map((s) => s.alacakKurus))
  if (borcToplamKurus !== alacakToplamKurus) throw new FisDengeHatasi(borcToplamKurus, alacakToplamKurus)

  return {
    fis: {
      yon: 'alis',
      tarih: g.tarih,
      aciklama: `${g.firmaAdi ?? 'Serbest meslek erbabı'} — e-SMM ${g.belgeNo ?? ''}`.trim(),
      satirlar,
      borcToplamKurus,
      alacakToplamKurus,
      dengeli: true,
    },
    stopajKurus,
    kdvTevkifatKurus,
    netOdemeKurus,
    notlar,
  }
}
