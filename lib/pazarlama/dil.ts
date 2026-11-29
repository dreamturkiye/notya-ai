/**
 * PAZARLAMA-AJAN-01 — language lock for outreach copy.
 * Never: AI / yapay zeka / artificial intelligence / SOAP.
 * Always prefer: Akıllı Meslektaşınız, Ayşe Kaya, Muayene Notu.
 */
export const YASAKLI_IFADELER = [
  'yapay zeka',
  'yapay zekâ',
  'artificial intelligence',
  'chatbot',
  'chatgpt',
] as const

export const YASAKLI_KELIMELER = ['soap'] as const

export const TERCIH_IFADELER = ['Akıllı Meslektaşınız', 'Ayşe Kaya', 'Muayene Notu'] as const

const KATMAN = (s: string) =>
  s.normalize('NFKC').toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').replace(/\s+/g, ' ').trim()

/** Whole-token "AI" — must not match email / said / wait / main. */
const AI_KELIME = /(^|[^a-z0-9])ai([^a-z0-9]|$)/i

export function yasakliEslesmeler(metin: string): string[] {
  const ham = String(metin || '')
  const katman = KATMAN(ham)
  const bulunan: string[] = []
  if (AI_KELIME.test(ham)) bulunan.push('AI')
  for (const i of YASAKLI_IFADELER) {
    if (katman.includes(KATMAN(i))) bulunan.push(i)
  }
  for (const k of YASAKLI_KELIMELER) {
    const re = new RegExp(`(^|[^a-z0-9çğıöşü])${k}([^a-z0-9çğıöşü]|$)`, 'i')
    if (re.test(katman)) bulunan.push(k.toUpperCase())
  }
  return [...new Set(bulunan)]
}

export function dilTemizMi(metin: string): boolean {
  return yasakliEslesmeler(metin).length === 0
}

export function tercihEksigi(metin: string, zorunlu: readonly string[] = []): string[] {
  const katman = KATMAN(metin)
  return zorunlu.filter((p) => !katman.includes(KATMAN(p)))
}

export function metinleriTara(metinler: readonly string[]): { kirli: string[]; sayi: number } {
  const kirli: string[] = []
  for (const m of metinler) {
    for (const y of yasakliEslesmeler(m)) kirli.push(y)
  }
  return { kirli: [...new Set(kirli)], sayi: kirli.length }
}
