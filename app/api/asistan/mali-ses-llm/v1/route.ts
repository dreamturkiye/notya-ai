/**
 * NOTYA-DERYA-SES-BEYIN-01 — aynı Derya Custom LLM ucu, Server URL'i yol eklenmeden çağıran istemciler için
 * (…/mali-ses-llm/v1). Asıl yol: ./chat/completions. Mantık: lib/mali/maliSesLlm.ts.
 */
import type { NextRequest } from 'next/server'
import { maliSesLlmPost } from '@/lib/mali/maliSesLlm'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(req: NextRequest) {
  return maliSesLlmPost(req)
}
