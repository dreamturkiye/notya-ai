import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { MALI_PERSONAS, getMaliPersona, buildMaliSystemPromptParcalari, type MaliPersonaId } from "@/lib/mali/maliPersonaEngine"
import { quickClassifyMali } from "@/lib/mali/maliIntentParser"
import { toAddressableUser } from "@/lib/userProfile"
import { aiCagir } from "@/lib/ai/cagir"
import { gecmisiKirp } from "@/lib/ai/modeller"
import { hafizaYukle, seansIsle, type HafizaOzeti } from "@/lib/doktor/hafiza"

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!, { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } }
)

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("Authorization")
    if (!authHeader) return NextResponse.json({ success: false, error: "Oturum bulunamadı. Lütfen tekrar giriş yapın." }, { status: 401 })
    
    const token = authHeader.split(" ")[1]
    const { data: { user } } = await supabase.auth.getUser(token)
    if (!user) return NextResponse.json({ success: false, error: "Oturum bulunamadı. Lütfen tekrar giriş yapın." }, { status: 401 })

    const { message, maliSessionId, musteriId, sessionId, personaId } = await req.json()

    const { data: userRow } = await supabase.from("users").select("*").eq("id", user.id).maybeSingle()
    if (!userRow) return NextResponse.json({ success: false, error: "User not found" }, { status: 404 })

    const { data: prefs } = await supabase.from("mali_preferences").select("*").eq("musavir_id", user.id).maybeSingle()

    let session
    if (maliSessionId) {
      const { data: sessionData } = await supabase.from("mali_sessions").select("*").eq("id", maliSessionId).eq("musavir_id", user.id).single()
      session = sessionData
    } else {
      const { data: newSession } = await supabase.from("mali_sessions").insert({
        musavir_id: user.id,
        musteri_id: musteriId || null,
        persona_id: personaId || null,
        messages: [],
        active_context: {}
      }).select().single()
      session = newSession
    }

    let musteri = null
    if (musteriId) {
      const { data: musteriData } = await supabase.from("mali_musteriler").select("*").eq("id", musteriId).maybeSingle()
      musteri = musteriData
    }

    // DERYA-BEYIN-01: Ayşe hafıza/meslektaş beyni (birebir paylaşılan altyapı), müşavir id ile.
    // En iyi gayret: hafıza erişilemezse Derya hafızasız ama sorunsuz çalışır.
    let beyin: HafizaOzeti | null = null
    try {
      beyin = await hafizaYukle(supabase, user.id)
      await seansIsle(supabase, user.id, 'sohbet')
    } catch { beyin = null }

    const persona = MALI_PERSONAS[getMaliPersona()]
    const sistem = buildMaliSystemPromptParcalari(persona, prefs, musteri || null, (userRow ? { id: String((userRow as { id?: string }).id ?? ''), name: String((userRow as { full_name?: string }).full_name ?? '') } : null), beyin)

    // NOTYA-MALIYET-01: mevzuat tavsiyesi (sohbet-uzman; LUNAPRO-01: birincil Luna-Pro)
    const aiResponse = await aiCagir({
      gorev: "sohbet-uzman",
      doctorId: user.id,
      // prompt caching: kimlik + kurallar bloğu önbellekli; öğrenilenler / aktif kayıt arkasından
      system: [{ metin: sistem.sabit, onbellek: true }, { metin: sistem.degisken }],
      messages: gecmisiKirp(session.messages as { role: 'user' | 'assistant', content: string }[]).concat([{ role: "user", content: message }])
    })

    const rawText = aiResponse.content[0].type === "text" ? aiResponse.content[0].text : "{}"
    const { speech, action, proactiveWarning } = JSON.parse(rawText)

    if (action) {
      await supabase.from("mali_actions").insert({
        mali_session_id: session.id,
        action_type: action.type,
        input_text: message,
        ai_response: speech,
        action_data: action
      })
    }

    await supabase.from("mali_sessions").update({ messages: [...session.messages, { role: "user", content: message }, { role: "assistant", content: speech }] }).eq("id", session.id)

    return NextResponse.json({ success: true, data: { speech, proactiveWarning, action, maliSessionId: session.id } })
  } catch (error) {
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}