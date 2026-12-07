import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { MALI_PERSONAS, getMaliPersona, buildMaliSystemPromptParcalari, type MaliPersonaId } from "@/lib/mali/maliPersonaEngine"
import { quickClassifyMali } from "@/lib/mali/maliIntentParser"
import { toAddressableUser } from "@/lib/userProfile"
import { aiCagir } from "@/lib/ai/cagir"
import { gecmisiKirp } from "@/lib/ai/modeller"
import { hafizaYukle, seansIsle, type HafizaOzeti } from "@/lib/doktor/hafiza"
import { maliAracTanimlari } from "@/lib/mali/eylem/araclar"
import { maliEylemIstemBlogu } from "@/lib/mali/eylem/istem"
import { maliOneriHazirla } from "@/lib/mali/eylem/oneri"
import { maliBugun, type MukellefOzeti } from "@/lib/mali/eylem/tipler"
// NOTYA-MALI-REHBER-01: "nasıl yapılır / nerede" niyeti → aynı sohbette, kendini kuran KB'den grounded,
// adım adım cevap + tappable "götür" (eylemYonlendirme). Kilitli ses yolu (/asistan/mali) hiç dokunulmaz;
// bu yalnız yazılı mali-chat'te, LLM çağrısından ÖNCE çalışır. Reuse: doktor tarafındaki yardimCevapla.
import { maliYardimNiyeti, maliNavRehberBlogu } from "@/lib/mali/derya/rehber"
import { yardimCevapla } from "@/lib/asistan/yardim/yardimCevapla"
// MALI-BETA-FEEDBACK-01: müşavir mesajı bir geri bildirim (hata/öneri/kafa karışıklığı) ise, Derya
// normal cevabını vermeye devam eder; geri bildirim AYRICA mali_beta_feedback'e yazılır + Telegram'a
// iletilir. EK LLM çağrısı YOK (ucuz heuristik), non-blocking yan-etki (sohbeti asla bloklamaz).
import { feedbackSinifla } from "@/lib/mali/feedback/siniflandir"
import { feedbackYazArkaPlan } from "@/lib/mali/feedback/yaz"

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

    const { message, maliSessionId, musteriId, sessionId, personaId, ekran } = await req.json()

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

    // MALI-BETA-FEEDBACK-01: geri bildirim yakalama — hangi cevap yolu çalışırsa çalışsın (yardım
    // veya normal sohbet) mesaj bir geri bildirimse non-blocking olarak loglanır + Telegram'a gider.
    // Derya yine normal cevabını verir; bu yalnız bir yan-etkidir. ozet = müşavirin KENDİ sözleri.
    if (typeof message === "string") {
      const sinif = feedbackSinifla(message)
      if (sinif.feedback) {
        feedbackYazArkaPlan(supabase, {
          musavirId: user.id,
          musteriId: musteriId || null,
          ekran: (typeof ekran === "string" && ekran.trim() ? ekran : "mali-chat"),
          kaynak: "derya_chat",
          tur: sinif.tur,
          kritik: sinif.kritik,
          ozet: message,
          baglam: { yuzey: "sohbet" },
        })
      }
    }

    // NOTYA-MALI-REHBER-01: "nasıl yapılır / nerede" niyeti → grounded KB cevabı + tappable "götür"
    // (eylemYonlendirme). LLM çağrılmaz (hızlı, jeton tasarruflu, uydurma yok). Ses-kilit yolu dokunulmaz.
    if (typeof message === "string" && maliYardimNiyeti({ mesaj: message }) === "yardim") {
      const yardim = await yardimCevapla({
        supabase, doktorId: user.id, mesaj: message, meslek: "mali_musavirlik", specialty: null,
        asistanSessionId: session?.id ?? null,
      })
      const speech = String((yardim.veri.speech as string) ?? "")
      const eylemYonlendirme = (yardim.veri.eylemYonlendirme as { etiket: string; yol: string } | null) ?? null
      try {
        if (session) await supabase.from("mali_sessions").update({ messages: [...session.messages, { role: "user", content: message }, { role: "assistant", content: speech }] }).eq("id", session.id)
      } catch { /* devamlılık en iyi çaba */ }
      return NextResponse.json({ success: true, data: { speech, proactiveWarning: null, action: null, eylemOnerileri: [], eylemYonlendirme, maliSessionId: session?.id ?? null } })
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

    // MALI-DERYA-EYLEM-01: Derya acts like Ayşe — she PREPARES actions, the müşavir CONFIRMS. The action
    // catalog goes in the prompt; the model's `action` becomes a taslak confirm card (nothing is written here).
    // mükellef (müşteri) is resolved SERVER-SIDE from musteriId; a model-supplied id never reaches an action.
    const mukellef: MukellefOzeti | null = musteri
      ? { id: String((musteri as { id: string }).id), ad: String((musteri as { sirket_adi?: string }).sirket_adi ?? ''), vergiNo: ((musteri as { vergi_no?: string }).vergi_no ?? null), sirketTuru: ((musteri as { sirket_turu?: string }).sirket_turu ?? null) }
      : null
    const araclar = maliAracTanimlari({ mukellefVar: Boolean(mukellef) })
    const eylemBlogu = maliEylemIstemBlogu(araclar)

    // NOTYA-MALIYET-01: mevzuat tavsiyesi (sohbet-uzman; LUNAPRO-01: birincil Luna-Pro)
    const aiResponse = await aiCagir({
      gorev: "sohbet-uzman",
      doctorId: user.id,
      // prompt caching: kimlik + kurallar bloğu önbellekli; öğrenilenler / aktif kayıt + eylem kataloğu arkasından
      system: [{ metin: sistem.sabit, onbellek: true }, { metin: sistem.degisken + eylemBlogu + "\n\n" + maliNavRehberBlogu() }],
      messages: gecmisiKirp(session.messages as { role: 'user' | 'assistant', content: string }[]).concat([{ role: "user", content: message }])
    })

    const rawText = aiResponse.content[0].type === "text" ? aiResponse.content[0].text : "{}"
    let speech = ''
    let action: { type?: string; payload?: Record<string, unknown>; alan_kaynaklari?: unknown } | null = null
    let proactiveWarning: string | null = null
    try {
      const parsed = JSON.parse(rawText)
      speech = String(parsed.speech ?? '')
      action = parsed.action ?? null
      proactiveWarning = parsed.proactiveWarning ?? null
    } catch { speech = rawText.trim() }

    // MALI-DERYA-EYLEM-01: a model action → taslak onay kartı. HİÇBİR ŞEY YAZILMAZ.
    const eylemOnerileri: unknown[] = []
    if (action?.type) {
      try {
        const girdi: Record<string, unknown> = { ...(action.payload || {}), alan_kaynaklari: action.alan_kaynaklari }
        const oneri = await maliOneriHazirla({
          ctx: { supabase, musavirId: user.id, mukellef, oneriId: '', bugun: maliBugun() },
          anahtar: String(action.type),
          girdi,
          yuzey: 'sohbet',
          suzgec: { mukellefVar: Boolean(mukellef) },
        })
        if (oneri) eylemOnerileri.push(oneri)
      } catch (e) { console.error('[mali-chat] eylem önerisi', e) }
    }

    // Log for continuity (mevcut mali_actions tablosu).
    if (action?.type) {
      await supabase.from("mali_actions").insert({ mali_session_id: session.id, action_type: action.type, input_text: message, ai_response: speech, action_data: action })
    }

    if (!speech && eylemOnerileri.length) speech = 'Kartı hazırladım — onaylarsanız işleme alıyorum.'

    await supabase.from("mali_sessions").update({ messages: [...session.messages, { role: "user", content: message }, { role: "assistant", content: speech }] }).eq("id", session.id)

    return NextResponse.json({ success: true, data: { speech, proactiveWarning, action, eylemOnerileri, eylemYonlendirme: null, maliSessionId: session.id } })
  } catch (error) {
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}