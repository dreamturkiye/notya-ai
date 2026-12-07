/**
 * Notya Mali — PaddleOCR (PP-OCRv5) TR-resident OCR adapter. KVKK: the document image stays in
 * Türkiye (Kaan's Istanbul VPS); only the extracted TEXT is then structured.
 *
 * Endpoint is ENV-configured (`MALI_OCR_ENDPOINT`, or legacy `PADDLEOCR_URL`) — NEVER a hardcoded
 * host. Hosting is stood up last; until then the endpoint is unset and `ocrDurumu()` → 'bekliyor'.
 * Implemented against the PaddleOCR 3.0 pipeline-serving REST shape:
 *   POST <endpoint>  body { file: <base64>, fileType: 0=PDF | 1=image }
 *   → { result: { ocrResults: [ { prunedResult: { rec_texts[], rec_scores[], rec_boxes[] } } ] } }
 * The response parser is pure and tolerant (also accepts a flat { result: { rec_texts } } / { texts }).
 */

export class OcrBaglantiBekliyor extends Error {
  constructor(msg = 'OCR bağlantısı bekleniyor (yerel PaddleOCR)') {
    super(msg)
    this.name = 'OcrBaglantiBekliyor'
  }
}

export interface OcrSatiri {
  text: string
  /** [x1,y1,x2,y2] bounding box when available. */
  bbox: number[] | null
  skor: number | null
}

export interface OcrSonuc {
  metin: string
  satirlar: OcrSatiri[]
  sayfaSayisi: number
  kaynak: 'paddleocr'
}

export function ocrEndpoint(): string | null {
  const e = process.env.MALI_OCR_ENDPOINT || process.env.PADDLEOCR_URL || ''
  return e.trim() ? e.trim() : null
}

export function ocrDurumu(): 'yapilandirildi' | 'bekliyor' {
  return ocrEndpoint() ? 'yapilandirildi' : 'bekliyor'
}

/** Pure: parse a PaddleOCR 3.0 serving response into normalised lines + full text. Tolerant of shape. */
export function paddleYanitiCoz(json: unknown): OcrSonuc {
  const satirlar: OcrSatiri[] = []
  const root = (json ?? {}) as Record<string, unknown>
  const result = (root.result ?? root) as Record<string, unknown>

  const ocrResults = Array.isArray(result.ocrResults) ? (result.ocrResults as Record<string, unknown>[]) : null
  const pages: Record<string, unknown>[] = ocrResults
    ? ocrResults.map((r) => (r.prunedResult ?? r) as Record<string, unknown>)
    : [result] // flat fallback

  for (const p of pages) {
    const texts = (p.rec_texts ?? p.texts ?? p.rec_text) as unknown
    const scores = (p.rec_scores ?? p.scores) as unknown
    const boxes = (p.rec_boxes ?? p.dt_polys ?? p.rec_polys ?? p.boxes) as unknown
    const arr = Array.isArray(texts) ? (texts as unknown[]) : []
    arr.forEach((t, i) => {
      const text = String(t ?? '').trim()
      if (!text) return
      const skor = Array.isArray(scores) && typeof scores[i] === 'number' ? (scores[i] as number) : null
      let bbox: number[] | null = null
      if (Array.isArray(boxes) && boxes[i]) {
        const b = boxes[i] as unknown
        if (Array.isArray(b)) {
          const flat = (b as unknown[]).flat(Infinity).filter((n) => typeof n === 'number') as number[]
          if (flat.length >= 4) {
            const xs = flat.filter((_, k) => k % 2 === 0)
            const ys = flat.filter((_, k) => k % 2 === 1)
            bbox = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
          }
        }
      }
      satirlar.push({ text, bbox, skor })
    })
  }

  return { metin: satirlar.map((s) => s.text).join('\n'), satirlar, sayfaSayisi: pages.length, kaynak: 'paddleocr' }
}

/**
 * Call the TR-resident PaddleOCR endpoint. Throws `OcrBaglantiBekliyor` when it is not configured
 * (so the caller surfaces a clear pending state, never a silent fail). A transport error propagates
 * for the caller's fallback decision. No host is ever hardcoded.
 */
export async function paddleOcrCalistir(b64: string, mime: string, timeoutMs = 20_000): Promise<OcrSonuc> {
  const endpoint = ocrEndpoint()
  if (!endpoint) throw new OcrBaglantiBekliyor()
  const fileType = mime === 'application/pdf' ? 0 : 1
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ file: b64, fileType }),
      signal: ctrl.signal,
      cache: 'no-store',
    })
    if (!res.ok) throw new Error(`PaddleOCR HTTP ${res.status}`)
    return paddleYanitiCoz(await res.json())
  } finally {
    clearTimeout(t)
  }
}
