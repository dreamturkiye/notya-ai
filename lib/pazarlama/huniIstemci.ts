/**
 * PAZARLAMA-DONUSUM-P0 — public /kayit (and /demo) first-party funnel beacon.
 * Counts only. Never sends an e-mail; the HMAC `t` is resolved server-side.
 */
import type { HuniAdimi, HuniHataKodu, HuniKaynak } from './huni'

export function huniGonder(opts: {
  adim: HuniAdimi
  kaynak?: HuniKaynak
  t?: string
  utmKampanya?: string
  utmIcerik?: string
  hata?: HuniHataKodu | string
}) {
  const govde = JSON.stringify({
    adim: opts.adim,
    kaynak: opts.kaynak || 'kayit',
    t: opts.t || undefined,
    utmKampanya: opts.utmKampanya || undefined,
    utmIcerik: opts.utmIcerik || undefined,
    hata: opts.hata || undefined,
  })
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([govde], { type: 'application/json' })
      if (navigator.sendBeacon('/api/pazarlama/huni', blob)) return
    }
  } catch { /* fall through */ }
  if (typeof fetch === 'function') {
    void fetch('/api/pazarlama/huni', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: govde,
      keepalive: true,
      cache: 'no-store',
    }).catch(() => {})
  }
}
