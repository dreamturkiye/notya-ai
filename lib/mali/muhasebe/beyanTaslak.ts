/**
 * Notya Mali — beyanname TASLAĞI üretimi (period verisinden). Area #5.
 *
 * Pure. Turns a period's read transactions into draft declarations the müşavir reviews — KDV1
 * (hesaplanan vs indirilecek, per-rate matrah, tevkifat, istisna, devreden) and a Muhtasar skeleton
 * (stopaj by type). It NEVER submits or pushes to GİB — submission/format-push is the external
 * last-mile (MALI-ENTEGRATOR-01, "bağlantı bekliyor"). The output feeds `kdvBeyanDogrula` for the
 * GİB-format gate. Money is plain TRY (declaration level).
 */
import { kdvBeyanDogrula, type KdvBeyanTaslak, type BeyanDogrulama } from './beyanDogrula'

export interface BeyanKaynakIslem {
  /** 'gelir' (satış/Z) raises hesaplanan KDV; 'gider' (alış) raises indirilecek KDV. */
  yon: 'gelir' | 'gider'
  kdvHaric: number
  kdvTutari: number
  kdvOrani: number // percent (1/10/20)
  tevkifatKdv?: number
  istisnaMatrah?: number
  /** Withholding type for the Muhtasar skeleton, when known (kira, serbest_meslek, ucret). */
  stopajTuru?: 'kira' | 'serbest_meslek' | 'ucret' | null
  stopajTutari?: number
}

export interface KdvOranSatiri {
  oran: number
  matrah: number
  kdv: number
}

export interface KdvBeyanTaslakSonuc {
  taslak: KdvBeyanTaslak
  hesaplananDetay: KdvOranSatiri[]
  indirilecekDetay: KdvOranSatiri[]
  tevkifatToplam: number
  istisnaToplam: number
  dogrulama: BeyanDogrulama
}

function oranGrupla(islemler: BeyanKaynakIslem[]): KdvOranSatiri[] {
  const m = new Map<number, KdvOranSatiri>()
  for (const i of islemler) {
    const cur = m.get(i.kdvOrani) ?? { oran: i.kdvOrani, matrah: 0, kdv: 0 }
    cur.matrah += i.kdvHaric
    cur.kdv += i.kdvTutari
    m.set(i.kdvOrani, cur)
  }
  return [...m.values()].sort((a, b) => a.oran - b.oran).map((s) => ({ oran: s.oran, matrah: r2(s.matrah), kdv: r2(s.kdv) }))
}

const r2 = (n: number) => Math.round(n * 100) / 100

/** Build a KDV1 draft from the period's transactions + the office's VKN/period. */
export function kdvBeyanTaslagiUret(
  vergiNo: string,
  donem: string,
  islemler: BeyanKaynakIslem[],
  oncekiDonemdenDevreden = 0,
  bugun: Date = new Date(),
): KdvBeyanTaslakSonuc {
  const gelir = islemler.filter((i) => i.yon === 'gelir')
  const gider = islemler.filter((i) => i.yon === 'gider')
  const hesaplananDetay = oranGrupla(gelir)
  const indirilecekDetay = oranGrupla(gider)
  const hesaplananKdv = r2(hesaplananDetay.reduce((a, s) => a + s.kdv, 0))
  const indirilecekKdv = r2(indirilecekDetay.reduce((a, s) => a + s.kdv, 0))
  const tevkifatToplam = r2(islemler.reduce((a, i) => a + (i.tevkifatKdv ?? 0), 0))
  const istisnaToplam = r2(islemler.reduce((a, i) => a + (i.istisnaMatrah ?? 0), 0))
  const net = r2(hesaplananKdv - indirilecekKdv - oncekiDonemdenDevreden)

  const taslak: KdvBeyanTaslak = {
    vergiNo,
    donem,
    hesaplananKdv,
    indirilecekKdv,
    oncekiDonemdenDevreden,
    odenmesiGerekenKdv: Math.max(0, net),
    tevkifatliIslemler: tevkifatToplam,
    istisnaIslemler: istisnaToplam,
  }
  return { taslak, hesaplananDetay, indirilecekDetay, tevkifatToplam, istisnaToplam, dogrulama: kdvBeyanDogrula(taslak, bugun) }
}

export interface MuhtasarSatiri {
  tur: 'kira' | 'serbest_meslek' | 'ucret'
  matrah: number
  stopaj: number
}

export interface MuhtasarTaslak {
  vergiNo: string
  donem: string
  satirlar: MuhtasarSatiri[]
  toplamStopaj: number
  /** Last-payment hint (26th of the following month). */
  sonOdemeIpucu: string
}

/** Muhtasar (stopaj) skeleton grouped by withholding type from the period's transactions. */
export function muhtasarTaslagiUret(vergiNo: string, donem: string, islemler: BeyanKaynakIslem[]): MuhtasarTaslak {
  const m = new Map<MuhtasarSatiri['tur'], MuhtasarSatiri>()
  for (const i of islemler) {
    if (!i.stopajTuru || !i.stopajTutari) continue
    const cur = m.get(i.stopajTuru) ?? { tur: i.stopajTuru, matrah: 0, stopaj: 0 }
    cur.matrah += i.kdvHaric
    cur.stopaj += i.stopajTutari
    m.set(i.stopajTuru, cur)
  }
  const satirlar = [...m.values()].map((s) => ({ tur: s.tur, matrah: r2(s.matrah), stopaj: r2(s.stopaj) }))
  const [y, mo] = donem.split('-').map(Number)
  const next = mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`
  return { vergiNo, donem, satirlar, toplamStopaj: r2(satirlar.reduce((a, s) => a + s.stopaj, 0)), sonOdemeIpucu: `${next}-26` }
}
