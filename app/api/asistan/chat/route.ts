
import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { ayseCevapla } from "@/lib/asistan/ayseCevapla"
import { istekSaatDilimi } from "@/lib/doktor/saatDilimi"
import { saatDilimiSec } from "@/lib/randevu/tarihCozumle"
// NOTYA-YARDIM-01 (Kaan GO 2026-12-04): aynı sohbette uygulama rehberi. Yardım niyeti → yardimCevapla
// (kendini kuran KB, temellendirilmiş adımlar); klinik/meslektaş niyeti → ayseCevapla DEĞİŞMEDEN. Ses/klinik
// omurgası (ayseCevapla, SES-KILIT) hiç değiştirilmez; yönlendirme bu kilitsiz rotada, çağrıdan ÖNCE yapılır.
import { yardimNiyeti } from "@/lib/asistan/yardim/niyet"
import { yardimCevapla } from "@/lib/asistan/yardim/yardimCevapla"

// NOTYA-TEK-BEYIN: yazılı Ayşe — bütün boru hattı (hasta çözümü, dosya paketi, kimlik cevabı, branş kilitleri, doz /
// kaynak kilidi, eylem kartları, hafıza) lib/asistan/ayseCevapla.ts'te; sesli Ayşe (/api/asistan/ses-llm) aynı
// fonksiyonu çağırır. Bu rota yalnız kimliği doğrular ve yanıt sözleşmesini korur.

// SES-OMURGA-V2 (E): next to the database (Supabase us-east-1).
export const preferredRegion = 'iad1'

const getSupabase = () => createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!, { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } }
)

export async function POST(req: NextRequest) {
  try {
    // Auth
    const authHeader = req.headers.get("Authorization")
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ success: false, error: "Yetkisiz" }, { status: 401 })
    }
    const supabase = getSupabase()
    const { data: { user } } = await supabase.auth.getUser(authHeader.split(" ")[1])
    if (!user) return NextResponse.json({ success: false, error: "Geçersiz token" }, { status: 401 })

    const body = await req.json()
    const {
      message,
      asistanSessionId,
      patientId,
      sessionId,
      specialty = "genel",
      personaId: requestedPersona,
      saatDilimi,
    } = body

    // NOTYA-YARDIM-01: uygulama/nasıl-yapılır niyeti (yüksek kesinlik; açık hasta ya da klinik sinyal varsa
    // asla yardıma gitmez) → Ayşe aynı sohbette, kendini kuran KB'den adım adım cevap verir.
    if (typeof message === "string" && yardimNiyeti({ mesaj: message, acikHasta: !!patientId }) === "yardim") {
      const yardim = await yardimCevapla({
        supabase,
        doktorId: user.id,
        mesaj: message,
        meslek: "doktor",
        specialty,
        personaId: requestedPersona,
        asistanSessionId,
      })
      return NextResponse.json({ success: true, data: yardim.veri })
    }

    const sonuc = await ayseCevapla({
      supabase,
      doktorId: user.id,
      oturumId: asistanSessionId,
      mesaj: message,
      kanal: "yazi",
      specialty,
      patientId,
      sessionId,
      personaId: requestedPersona,
      // NOTYA-TAKVIM-TZ-01: client tz on every request; cookie (DoktorChrome) when the body has none; TRT last.
      saatDilimi: saatDilimiSec(typeof saatDilimi === "string" ? saatDilimi : null, istekSaatDilimi()),
    })
    if (!sonuc.ok) return NextResponse.json(sonuc.govde, { status: sonuc.durum })
    return NextResponse.json({ success: true, data: sonuc.cevap.veri })

  } catch (error) {
    console.error("[asistan/chat]", error)
    return NextResponse.json({ success: false, error: "Asistan yanıt veremedi" }, { status: 500 })
  }
}
