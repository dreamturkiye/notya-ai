/**
 * Notya Mali — puantaj → toplu bordro + SGK bildirim özeti. Area #6 depth.
 *
 * Pure. Reuses the single-employee `hesaplaBordro` (the office's in-repo 2026 parameters — never
 * re-typed here) and rolls a whole payroll run up into the SGK APHB (aylık prim ve hizmet belgesi)
 * level numbers the müşavir reports: total SGK matrah, işçi/işveren prim, muhtasar gelir vergisi,
 * damga, net ödenecek and the employer's total cost. Eksik-gün (missing-day) employees are flagged
 * — the engine never guesses a missing-day code, it surfaces the row for the müşavir.
 */
import { hesaplaBordro, type BordroResult } from '@/lib/mali/bordroEngine'

export interface PuantajCalisan {
  ad: string
  brutMaas: number
  /** Worked days in the period (SGK month = 30 days). */
  gun?: number | null
  sgkSicil?: string | null
  engellilikDerecesi?: 1 | 2 | 3 | null
  kidemYili?: number
}

export interface CalisanBordro {
  ad: string
  sgkSicil: string | null
  gun: number
  eksikGun: boolean
  bordro: BordroResult
}

export interface ToplamBordro {
  calisanlar: CalisanBordro[]
  personelSayisi: number
  toplamGun: number
  toplamBrut: number
  toplamSgkIsci: number
  toplamSgkIsveren: number
  toplamIssizlikIsci: number
  toplamIssizlikIsveren: number
  toplamGelirVergisi: number
  toplamDamga: number
  toplamNet: number
  toplamIsverenMaliyet: number
  eksikGunluCalisan: number
  uyarilar: string[]
}

const SGK_AY_GUN = 30

/** Roll a payroll run up to APHB-level totals. */
export function topluBordro(calisanlar: PuantajCalisan[]): ToplamBordro {
  const satirlar: CalisanBordro[] = []
  const uyarilar: string[] = []
  const t = {
    brut: 0, sgkIsci: 0, sgkIsveren: 0, issizlikIsci: 0, issizlikIsveren: 0, gv: 0, damga: 0, net: 0, maliyet: 0, gun: 0, eksik: 0,
  }

  for (const c of calisanlar) {
    if (!c.ad || !Number.isFinite(c.brutMaas) || c.brutMaas <= 0) continue
    const gun = Number.isFinite(c.gun ?? NaN) ? Number(c.gun) : SGK_AY_GUN
    const eksikGun = gun > 0 && gun < SGK_AY_GUN
    const bordro = hesaplaBordro({ brutMaas: c.brutMaas, engellilikDerecesi: c.engellilikDerecesi ?? null, kidemYili: c.kidemYili })
    satirlar.push({ ad: c.ad, sgkSicil: c.sgkSicil ?? null, gun, eksikGun, bordro })
    t.brut += bordro.brutMaas
    t.sgkIsci += bordro.sgkIsciBrut
    t.sgkIsveren += bordro.sgkIsveren
    t.issizlikIsci += bordro.issizlikIsci
    t.issizlikIsveren += bordro.issizlikIsveren
    t.gv += bordro.gelirVergisi
    t.damga += bordro.damgaVergisi
    t.net += bordro.netMaas
    t.maliyet += bordro.isverenToplamMaliyet
    t.gun += gun
    if (eksikGun) t.eksik++
  }

  if (t.eksik > 0) uyarilar.push(`${t.eksik} personel 30 günün altında — SGK eksik gün kodu girilmeli (müşavir kontrolü)`)
  if (!satirlar.length) uyarilar.push('Okunabilir personel satırı yok')

  const r2 = (n: number) => Math.round(n * 100) / 100
  return {
    calisanlar: satirlar,
    personelSayisi: satirlar.length,
    toplamGun: t.gun,
    toplamBrut: r2(t.brut),
    toplamSgkIsci: r2(t.sgkIsci),
    toplamSgkIsveren: r2(t.sgkIsveren),
    toplamIssizlikIsci: r2(t.issizlikIsci),
    toplamIssizlikIsveren: r2(t.issizlikIsveren),
    toplamGelirVergisi: r2(t.gv),
    toplamDamga: r2(t.damga),
    toplamNet: r2(t.net),
    toplamIsverenMaliyet: r2(t.maliyet),
    eksikGunluCalisan: t.eksik,
    uyarilar,
  }
}
