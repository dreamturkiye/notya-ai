/**
 * MALI-MUSTERI-DOSYASI-01 (Phase 2) — job-type priority order. Lower number = run sooner.
 * Priority order (Kaan's brief): fatura/fiş/e-belge listesi → Z/kasa raporu → banka karşılaştırma →
 * eksik/hatalı tespit → taslak yevmiye/belge → temel raporlar (mizan/muavin).
 */
import type { IsTuru } from '../musteri-dosyasi/tipler'

export const IS_ONCELIK: Record<IsTuru, number> = {
  fatura_cek: 10,
  z_raporu: 20,
  banka_karsilastir: 30,
  eksik_tespit: 40,
  taslak_yaz: 50,
  mizan_muavin: 60,
}

export function oncelik(tur: IsTuru): number {
  return IS_ONCELIK[tur] ?? 100
}

/** Sort jobs for the worker to pull: priority, then FIFO by creation. */
export function kuyrukSirala<T extends { tur: IsTuru; created_at?: string }>(isler: T[]): T[] {
  return [...isler].sort((a, b) => {
    const p = oncelik(a.tur) - oncelik(b.tur)
    if (p !== 0) return p
    return (a.created_at ?? '').localeCompare(b.created_at ?? '')
  })
}
