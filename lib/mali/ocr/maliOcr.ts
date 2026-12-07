/**
 * Notya Mali — OCR policy for the ingestion pipeline. Runtime SELECTOR, zero-code-change swap.
 *
 * - `MALI_OCR_ENDPOINT` (PaddleOCR on Kaan's Istanbul VPS) SET  → TR-resident PaddleOCR (production target).
 * - endpoint UNSET (today, incl. Vercel prod)                   → the existing overseas vision model
 *   (OpenRouter) is the ACTIVE, WORKING path — ON by default, NOT a disabled/pending state.
 *
 * So fiş / Z raporu / fatura OCR works end-to-end on Vercel right now, and upgrades to PaddleOCR the
 * moment the endpoint env is set — no code change. KVKK: the overseas path is the INTERIM for testing
 * (Örnek/sample docs); TR-resident PaddleOCR is the production target. There is no native OCR binary
 * in the app bundle — all OCR is an outbound HTTP call (Vercel-serverless safe).
 */
import { ocrEndpoint, paddleOcrCalistir, OcrBaglantiBekliyor, type OcrSonuc } from './paddleOcr'

export type OcrMod = 'paddle' | 'yurtdisi'

export interface OcrPolitika {
  mod: OcrMod
  sebep: string
  trResident: boolean
}

export function ocrPolitika(): OcrPolitika {
  if (ocrEndpoint()) return { mod: 'paddle', sebep: 'Yerel PaddleOCR yapılandırıldı (TR-resident)', trResident: true }
  return { mod: 'yurtdisi', sebep: 'Yerel OCR endpoint yok — yurt dışı vision modeli aktif (geçici, test için)', trResident: false }
}

/**
 * Get OCR text per policy. 'paddle' → PaddleOCR text (TR-resident). 'yurtdisi' → `null`, meaning the
 * caller uses the existing overseas vision path (the pipeline's current working image flow). Image/PDF
 * only. When PaddleOCR IS configured, a transport failure propagates (it must NOT silently fall back
 * overseas — that would defeat the KVKK posture); the caller decides.
 */
export async function belgeOcrMetni(b64: string, mime: string): Promise<OcrSonuc | null> {
  if (ocrPolitika().mod === 'yurtdisi') return null
  return paddleOcrCalistir(b64, mime)
}

export { OcrBaglantiBekliyor }
