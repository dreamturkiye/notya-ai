/**
 * Erguvan / mali vertical — analiz robotu detectors. Spec §11.1.
 *
 * Pure functions over read transactions. This foundation covers three report-grade detectors:
 * duplicate invoice, invalid KDV rate **with rounding tolerance** (so 20.02% rounding noise is not
 * a false positive — spec §16.5), and tevkifat inconsistency. The MASAK cash-threshold and the
 * Z-vs-POS/bank reconciliation already live elsewhere (lib/mali/masakEngine.ts, api/mali/mutabakat).
 */

export type Ciddiyet = 'kritik' | 'dikkat' | 'bilgi'

export interface AnalizKaydi {
  id: string
  ettn?: string | null
  firmaAdi?: string | null
  tutar?: number | null
  tarih?: string | null
  kdvOrani?: number | null
  tevkifatli?: boolean | null
  tevkifatTutari?: number | null
}

export interface Bulgu {
  tip: string
  ciddiyet: Ciddiyet
  mesaj: string
  kayitlar: string[]
}

export const YASAL_KDV_ORANLARI = [1, 10, 20] as const
const KDV_TOLERANS = 0.5

/** Duplicate: same ETTN, or same firma + tutar + day. */
export function mukerrerFaturaBul(kayitlar: AnalizKaydi[]): Bulgu[] {
  const bulgular: Bulgu[] = []
  const ettnGruplari = new Map<string, string[]>()
  const kompozitGruplari = new Map<string, string[]>()
  for (const k of kayitlar) {
    if (k.ettn) {
      const key = k.ettn.trim().toLowerCase()
      ettnGruplari.set(key, [...(ettnGruplari.get(key) ?? []), k.id])
    }
    if (k.firmaAdi && k.tutar != null && k.tarih) {
      const key = `${k.firmaAdi.trim().toLowerCase()}|${k.tutar}|${k.tarih.slice(0, 10)}`
      kompozitGruplari.set(key, [...(kompozitGruplari.get(key) ?? []), k.id])
    }
  }
  for (const [ettn, ids] of ettnGruplari) {
    if (ids.length > 1) bulgular.push({ tip: 'mukerrer_fatura', ciddiyet: 'dikkat', mesaj: `Aynı ETTN ${ettn} ile ${ids.length} kayıt`, kayitlar: ids })
  }
  for (const [, ids] of kompozitGruplari) {
    if (ids.length > 1) {
      // Avoid double-reporting a set already caught by ETTN.
      if (!bulgular.some((b) => ids.every((id) => b.kayitlar.includes(id)))) {
        bulgular.push({ tip: 'mukerrer_fatura', ciddiyet: 'dikkat', mesaj: `Aynı satıcı + tutar + gün ile ${ids.length} kayıt`, kayitlar: ids })
      }
    }
  }
  return bulgular
}

/** Is a KDV rate a legal rate within rounding tolerance? */
export function kdvOraniYasal(oran: number): boolean {
  return YASAL_KDV_ORANLARI.some((r) => Math.abs(oran - r) <= KDV_TOLERANS)
}

/** Invalid KDV rate — tolerant, so rounding-derived values do not false-positive. */
export function gecersizKdvOraniBul(kayitlar: AnalizKaydi[]): Bulgu[] {
  return kayitlar
    .filter((k) => k.kdvOrani != null && k.kdvOrani > 0 && !kdvOraniYasal(k.kdvOrani))
    .map((k) => ({
      tip: 'gecersiz_kdv_orani',
      ciddiyet: 'kritik' as const,
      mesaj: `Geçersiz KDV oranı %${k.kdvOrani} (yasal: %1 %10 %20)`,
      kayitlar: [k.id],
    }))
}

/** Tevkifat inconsistency — flagged but amount 0, or amount present but not flagged. */
export function tevkifatTutarsizligiBul(kayitlar: AnalizKaydi[]): Bulgu[] {
  const bulgular: Bulgu[] = []
  for (const k of kayitlar) {
    const tutar = k.tevkifatTutari ?? 0
    if (k.tevkifatli && tutar === 0) {
      bulgular.push({ tip: 'tevkifat_tutarsizligi', ciddiyet: 'kritik', mesaj: 'Tevkifatlı işaretli ama tevkifat tutarı 0', kayitlar: [k.id] })
    } else if (!k.tevkifatli && tutar > 0) {
      bulgular.push({ tip: 'tevkifat_tutarsizligi', ciddiyet: 'kritik', mesaj: 'Tevkifat tutarı var ama fatura tevkifatlı işaretli değil', kayitlar: [k.id] })
    }
  }
  return bulgular
}

/** Run every detector. */
export function analizEt(kayitlar: AnalizKaydi[]): Bulgu[] {
  return [
    ...mukerrerFaturaBul(kayitlar),
    ...gecersizKdvOraniBul(kayitlar),
    ...tevkifatTutarsizligiBul(kayitlar),
  ]
}
