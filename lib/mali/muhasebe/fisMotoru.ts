/**
 * Erguvan / mali vertical — muhasebe fişi (double-entry voucher) engine. Spec §8.1.
 *
 * Pure. Turns a read invoice (matrah + KDV, optional KKEG split, optional tevkifat/stopaj, a cari)
 * into balanced debit/credit lines over Tek Düzen defaults. **borç = alacak or the voucher is
 * rejected** (`FisDengeHatasi`). All money is integer kuruş — arithmetic goes through
 * `lib/accounting/ledger/money`, never floats.
 *
 * Scope of this foundation engine: a straightforward alış (purchase) and satış (sale) voucher,
 * with binek-araç KKEG on purchases and a simple tevkifat/stopaj payable split. The detailed
 * tevkifat scenarios that the spec itself leaves open (ihraç kayıtlı §15.2 M2, satışta tevkifat
 * 136 §15.2 M3, e-SMM stopaj code §15.2 M4) are NOT modelled here — see docs/OPEN-COMMITMENTS.md.
 */
import { addKurus, assertKurus, formatTRY } from '@/lib/accounting/ledger/money'
import { hesaplariBirlestir, hesapAdi, type VarsayilanHesaplar } from './hesapPlani'

export class FisDengeHatasi extends Error {
  constructor(public borc: number, public alacak: number) {
    super(`Fiş dengesiz: borç ${formatTRY(borc)} ≠ alacak ${formatTRY(alacak)}`)
    this.name = 'FisDengeHatasi'
  }
}

export interface FisSatiri {
  hesapKodu: string
  hesapAdi: string
  borcKurus: number
  alacakKurus: number
  aciklama?: string
}

export interface Fis {
  yon: 'alis' | 'satis'
  tarih: string
  aciklama: string
  satirlar: FisSatiri[]
  borcToplamKurus: number
  alacakToplamKurus: number
  dengeli: boolean
}

export interface KkegPayi {
  matrahKurus: number
  kdvKurus: number
}

export interface FisGirdi {
  yon: 'alis' | 'satis'
  tarih: string
  /** Net taxable base (post-discount), integer kuruş. */
  matrahKurus: number
  /** VAT amount, integer kuruş. */
  kdvKurus: number
  /** Non-deductible (KKEG) portion of matrah/KDV — purchases only (from kkegHesapla). */
  kkeg?: KkegPayi
  /** KDV withheld (tevkifat) on a purchase → payable (360). */
  tevkifatKurus?: number
  /** Income tax withheld (stopaj) by the buyer on a sale → prepaid/receivable (193). */
  stopajKurus?: number
  cari: { kod: string; ad: string }
  aciklama?: string
  hesaplar?: Partial<VarsayilanHesaplar>
}

function satir(kod: string, borc: number, alacak: number, aciklama?: string): FisSatiri {
  return { hesapKodu: kod, hesapAdi: hesapAdi(kod), borcKurus: borc, alacakKurus: alacak, aciklama }
}

/** Build a balanced voucher, or throw `FisDengeHatasi` if borç ≠ alacak. */
export function fisUret(girdi: FisGirdi): Fis {
  const h = hesaplariBirlestir(girdi.hesaplar)
  const matrah = assertKurus(girdi.matrahKurus, 'matrah')
  const kdv = assertKurus(girdi.kdvKurus, 'kdv')
  const satirlar: FisSatiri[] = []

  if (girdi.yon === 'alis') {
    buildAlis(satirlar, h, matrah, kdv, girdi)
  } else {
    buildSatis(satirlar, h, matrah, kdv, girdi)
  }

  const borcToplamKurus = addKurus(...satirlar.map((s) => s.borcKurus))
  const alacakToplamKurus = addKurus(...satirlar.map((s) => s.alacakKurus))
  const dengeli = borcToplamKurus === alacakToplamKurus
  if (!dengeli) throw new FisDengeHatasi(borcToplamKurus, alacakToplamKurus)

  return {
    yon: girdi.yon,
    tarih: girdi.tarih,
    aciklama: girdi.aciklama ?? `${girdi.cari.ad} - ${girdi.yon === 'alis' ? 'Alış' : 'Satış'} faturası`,
    satirlar,
    borcToplamKurus,
    alacakToplamKurus,
    dengeli,
  }
}

function buildAlis(
  out: FisSatiri[],
  h: VarsayilanHesaplar,
  matrah: number,
  kdv: number,
  g: FisGirdi,
): void {
  const kkegMatrah = g.kkeg ? assertKurus(g.kkeg.matrahKurus, 'kkegMatrah') : 0
  const kkegKdv = g.kkeg ? assertKurus(g.kkeg.kdvKurus, 'kkegKdv') : 0
  const tevkifat = g.tevkifatKurus ? assertKurus(g.tevkifatKurus, 'tevkifat') : 0

  const indirilebilirMatrah = matrah - kkegMatrah
  const indirilebilirKdv = kdv - kkegKdv

  // Debit: deductible expense
  if (indirilebilirMatrah > 0) out.push(satir(h.alisGider, indirilebilirMatrah, 0, 'Gider matrahı'))
  // Debit: KKEG (non-deductible matrah + its non-deductible KDV)
  const kkegTop = kkegMatrah + kkegKdv
  if (kkegTop > 0) out.push(satir(h.kkeg, kkegTop, 0, 'Binek araç gider kısıtlaması (KKEG)'))
  // Debit: deductible input VAT
  if (indirilebilirKdv > 0) out.push(satir(h.indirilecekKdv, indirilebilirKdv, 0, 'İndirilecek KDV'))

  // Credit: withholding payable, then the supplier gets the rest
  if (tevkifat > 0) out.push(satir(h.odenecekVergiFon, 0, tevkifat, 'KDV tevkifatı'))
  const saticiAlacak = matrah + kdv - tevkifat
  out.push(satir(g.cari.kod || h.saticiCari, 0, saticiAlacak, g.cari.ad))
}

function buildSatis(
  out: FisSatiri[],
  h: VarsayilanHesaplar,
  matrah: number,
  kdv: number,
  g: FisGirdi,
): void {
  const stopaj = g.stopajKurus ? assertKurus(g.stopajKurus, 'stopaj') : 0

  // Debit: receivable (gross minus any stopaj withheld by the buyer) + prepaid-tax asset
  const aliciBorc = matrah + kdv - stopaj
  out.push(satir(g.cari.kod || h.aliciCari, aliciBorc, 0, g.cari.ad))
  if (stopaj > 0) out.push(satir(h.pesinOdenenVergi, stopaj, 0, 'Peşin ödenen vergi (stopaj)'))

  // Credit: revenue + output VAT
  if (matrah > 0) out.push(satir(h.satisGelir, 0, matrah, 'Yurtiçi satış'))
  if (kdv > 0) out.push(satir(h.hesaplananKdv, 0, kdv, 'Hesaplanan KDV'))
}
