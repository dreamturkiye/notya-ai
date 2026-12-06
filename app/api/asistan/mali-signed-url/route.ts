export const dynamic = "force-dynamic"
import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { voiceIdForMali } from "@/lib/asistan/elevenVoices"
import { sesMotorunuSabitle, SES_TEMEL_ANAHTARLAR_TR } from "@/lib/asistan/sesMotoru"

const getSupabase = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } })
const AGENT_ID = process.env.MALI_MUSAVIR_AGENT_ID || "agent_4301kvraprgwf5btftn0k836t55m"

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
    return NextResponse.json({
      signed_url: wssUrl,
      agent_id: AGENT_ID,
      voice_id: voiceIdForMali(),
      musteriContext,
      belgelerContext: belgeler || [],
      incelemeCount,
    })
  } catch (e: unknown) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
