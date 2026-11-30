/**
 * PAZARLAMA-AJAN-01 — 24 h throttle. Never bulk.
 * 10/hour, ~6 min gap measured from the last *sent* message (not a batch), warmup daily cap.
 */
import { isinmaGunlukTavan, MAX_ARALIK_MS, MIN_ARALIK_MS, rastgeleAralikMs, SAATLIK_TAVAN, TIK_TAVANI } from './sabitler'
import type { GazKarari } from './tipler'

export type GazGirdi = {
  sonSaat: number
  bugun: number
  sonGonderimMs: number | null
  simdiMs: number
  warmupGunu: number
  saatlikTavan?: number
  tikTavani?: number
  gonderimAcik?: boolean
}

export function gazKarari(g: GazGirdi, rastgele: () => number = Math.random): GazKarari {
  if (g.gonderimAcik === false) {
    return { izin: false, neden: 'kapali', sonraki: new Date(g.simdiMs + 60 * 60 * 1000).toISOString() }
  }
  const saatlik = g.saatlikTavan ?? SAATLIK_TAVAN
  if (g.sonSaat >= saatlik) {
    return { izin: false, neden: 'saatlik-tavan', sonraki: new Date(g.simdiMs + 60 * 60 * 1000).toISOString() }
  }
  const gunluk = isinmaGunlukTavan(g.warmupGunu)
  if (g.bugun >= gunluk) {
    const yarin = new Date(g.simdiMs)
    yarin.setUTCHours(24, 0, 0, 0)
    return { izin: false, neden: 'gunluk-isinma', sonraki: yarin.toISOString() }
  }
  if (g.sonGonderimMs != null) {
    const gecen = g.simdiMs - g.sonGonderimMs
    const minGap = MIN_ARALIK_MS
    if (gecen < minGap) {
      const bekle = minGap - gecen
      return { izin: false, neden: 'aralik', sonraki: new Date(g.simdiMs + bekle).toISOString() }
    }
  }
  const tik = g.tikTavani ?? TIK_TAVANI
  if (tik <= 0) return { izin: false, neden: 'tik-tavan', sonraki: new Date(g.simdiMs + MIN_ARALIK_MS).toISOString() }
  return { izin: true, beklenenMs: rastgeleAralikMs(rastgele) }
}

export function saatPencerisi(simdiMs: number): { bas: string; gunBas: string } {
  const bas = new Date(simdiMs - 60 * 60 * 1000).toISOString()
  const d = new Date(simdiMs)
  d.setUTCHours(0, 0, 0, 0)
  return { bas, gunBas: d.toISOString() }
}

export { MIN_ARALIK_MS, MAX_ARALIK_MS, SAATLIK_TAVAN, TIK_TAVANI }
