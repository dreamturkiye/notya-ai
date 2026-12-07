/**
 * Notya Mali — beyanname (declaration) pre-submission format check. Area #5 depth.
 *
 * Pure. A GİB-format sanity gate the müşavir runs on a KDV / Muhtasar draft BEFORE anything leaves
 * the office. It does NOT submit — submission always stays with the müşavir and the live GİB push is
 * gated on the integrator agreement (MALI-ENTEGRATOR-01 / MALI-DBS-01, "bağlantı bekliyor"). This
 * only catches the errors that get a beyanname rejected: bad VKN, wrong period format, a future
 * period, negative figures, arithmetic that does not foot.
 *
 * All money is plain TRY numbers here (beyanname amounts), not kuruş — this is a declaration-level
 * check, not ledger math.
 */
import { vknGecerli } from './dogrulama'

export interface KdvBeyanTaslak {
  vergiNo: string
  donem: string // YYYY-MM
  hesaplananKdv: number
  indirilecekKdv: number
  /** Optional carried-over VAT from previous periods (devreden KDV). */
  oncekiDonemdenDevreden?: number
  /** What the draft claims is payable — cross-checked against the computed value. */
  odenmesiGerekenKdv?: number
  tevkifatliIslemler?: number
  istisnaIslemler?: number
}

export type BeyanDurum = 'odenecek' | 'devreden' | 'sifir'

export interface BeyanDogrulama {
  gecerli: boolean
  hatalar: string[]
  uyarilar: string[]
  /** Computed net VAT position (hesaplanan − indirilecek − devreden). */
  hesaplananNet: number
  durum: BeyanDurum
  /** Statutory last-payment hint for a KDV period (26th of the following month). */
  sonOdemeIpucu: string | null
}

/** YYYY-MM, a real month, not in the future relative to `bugun`. */
export function donemGecerli(donem: string, bugun: Date = new Date()): boolean {
  const m = /^(\d{4})-(\d{2})$/.exec(donem ?? '')
  if (!m) return false
  const yil = Number(m[1])
  const ay = Number(m[2])
  if (ay < 1 || ay > 12 || yil < 2000 || yil > 2100) return false
  const donemSonu = new Date(Date.UTC(yil, ay, 0)) // last day of that month
  return donemSonu.getTime() <= bugun.getTime()
}

/** Next-month-26th last-payment hint for a KDV period (display aid, not a legal determination). */
export function kdvSonOdemeIpucu(donem: string): string | null {
  const m = /^(\d{4})-(\d{2})$/.exec(donem ?? '')
  if (!m) return null
  let yil = Number(m[1])
  let ay = Number(m[2]) + 1
  if (ay > 12) { ay = 1; yil += 1 }
  return `${yil}-${String(ay).padStart(2, '0')}-26`
}

export function kdvBeyanDogrula(t: KdvBeyanTaslak, bugun: Date = new Date()): BeyanDogrulama {
  const hatalar: string[] = []
  const uyarilar: string[] = []

  if (!vknGecerli((t.vergiNo ?? '').replace(/\D/g, '').padStart(10, '0')) && !vknGecerli(t.vergiNo ?? '')) {
    hatalar.push('HATA: Vergi numarası (VKN) geçersiz — GİB beyannameyi reddeder')
  }
  if (!donemGecerli(t.donem, bugun)) {
    hatalar.push(`HATA: Dönem formatı/değeri geçersiz veya gelecekte (${t.donem}) — YYYY-MM ve geçmiş/mevcut dönem olmalı`)
  }
  for (const [ad, v] of [['hesaplananKdv', t.hesaplananKdv], ['indirilecekKdv', t.indirilecekKdv], ['oncekiDonemdenDevreden', t.oncekiDonemdenDevreden ?? 0]] as const) {
    if (!Number.isFinite(v) || (v as number) < 0) hatalar.push(`HATA: ${ad} negatif veya sayı değil (${v})`)
  }

  const devreden = t.oncekiDonemdenDevreden ?? 0
  const hesaplananNet = Math.round((t.hesaplananKdv - t.indirilecekKdv - devreden) * 100) / 100
  const durum: BeyanDurum = hesaplananNet > 0 ? 'odenecek' : hesaplananNet < 0 ? 'devreden' : 'sifir'

  if (t.odenmesiGerekenKdv != null) {
    const beklenen = Math.max(0, hesaplananNet)
    if (Math.abs(t.odenmesiGerekenKdv - beklenen) > 0.5) {
      hatalar.push(`HATA: Ödenmesi gereken KDV tutmuyor — hesaplanan ${beklenen.toFixed(2)}, beyanda ${t.odenmesiGerekenKdv.toFixed(2)}`)
    }
  }
  if (durum === 'devreden') uyarilar.push(`Sonraki döneme devreden KDV: ${Math.abs(hesaplananNet).toFixed(2)} TL`)
  if ((t.tevkifatliIslemler ?? 0) > 0) uyarilar.push('Tevkifatlı işlem var — 2 No.lu KDV beyannamesi gerekebilir, kontrol edin')

  return {
    gecerli: hatalar.length === 0,
    hatalar,
    uyarilar,
    hesaplananNet,
    durum,
    sonOdemeIpucu: kdvSonOdemeIpucu(t.donem),
  }
}
