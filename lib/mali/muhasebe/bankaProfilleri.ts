/**
 * Notya Mali — major Turkish bank statement profiles. Area #3.
 *
 * Pure. The foundation parser (`ekstre.ts`) already detects columns generically; this adds
 * bank IDENTIFICATION (so the console can label the source and the matcher can apply the bank's
 * settlement habits) and extra header aliases for banks whose exports use non-standard column names.
 * Detection is Turkish-folded over the statement's first lines / header cells.
 */

export type BankaKodu =
  | 'ziraat' | 'isbank' | 'garanti' | 'akbank' | 'yapikredi' | 'vakifbank'
  | 'halkbank' | 'qnb' | 'denizbank' | 'teb' | 'sekerbank' | 'ing' | 'hsbc'
  | 'enpara' | 'papara' | 'bilinmeyen'

export interface BankaProfili {
  kod: BankaKodu
  ad: string
  /** Name tokens (folded) that identify the bank in the statement header/narrative. */
  isaretler: string[]
  /** Extra column-header aliases beyond ekstre.ts's generic set (folded, substring match). */
  sutunlar?: { tarih?: string[]; tutar?: string[]; borc?: string[]; alacak?: string[]; bakiye?: string[]; aciklama?: string[] }
  /** Typical POS settlement lag in days (T+n) — tunes the reconciliation window. */
  posTakasGun?: number
}

export const BANKA_PROFILLERI: readonly BankaProfili[] = [
  { kod: 'ziraat', ad: 'Ziraat Bankası', isaretler: ['ziraat', 'tc ziraat'], posTakasGun: 1 },
  { kod: 'isbank', ad: 'Türkiye İş Bankası', isaretler: ['is bankasi', 'isbank', 'turkiye is'], posTakasGun: 1 },
  { kod: 'garanti', ad: 'Garanti BBVA', isaretler: ['garanti', 'bbva'], posTakasGun: 1 },
  { kod: 'akbank', ad: 'Akbank', isaretler: ['akbank'], posTakasGun: 1 },
  { kod: 'yapikredi', ad: 'Yapı Kredi', isaretler: ['yapi kredi', 'yapikredi', 'ykb'], posTakasGun: 1 },
  { kod: 'vakifbank', ad: 'VakıfBank', isaretler: ['vakifbank', 'vakif bank'], posTakasGun: 1 },
  { kod: 'halkbank', ad: 'Halkbank', isaretler: ['halkbank', 'halk bankasi'], posTakasGun: 1 },
  { kod: 'qnb', ad: 'QNB', isaretler: ['qnb', 'finansbank'], posTakasGun: 1 },
  { kod: 'denizbank', ad: 'DenizBank', isaretler: ['denizbank', 'deniz bank'], posTakasGun: 1 },
  { kod: 'teb', ad: 'TEB', isaretler: ['teb', 'turk ekonomi'], posTakasGun: 1 },
  { kod: 'sekerbank', ad: 'Şekerbank', isaretler: ['sekerbank'], posTakasGun: 1 },
  { kod: 'ing', ad: 'ING', isaretler: ['ing bank', 'ing '], posTakasGun: 1 },
  { kod: 'hsbc', ad: 'HSBC', isaretler: ['hsbc'], posTakasGun: 1 },
  { kod: 'enpara', ad: 'Enpara', isaretler: ['enpara'], posTakasGun: 1 },
  { kod: 'papara', ad: 'Papara', isaretler: ['papara'], posTakasGun: 0 },
]

export function fold(s: string): string {
  return (s ?? '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/[çğöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ö: 'o', ş: 's', ü: 'u' })[c] ?? c)
}

/** Identify the source bank from the statement text (header rows / first lines). */
export function bankaTani(metin: string): BankaProfili {
  const h = fold(metin)
  for (const p of BANKA_PROFILLERI) {
    if (p.isaretler.some((i) => h.includes(fold(i)))) return p
  }
  return { kod: 'bilinmeyen', ad: 'Bilinmeyen banka', isaretler: [], posTakasGun: 3 }
}

/** The reconciliation date window (days) for a detected bank's POS settlement. */
export function posTakasPenceresi(profil: BankaProfili): number {
  return (profil.posTakasGun ?? 1) + 2 // settlement lag + weekend slack
}
