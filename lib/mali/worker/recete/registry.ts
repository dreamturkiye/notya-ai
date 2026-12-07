/**
 * MALI-MUSTERI-DOSYASI-01 (Phase 2) — recipe registry + the pure recipe "engine" (validation /
 * step planning). More vendors are added later by dropping a recipe module here — no engine change.
 * The engine does NOT execute a browser; it validates a recipe and plans the ordered steps for a job,
 * which the worker then runs through element resolution + the guarded channel.
 */
import type { IsTuru } from '../../musteri-dosyasi/tipler'
import type { Recete, ReceteAdim } from './tipler'
import { BIZIM_HESAP_WEB } from './web/bizimHesap'
import { LOGO_RDP } from './rdp/logo'

/** Registered reference recipes. Add new vendors here. */
const RECETELER: Recete[] = [BIZIM_HESAP_WEB, LOGO_RDP]

const HARITA = new Map(RECETELER.map((r) => [r.vendor, r]))

export function receteBul(vendor: string): Recete | undefined {
  return HARITA.get(vendor)
}

export function kayitliVendorlar(): string[] {
  return RECETELER.map((r) => r.vendor)
}

export interface PlanSonucu {
  gecerli: boolean
  adimlar: ReceteAdim[]
  mesaj: string
}

/**
 * Plan the steps for a job against a vendor recipe. Fail-closed: unknown vendor or an unsupported job
 * type yields no steps (the worker marks the job mudahale_gerekli).
 */
export function isPlani(vendor: string, tur: IsTuru): PlanSonucu {
  const recete = HARITA.get(vendor)
  if (!recete) return { gecerli: false, adimlar: [], mesaj: `Reçete yok: ${vendor}` }
  if (!recete.destekler.includes(tur)) {
    return { gecerli: false, adimlar: [], mesaj: `${vendor} reçetesi "${tur}" işini desteklemiyor.` }
  }
  const adimlar = recete.adimlar[tur]
  if (!adimlar || adimlar.length === 0) {
    return { gecerli: false, adimlar: [], mesaj: `${vendor} "${tur}" için adım tanımı yok.` }
  }
  return { gecerli: true, adimlar, mesaj: `${vendor} v${recete.surum}: ${adimlar.length} adım.` }
}

/** Static validation a recipe must pass (used by the registry test) — no evasion steps, anchors present. */
export function receteGecerliMi(recete: Recete): { gecerli: boolean; sorunlar: string[] } {
  const sorunlar: string[] = []
  if (!recete.surum) sorunlar.push('surum yok')
  if (recete.canaryCapalari.length === 0) sorunlar.push('canary çapası yok')
  for (const tur of recete.destekler) {
    const adimlar = recete.adimlar[tur]
    if (!adimlar || adimlar.length === 0) {
      sorunlar.push(`"${tur}" destekleniyor ama adımı yok`)
      continue
    }
    for (const a of adimlar) {
      // Interaction steps must carry at least one anchor so element resolution has a target.
      if ((a.tur === 'tikla' || a.tur === 'yaz' || a.tur === 'oku' || a.tur === 'dogrula') && (!a.capalar || a.capalar.length === 0)) {
        sorunlar.push(`"${tur}" adımı (${a.tur}) çapasız`)
      }
    }
  }
  return { gecerli: sorunlar.length === 0, sorunlar }
}
