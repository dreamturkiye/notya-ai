export const dynamic = "force-dynamic"
import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { randomUUID } from "node:crypto"
import { voiceIdForMali } from "@/lib/asistan/elevenVoices"
import { sesMotorunuSabitle, SES_TEMEL_ANAHTARLAR_TR } from "@/lib/asistan/sesMotoru"
// NOTYA-DERYA-SES-BEYIN-01 (Kaan VOICE-LOCK GO 2026-12-08): mint Derya's Custom-LLM conversation token
// (same signer/shape as Ayşe's signed-url) so the mali voice is driven by OUR mali brain
// (/api/asistan/mali-ses-llm → lib/mali/maliSesLlm.ts), not ElevenLabs' hosted generic agent.
import { sesJetonuImzala } from "@/lib/asistan/sesJetonu"
import { getMaliPersona } from "@/lib/mali/maliPersonaEngine"

const getSupabase = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } })
const AGENT_ID = process.env.MALI_MUSAVIR_AGENT_ID || "agent_4301kvraprgwf5btftn0k836t55m"

/** Switch that turns the mali Custom-LLM brain on. OFF (default) → the hosted path below is byte-for-byte
 *  unchanged, so the current mali voice never breaks. Kaan sets this ON the same time he points the mali agent's
 *  "Custom LLM" server URL at /api/asistan/mali-ses-llm/v1 (see docs/OPEN-COMMITMENTS.md). */
const maliOzelLlmAcik = () => {
  const v = String(process.env.MALI_SES_OZEL_LLM || "").trim().toLowerCase()
  return v === "1" || v === "on" || v === "true" || v === "acik" || v === "açık"
}

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get("Authorization")
    if (!authHeader?.startsWith("Bearer ")) return NextResponse.json({ error: "Oturum bulunamadı. Lütfen tekrar giriş yapın." }, { status: 401 })
    const sb = getSupabase()
    const { data: { user }, error: ae } = await sb.auth.getUser(authHeader.split(" ")[1])
    if (ae || !user) return NextResponse.json({ error: "Oturum bulunamadı. Lütfen tekrar giriş yapın." }, { status: 401 })

    const elKey = process.env.ELEVENLABS_API_KEY
    if (!elKey) return NextResponse.json({ error: "ElevenLabs key missing" }, { status: 500 })

    // SES-OMURGA-V2 (Kaan "go" 2026-12-06): pin the full v2 conversation config (turn_v3, scribe_realtime
    // quality:high, skip_turn, Turkish soft-timeout filler, language tr), not only the TTS Flash lock — matching
    // the doctor route (app/api/asistan/signed-url/route.ts).
    await sesMotorunuSabitle(AGENT_ID, elKey, fetch, { dil: "tr", anahtarKelimeler: SES_TEMEL_ANAHTARLAR_TR, ozelLlm: true })

    // Fetch musteri context if provided
    const musteriId = req.nextUrl.searchParams.get("musteriId")
    let musteriContext = null
    if (musteriId) {
      const { data: m } = await sb.from("mali_musteriler").select("*").eq("id", musteriId).eq("musavir_id", user.id).single()
      if (m) {
        musteriContext = {
          sirketAdi: m.sirket_adi,
          vergiNo: m.vergi_no,
          yetkiliKisi: m.yetkili_kisi,
          faaliyetAlani: m.faaliyet_alani,
          sirketTuru: m.sirket_turu,
          notlar: m.notlar
        }
      }
    }

    // SAGLAMLIK-2026-10: asılı kalan jeton ucu fonksiyonu kilitlemesin; aşım mevcut 502 yoluna düşer.
    const resp = await fetch(`https://api.elevenlabs.io/v1/convai/conversation/token?agent_id=${AGENT_ID}`, { headers: { "xi-api-key": elKey }, signal: AbortSignal.timeout(15_000) })
    if (!resp.ok) { const err = await resp.text(); return NextResponse.json({ error: `ElevenLabs ${resp.status}: ${err}` }, { status: 502 }) }
    const body = await resp.json()
    let wssUrl: string
    if (body.signed_url) wssUrl = body.signed_url
    else if (body.token)       // Decode JWT to extract real signed_url from ElevenLabs token metadata
      try {
        const p = JSON.parse(Buffer.from(body.token.split('.')[1], 'base64').toString('utf-8'))
        const m = JSON.parse(p.metadata || '{}')
        wssUrl = m.signed_url || `wss://api.elevenlabs.io/v1/convai/conversation?agent_id=${AGENT_ID}&token=${body.token}`
      } catch { wssUrl = `wss://api.elevenlabs.io/v1/convai/conversation?agent_id=${AGENT_ID}&token=${body.token}` }
    else return NextResponse.json({ error: "Unexpected ElevenLabs response" }, { status: 502 })

    // Fetch recent ingested documents for context
    const { data: belgeler } = await sb.from('mali_belgeler')
      .select('belge_turu,donem,ozet,toplam_tutar,inceleme_bekliyor,created_at')
      .eq('musavir_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5)
    const incelemeCount = belgeler?.filter(b => b.inceleme_bekliyor)?.length || 0

    // NOTYA-DERYA-SES-BEYIN-01: when the flag is on AND the jeton secret exists, mint Derya's Custom-LLM token
    // (müşavir/oturum/mükellef read ONLY from it, like Ayşe) and switch the client to the mali brain. Any failure
    // falls back silently to the hosted path (tekBeyin stays null) — the voice still works.
    let tekBeyin: { asistan_session_id: string; notya_jeton: string } | null = null
    if (maliOzelLlmAcik()) {
      try {
        const { data: s } = await sb.from("mali_sessions").insert({ musavir_id: user.id, musteri_id: musteriId || null, persona_id: getMaliPersona(), messages: [], active_context: {} }).select("id").single()
        const oturumId = (s as { id?: string } | null)?.id || null
        const jeton = oturumId ? sesJetonuImzala({ d: user.id, o: oturumId, s: "mali_musavirlik", p: musteriId || null, pe: getMaliPersona(), c: randomUUID() }) : null
        if (oturumId && jeton) tekBeyin = { asistan_session_id: oturumId, notya_jeton: jeton }
      } catch (e) { console.error("[mali-signed-url] tek beyin", e instanceof Error ? e.name : "hata") }
    }

    return NextResponse.json({
      signed_url: wssUrl,
      agent_id: AGENT_ID,
      voice_id: voiceIdForMali(),
      musteriContext,
      belgelerContext: belgeler || [],
      incelemeCount,
      ...(tekBeyin ? { tek_beyin: true, notya_jeton: tekBeyin.notya_jeton, asistan_session_id: tekBeyin.asistan_session_id } : {}),
    })
  } catch (e: unknown) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
