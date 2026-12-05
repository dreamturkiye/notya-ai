/**
 * ICD-10 katalog araması — tek kaynak. app/api/doktor/araclar/icd10/route.ts (Doktor Araçları + not
 * revizyon ekranı) ve Ayşe `icd_ekle` eylemi (core/eylemler/notDuzeltme.ts) aynı aramayı kullanır,
 * böylece "geçerli katalogdan kod seç" (spec §2) her yerde aynı davranır.
 *
 * NOTYA-PSEUDO-01: sorgu her zaman kimliksizleştirilir (yapıştırılan tanı satırı bazen bir ad / kimlik
 * getirebilir). assertNoTckn son savunma.
 */
import { pseudonymize, assertNoTckn } from '@/lib/security/pseudonymize'

export interface IcdKatalogSonuc {
  kod: string
  turkceAciklama: string
  ingilizceAciklama: string
  bolum: string
  guven: number
}

interface GroqResponse {
  choices: Array<{ message: { content: string } }>
}

async function groqChat(systemPrompt: string, userPrompt: string): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY || process.env.XAI_API_KEY || process.env.GROK_API_KEY || ''
  const apiBase = process.env.GROQ_API_KEY ? 'https://api.groq.com/openai/v1' : 'https://api.x.ai/v1'
  const modelId = process.env.GROQ_API_KEY ? 'llama-3.3-70b-versatile' : 'grok-3-mini'
  if (!apiKey) throw new Error('GROQ_API_KEY tanımlı değil')

  const response = await fetch(apiBase + '/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: modelId,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.1,
      max_tokens: 2000,
    }),
  })
  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Groq API hatası: ${response.status} - ${errorText}`)
  }
  const data: GroqResponse = await response.json()
  return data.choices[0]?.message?.content || '{}'
}

const SISTEM_ISTEM =
  'ICD-10 kodlama uzmanısın. Verilen Türkçe tanı için en uygun ICD-10 kodlarını bul. SADECE JSON: {sonuclar:[{kod,turkceAciklama,ingilizceAciklama,bolum,guven}]} (max 5 results, guven 0-100)'

/**
 * Bir tanı için ICD-10 adaylarını (en çok 5, güven sıralı) döndürür. Boş/çok kısa sorguda [].
 * Model yanıtı işlenemezse boş dizi döner (çağıran kod kararı verir); ağ/anahtar hatası fırlatır.
 */
export async function icd10Ara(sorgu: string): Promise<IcdKatalogSonuc[]> {
  const q = String(sorgu || '').trim()
  if (q.length < 2) return []
  const { text: guvenliSorgu } = pseudonymize(q)
  const userPrompt = `Tani: ${guvenliSorgu}`
  assertNoTckn(userPrompt, 'icd10')

  const ham = await groqChat(SISTEM_ISTEM, userPrompt)
  let parsed: { sonuclar?: IcdKatalogSonuc[] }
  try {
    parsed = JSON.parse(ham)
  } catch {
    return []
  }
  return Array.isArray(parsed.sonuclar)
    ? parsed.sonuclar
        .slice(0, 5)
        .filter((s) => s && s.kod && s.turkceAciklama && typeof s.guven === 'number')
    : []
}
