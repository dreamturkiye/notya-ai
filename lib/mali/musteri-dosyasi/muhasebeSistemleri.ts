/**
 * MALI-MUSTERI-DOSYASI-01 — the registry of Turkish accounting systems a Müşteri Dosyası can target,
 * and the connection modes each supports.
 *
 * HONESTY: `apiVar` means the vendor publishes an official API Notya could integrate against — NOT
 * that Notya has a working, partnership-approved adapter today (that stays `baglanti_bekliyor` until
 * verified per the connector rules). Most Turkish SMBs have no API, so web/rdp is the primary path.
 */
import type { BaglantiTipi } from './tipler'

export interface MuhasebeSistemi {
  anahtar: string
  ad: string
  /** Vendor publishes an official API (an API adapter is at least possible). */
  apiVar: boolean
  /** Connection modes this system supports, in resolution preference order. */
  modlar: BaglantiTipi[]
  /** Desktop (Windows) program → needs an RDP session, not headless web. */
  masaustu?: boolean
  not?: string
}

/**
 * The resolution order per client is always API → web → rdp. `modlar` lists only the modes that make
 * sense for that vendor (a pure cloud SaaS has no rdp; a desktop ERP has no public web portal).
 */
export const MUHASEBE_SISTEMLERI: MuhasebeSistemi[] = [
  { anahtar: 'parasut',     ad: 'Paraşüt',        apiVar: true,  modlar: ['api', 'web'] },
  { anahtar: 'bizim_hesap', ad: 'Bizim Hesap',    apiVar: true,  modlar: ['api', 'web'] },
  { anahtar: 'kolaybi',     ad: 'KolayBi',        apiVar: true,  modlar: ['api', 'web'] },
  { anahtar: 'dia',         ad: 'DİA',            apiVar: true,  modlar: ['api', 'web'] },
  { anahtar: 'orka',        ad: 'Orka',           apiVar: true,  modlar: ['api', 'rdp'], masaustu: true, not: '#738 scaffold; official HTTP API over the office LAN.' },
  { anahtar: 'luca',        ad: 'Luca',           apiVar: false, modlar: ['web'] },
  { anahtar: 'zirve',       ad: 'Zirve',          apiVar: false, modlar: ['rdp'], masaustu: true },
  { anahtar: 'logo_go',     ad: 'Logo GO',        apiVar: false, modlar: ['rdp'], masaustu: true },
  { anahtar: 'logo_tiger',  ad: 'Logo Tiger',     apiVar: false, modlar: ['rdp'], masaustu: true },
  { anahtar: 'logo_isbasi', ad: 'Logo İşbaşı',    apiVar: true,  modlar: ['api', 'web'] },
  { anahtar: 'mikro',       ad: 'Mikro',          apiVar: false, modlar: ['rdp'], masaustu: true },
  { anahtar: 'eta',         ad: 'ETA',            apiVar: false, modlar: ['rdp'], masaustu: true },
  { anahtar: 'netsis',      ad: 'Netsis',         apiVar: false, modlar: ['rdp'], masaustu: true },
  { anahtar: 'akinsoft',    ad: 'Akınsoft',       apiVar: false, modlar: ['rdp'], masaustu: true },
]

const HARITA = new Map(MUHASEBE_SISTEMLERI.map((s) => [s.anahtar, s]))

export function sistemBul(anahtar: string | null | undefined): MuhasebeSistemi | undefined {
  if (!anahtar) return undefined
  return HARITA.get(anahtar)
}

export function sistemGecerliMi(anahtar: string | null | undefined): boolean {
  return !!anahtar && HARITA.has(anahtar)
}

/**
 * Resolve the connection mode for a client: prefer API when the vendor has one AND the office chose
 * it (or left it to default) → otherwise web → otherwise rdp. Returns undefined for an unknown system
 * or a mode the system does not support.
 */
export function baglantiTipiCoz(
  sistemAnahtar: string,
  istenen?: BaglantiTipi | null,
): BaglantiTipi | undefined {
  const sistem = HARITA.get(sistemAnahtar)
  if (!sistem) return undefined
  if (istenen && sistem.modlar.includes(istenen)) return istenen
  // Default preference order: api → web → rdp, restricted to supported modes.
  for (const tercih of ['api', 'web', 'rdp'] as BaglantiTipi[]) {
    if (sistem.modlar.includes(tercih)) return tercih
  }
  return undefined
}
