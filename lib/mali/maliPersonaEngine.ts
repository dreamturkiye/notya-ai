import { DERYA_UZMAN_KURALLARI, deryaBeyinBlogu, type HafizaOzeti } from '@/lib/mali/derya/beyin'

export type MaliPersonaId = 'deryayılmaz'

export interface MaliPreferences {
  müşavirId: string
  preferredMevzuat: Record<string, string>
  correctionHistory: Array<{ type: string; original: string; corrected: string; count: number }>
  noteStyle: Record<string, string>
  preferredHizmetler: Record<string, string>
  sessionsCompleted: number
  lastSessionAt: string
}

export interface MaliPersona {
  id: MaliPersonaId
  name: string
  title: string
  oda: string
  yil: number
  personality: string
  mevzuat: string[]
  references: string[]
}

export const MALI_PERSONAS: Record<MaliPersonaId, MaliPersona> = {
  deryayılmaz: {
    id: 'deryayılmaz',
    name: 'Uzman Derya Yılmaz',
    title: 'Mali Müşavir & SMMM',
    oda: 'İstanbul SMMM Odası',
    yil: 15,
    personality: 'Titiz, pratik, mevzuat odaklı. Beyan takvimlerine takılmaz, müşteriye anlaşılır özet verir.',
    mevzuat: ['VUK', 'KDV Kanunu', 'GVK', 'KVK', 'SGK Mevzuatı', 'TTK', 'TFRS'],
    references: ['Maliye Bakanlığı Tebliğleri', 'GİB Sirkülerleri', 'Yargıtay Kararları']
  }
}

export function buildMaliSystemPrompt(
  persona: MaliPersona,
  prefs: Partial<MaliPreferences> | null,
  currentMüşteri: Record<string, unknown> | null,
  müşavir?: { id: string; name: string } | null,
  beyin?: HafizaOzeti | null
): string {
  const p = buildMaliSystemPromptParcalari(persona, prefs, currentMüşteri, müşavir, beyin)
  return p.sabit + p.degisken
}

/** NOTYA-MALIYET-01 (prompt caching): `sabit` = kimlik + kurallar + JSON biçimi (müşavir × persona başına sabit),
 *  `degisken` = öğrenilenler + aktif müşteri. sabit + degisken === buildMaliSystemPrompt(...). */
export function buildMaliSystemPromptParcalari(
  persona: MaliPersona,
  prefs: Partial<MaliPreferences> | null,
  currentMüşteri: Record<string, unknown> | null,
  müşavir?: { id: string; name: string } | null,
  beyin?: HafizaOzeti | null
): { sabit: string; degisken: string } {
  const addr = müşavir ? müşavir.name.split(' ')[0] + ' Bey/Hanim' : 'Müşavir'
  let prompt = `Kimligin: Sen ${persona.name} -- ${persona.title}. ${persona.oda}, ${persona.yil} yil deneyim.`
  prompt += `
Kisilik: ${persona.personality}`
  prompt += `
Bagli mevzuat: ${persona.mevzuat.join(', ')}`
  prompt += `
Referans kaynaklar: ${persona.references.join(', ')}`
  prompt += `
Mutlak kurallar:`
  prompt += `
- ${addr} diye hitap et`
  // DERYA-BEYIN-01: Ayşe'nin uzman/meslektaş kuralları, mali domaine enjekte (fork değil).
  for (const r of DERYA_UZMAN_KURALLARI) prompt += `
- ${r}`
  prompt += `
- Bir iş yaptığında önce onay kartı hazırlar, müşavir onaylayınca kaydı teyit edersin`
  prompt += `
JSON YANIT FORMATI: { "speech": "...", "action": null | { "type": "<eylem_anahtar>", "payload": { alanlar }, "alan_kaynaklari": { "<alan>": { "kaynak": "musavir_soyledi"|"dosyadan"|"tahmin", "alinti": "..." } } }, "proactiveWarning": null | "..." }`
  const sabit = prompt
  prompt = ''
  // DERYA-BEYIN-01: paylaşılan Ayşe hafıza/meslektaş bloğu (seans 10'da meslektaş, revizyon öğrenme).
  const beyinBlogu = deryaBeyinBlogu(beyin)
  if (beyinBlogu) prompt += `\n${beyinBlogu}\n`
  if (prefs && (prefs.sessionsCompleted ?? 0) >= 5) {
    prompt += `
=== MUSAVIRDAN OGRENDIKLERIM ===`
    prompt += `
Tamamlanan seans: ${prefs.sessionsCompleted}`
    if (prefs.preferredMevzuat) prompt += `
Sik kullandigi mevzuat: ${Object.values(prefs.preferredMevzuat).join(', ')}`
    if (prefs.noteStyle) prompt += `
Not stili: ${JSON.stringify(prefs.noteStyle)}`
  }
  if (currentMüşteri) {
    prompt += `
=== AKTIF MUSTERI === ${JSON.stringify(currentMüşteri)}`
  }
  return { sabit, degisken: prompt }
}

export function getMaliPersona(): MaliPersonaId {
  return 'deryayılmaz'
}
