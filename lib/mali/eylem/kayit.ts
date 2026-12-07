/**
 * MALI-DERYA-EYLEM-01 — THE mali registry. Mirrors core/eylemler/kayit.ts.
 *
 * İki değişmez modül yüklenirken (bir incelemecinin hafızasına değil) zorlanır:
 *   1. yinelenen `anahtar` yok;
 *   2. T3 anahtarı yok (lib/mali/eylem/yasakli.ts) — GÖNDERİM/İMZA/SİLME kayıt defterine giremez.
 * İhlal import sırasında fırlar, böylece kimsenin çalıştırmadığı bir yoldan production'a ulaşamaz.
 */
import { MALI_EYLEMLER } from './eylemler'
import { t3Mi } from './yasakli'
import type { MaliEylemTanimi } from './tipler'

const TUMU: MaliEylemTanimi[] = [...MALI_EYLEMLER]

{
  const gorulen = new Set<string>()
  for (const e of TUMU) {
    if (gorulen.has(e.anahtar)) throw new Error(`MALI-EYLEM: yinelenen eylem anahtarı "${e.anahtar}"`)
    gorulen.add(e.anahtar)
    if (t3Mi(e.anahtar)) throw new Error(`MALI-EYLEM: T3 eylemi kayıt defterine giremez — "${e.anahtar}" (lib/mali/eylem/yasakli.ts)`)
  }
}

const INDEKS = new Map(TUMU.map((e) => [e.anahtar, e]))

export function maliEylemler(): MaliEylemTanimi[] {
  return TUMU
}

export function maliEylemBul(anahtar: string): MaliEylemTanimi | null {
  return INDEKS.get(String(anahtar || '')) ?? null
}

/** Kill switch — MALI_EYLEM_KAPALI=1 → eylemler sunulmaz, Derya özetlemeye düşer. */
export function maliEylemKapali(): boolean {
  return String(process.env.MALI_EYLEM_KAPALI || '').trim() === '1'
}
