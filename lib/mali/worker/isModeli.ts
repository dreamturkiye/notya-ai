/**
 * MALI-MUSTERI-DOSYASI-01 (Phase 2) — the worker job state machine (pure, unit-tested, fail-closed).
 *
 * States: kuyrukta → calisiyor → (tamamlandi | hata | mudahale_gerekli | iptal)
 *   - mudahale_gerekli ("human-assisted gerekli"): automation blocked (CAPTCHA/bot-detection), no API
 *     fallback, or the worker is uncertain → STOP, surface to the müşavir. A terminal state for the
 *     run, but the job can be re-enqueued as a fresh job.
 *   - hata is retryable up to MAX_DENEME (idempotent + resumable); beyond that it stays hata.
 * The machine is deterministic and does no I/O. The worker loads a job, calls `gecisUygula`, and
 * persists the returned next state.
 */
import type { IsDurumu } from '../musteri-dosyasi/tipler'

export const MAX_DENEME = 3

export type IsOlay =
  | 'claim'        // worker picks up a queued job
  | 'tamamla'      // run finished successfully
  | 'hata'         // transient/retryable failure
  | 'mudahale'     // blocked or uncertain → needs a human
  | 'iptal'        // müşavir cancelled
  | 'yeniden'      // re-queue a retryable failure

export interface GecisSonucu {
  izin: boolean
  durum: IsDurumu
  /** True when the run should stop and notify the müşavir. */
  bildirim: boolean
  mesaj: string
}

const TERMINAL: IsDurumu[] = ['tamamlandi', 'iptal']

export function gecisUygula(mevcut: IsDurumu, olay: IsOlay, deneme: number): GecisSonucu {
  if (TERMINAL.includes(mevcut)) {
    return { izin: false, durum: mevcut, bildirim: false, mesaj: `İş "${mevcut}" durumunda, kesinleşmiş.` }
  }

  switch (olay) {
    case 'claim':
      if (mevcut !== 'kuyrukta') return red(mevcut)
      return { izin: true, durum: 'calisiyor', bildirim: false, mesaj: 'İş alındı.' }

    case 'tamamla':
      if (mevcut !== 'calisiyor') return red(mevcut)
      return { izin: true, durum: 'tamamlandi', bildirim: false, mesaj: 'İş tamamlandı.' }

    case 'mudahale':
      // Allowed from calisiyor (blocked mid-run) — stop and notify.
      if (mevcut !== 'calisiyor') return red(mevcut)
      return { izin: true, durum: 'mudahale_gerekli', bildirim: true, mesaj: 'İnsan müdahalesi gerekli — müşavir bilgilendirildi.' }

    case 'hata':
      if (mevcut !== 'calisiyor') return red(mevcut)
      return { izin: true, durum: 'hata', bildirim: deneme + 1 >= MAX_DENEME, mesaj: `Hata (deneme ${deneme + 1}/${MAX_DENEME}).` }

    case 'yeniden':
      if (mevcut !== 'hata') return red(mevcut)
      if (deneme >= MAX_DENEME) return { izin: false, durum: 'hata', bildirim: true, mesaj: 'Deneme sınırı aşıldı; yeniden kuyruğa alınmaz.' }
      return { izin: true, durum: 'kuyrukta', bildirim: false, mesaj: 'Yeniden kuyruğa alındı.' }

    case 'iptal':
      if (mevcut === 'tamamlandi') return red(mevcut)
      return { izin: true, durum: 'iptal', bildirim: false, mesaj: 'İş iptal edildi.' }

    default:
      return red(mevcut)
  }
}

function red(mevcut: IsDurumu): GecisSonucu {
  return { izin: false, durum: mevcut, bildirim: false, mesaj: `Bu durumdan ("${mevcut}") bu geçiş yapılamaz.` }
}

export function yenidenDenenebilir(durum: IsDurumu, deneme: number): boolean {
  return durum === 'hata' && deneme < MAX_DENEME
}
