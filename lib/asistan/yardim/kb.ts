/**
 * NOTYA-YARDIM-01 — üretilmiş bilgi tabanını yükler. kb.uretilmis.json prebuild'te üretilir
 * (scripts/yardim-kb-uret.mts) ve commit'lenir, bu yüzden runtime'da import güvenlidir.
 */
import ham from './kb.uretilmis.json'
import type { YardimGirisi, YardimKb, YardimMeslek } from './tipler'

const KB = ham as YardimKb

export function yardimKb(): YardimKb {
  return KB
}

export function yardimGirisleri(meslek: YardimMeslek): YardimGirisi[] {
  return KB.girisler.filter((g) => g.meslek === meslek)
}

/** Türkçe-katlama: büyük/küçük ve aksan farkını giderip arama için normalleştirir. */
export function trKatla(s: string): string {
  return (s || '')
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i').replace(/İ/g, 'i')
    .replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ç/g, 'c').replace(/ö/g, 'o').replace(/ü/g, 'u')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
