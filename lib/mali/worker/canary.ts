/**
 * MALI-MUSTERI-DOSYASI-01 (Phase 2) — per-vendor canary health-check logic (pure).
 *
 * A canary is a tiny, read-only probe run against each vendor on a schedule BEFORE client jobs. It
 * checks that the recipe's key anchors still resolve and the login/landing shape is intact, so UI
 * drift is caught and alerted before a real client run fails. This module turns a canary observation
 * into a verdict; it does not drive a browser (the worker runs the probe and feeds results here).
 */
import type { CapaEslesme } from './elementCozumleme'

export type CanaryDurum = 'saglikli' | 'kayma' | 'bozuk'

export interface CanaryGozlem {
  vendor: string
  /** Did login/landing reach the expected page shape? */
  girisTamam: boolean
  /** Anchor resolution for the recipe's critical steps. */
  kritikCapalar: CapaEslesme[]
  /** A blocking control was seen (captcha/bot/maintenance) — not a drift, but still unhealthy. */
  engelVar?: boolean
}

export interface CanaryVerdikt {
  durum: CanaryDurum
  alarm: boolean
  cozulemeyenCapa: number
  mesaj: string
}

export function canaryDegerlendir(g: CanaryGozlem): CanaryVerdikt {
  const toplam = g.kritikCapalar.length
  const cozulemeyen = g.kritikCapalar.filter((e) => e.eslesmeSayisi !== 1).length

  if (g.engelVar) {
    return { durum: 'bozuk', alarm: true, cozulemeyenCapa: cozulemeyen, mesaj: `${g.vendor}: engelleme (captcha/bot/bakım) — otomasyon yolu kapalı.` }
  }
  if (!g.girisTamam) {
    return { durum: 'bozuk', alarm: true, cozulemeyenCapa: cozulemeyen, mesaj: `${g.vendor}: giriş/açılış beklenen şekle ulaşmadı.` }
  }
  if (cozulemeyen === 0) {
    return { durum: 'saglikli', alarm: false, cozulemeyenCapa: 0, mesaj: `${g.vendor}: sağlıklı.` }
  }
  if (cozulemeyen < toplam) {
    // Some anchors drifted but not all → recipe still works via self-heal, but alert so it's updated.
    return { durum: 'kayma', alarm: true, cozulemeyenCapa: cozulemeyen, mesaj: `${g.vendor}: UI kayması — ${cozulemeyen}/${toplam} kritik çapa tutmadı. Reçete güncellenmeli.` }
  }
  return { durum: 'bozuk', alarm: true, cozulemeyenCapa: cozulemeyen, mesaj: `${g.vendor}: kritik çapaların hiçbiri tutmadı — reçete bozuk.` }
}
