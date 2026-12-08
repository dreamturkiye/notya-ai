/**
 * NOTYA-DERYA-SES-BEYIN-01 — Derya (mali) Custom LLM ucu (Chat Completions, SSE). Ajanın "Server URL"i
 * https://<alan>/api/asistan/mali-ses-llm/v1 ; ElevenLabs /chat/completions ekler. Mantık: lib/mali/maliSesLlm.ts.
 * Ayşe'nin ses yolundan (app/api/asistan/ses-llm) tam izole — mali beyne yönlendirir, klinik beyne değil.
 */
import type { NextRequest } from 'next/server'
import { maliSesLlmPost } from '@/lib/mali/maliSesLlm'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60
export const preferredRegion = 'iad1'

export async function POST(req: NextRequest) {
  return maliSesLlmPost(req)
}
