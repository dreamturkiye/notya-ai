/**
 * Notya Mali — Z Raporu TOPLU işleme (per-mükellef, period). Area #1 bulk + exception-only hand-off.
 *
 * Pure. Runs the whole month's Z reports for one mükellef through validation + voucher drafting,
 * aggregates the monthly KDV position per rate (ties straight into the KDV1 beyanname draft), and
 * surfaces ONLY the exceptions (invalid/eksik days, missing days) for the müşavir — Derya handles the
 * rest. Money is integer kuruş. Covers ÖKC / ÖKC-TSM / YN-ÖKC alike (device type is metadata; the
 * figures drive the voucher). Returns a report, posts nothing.
 */
import { addKurus } from '@/lib/accounting/ledger/money'
import { zRaporuDogrula, zRaporuFisTaslagi, type ZRaporuGirdi } from './zRaporu'
import { FisDengeHatasi, type Fis } from './fisMotoru'

export interface ZGunSonuc {
  tarih: string
  belgeNo: string | null
  gecerli: boolean
  fis: Fis | null
  hatalar: string[]
  uyarilar: string[]
}

export interface ZRateToplam {
  oranBp: number
  matrahKurus: number
  kdvKurus: number
}

export interface ZToplamRapor {
  gunler: ZGunSonuc[]
  islenen: number
  istisna: number
  gunToplam: number
  /** Monthly rate-level aggregate (feeds the KDV beyanname draft). */
  oranToplamlari: ZRateToplam[]
  aylikMatrahKurus: number
  aylikKdvKurus: number
  aylikToplamKurus: number
  /** Distinct Z-report days seen (for sparse-day detection). */
  gunSayisi: number
  mesaj: string
}

/** Process a month of Z reports for one mükellef. */
export function zRaporuTopluIsle(girdiler: ZRaporuGirdi[]): ZToplamRapor {
  const gunler: ZGunSonuc[] = []
  const oranMap = new Map<number, ZRateToplam>()
  let aylikMatrah = 0
  let aylikKdv = 0

  for (const g of girdiler) {
    const d = zRaporuDogrula(g)
    let fis: Fis | null = null
    const hatalar = [...d.hatalar]
    if (d.gecerli) {
      try {
        fis = zRaporuFisTaslagi(g)
      } catch (e) {
        if (e instanceof FisDengeHatasi) hatalar.push(`HATA: Fiş dengesiz — ${e.message}`)
        else throw e
      }
    }
    const gecerli = d.gecerli && fis != null
    if (gecerli) {
      for (const s of g.kdvDetay) {
        const cur = oranMap.get(s.oranBp) ?? { oranBp: s.oranBp, matrahKurus: 0, kdvKurus: 0 }
        cur.matrahKurus = addKurus(cur.matrahKurus, s.matrahKurus)
        cur.kdvKurus = addKurus(cur.kdvKurus, s.kdvKurus)
        oranMap.set(s.oranBp, cur)
      }
      aylikMatrah = addKurus(aylikMatrah, d.matrahToplamKurus)
      aylikKdv = addKurus(aylikKdv, d.kdvToplamKurus)
    }
    gunler.push({ tarih: g.tarih, belgeNo: g.belgeNo, gecerli, fis, hatalar, uyarilar: d.uyarilar })
  }

  const islenen = gunler.filter((g) => g.gecerli).length
  const istisna = gunler.length - islenen
  const gunSayisi = new Set(gunler.filter((g) => g.gecerli).map((g) => g.tarih)).size
  const oranToplamlari = [...oranMap.values()].sort((a, b) => a.oranBp - b.oranBp)

  const mesaj =
    `${gunler.length} Z raporu geldi, ${islenen}'ini işledim` +
    (istisna ? `, ${istisna}'i istisna (eksik/hatalı)` : '') + '.'

  return {
    gunler,
    islenen,
    istisna,
    gunToplam: gunler.length,
    oranToplamlari,
    aylikMatrahKurus: aylikMatrah,
    aylikKdvKurus: aylikKdv,
    aylikToplamKurus: addKurus(aylikMatrah, aylikKdv),
    gunSayisi,
    mesaj,
  }
}
