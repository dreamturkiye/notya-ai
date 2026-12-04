/**
 * TPK group demo (NEMC-10 / NEMC-22) — Dr. Gökhan Mamur's Cal.com class/seats event.
 *
 * Live 1:1 (do not convert that event to seats): https://cal.com/han-mamur-sugmbo/demo-tr (id 7464019).
 * Group slug `demo-tr-grup` is still 404 — no Cal.com API token on Vercel, so this file cannot create it.
 * Until Kaan creates Offer seats (10) and sets NEXT_PUBLIC_DEMO_GRUP_BOOKING_URL, /demo/grup embeds the live 1:1
 * so campaign clicks book instead of hitting a 404 embed. Collective / round-robin is the wrong type.
 */
import { demoBaglantisiCoz, type DemoBaglantisi } from './demoBaglantisi'

export const CAL_MAMUR_KULLANICI = 'han-mamur-sugmbo'
export const DEMO_TR_ETKINLIK = 'demo-tr'
export const DEMO_TR_ETKINLIK_ID = 7464019
export const DEMO_TR_GRUP_ETKINLIK = 'demo-tr-grup'
export const DEMO_GRUP_KOLTUK = 10
export const DEMO_GRUP_MIN = 3
export const DEMO_TR_URL = `https://cal.com/${CAL_MAMUR_KULLANICI}/${DEMO_TR_ETKINLIK}`
export const DEMO_TR_GRUP_URL_VARSAYILAN = `https://cal.com/${CAL_MAMUR_KULLANICI}/${DEMO_TR_GRUP_ETKINLIK}`
export const DEMO_TR_GRUP_SAYFA = '/demo/grup'

export function grupDemoBaglantisi(): DemoBaglantisi | null {
  return demoBaglantisiCoz(process.env.NEXT_PUBLIC_DEMO_GRUP_BOOKING_URL || DEMO_TR_URL)
}
