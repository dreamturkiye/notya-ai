/**
 * TPK group demo (NEMC-10) — Dr. Gökhan Mamur's Cal.com class/seats event.
 *
 * Live 1:1 event (do not convert): https://cal.com/han-mamur-sugmbo/demo-tr (id 7464019).
 * Group event slug `demo-tr-grup` is created in the Cal.com dashboard (Offer seats = 10).
 * Collective / round-robin is the wrong type: those pick hosts, they do not share one slot.
 */
import { demoBaglantisiCoz, type DemoBaglantisi } from './demoBaglantisi'

export const CAL_MAMUR_KULLANICI = 'han-mamur-sugmbo'
export const DEMO_TR_ETKINLIK = 'demo-tr'
export const DEMO_TR_ETKINLIK_ID = 7464019
export const DEMO_TR_GRUP_ETKINLIK = 'demo-tr-grup'
export const DEMO_GRUP_KOLTUK = 10
export const DEMO_GRUP_MIN = 3
export const DEMO_TR_GRUP_URL_VARSAYILAN = `https://cal.com/${CAL_MAMUR_KULLANICI}/${DEMO_TR_GRUP_ETKINLIK}`
export const DEMO_TR_GRUP_SAYFA = '/demo/grup'

export function grupDemoBaglantisi(): DemoBaglantisi | null {
  return demoBaglantisiCoz(process.env.NEXT_PUBLIC_DEMO_GRUP_BOOKING_URL || DEMO_TR_GRUP_URL_VARSAYILAN)
}
