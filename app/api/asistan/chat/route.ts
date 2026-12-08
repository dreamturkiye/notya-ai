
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
// NOTYA-ASISTAN-GERI-01 (Kaan, 2026-12-08): yazılı Ayşe ifadesi bir uygulama geri bildirimiyse (hata /
// "şu bölüm daha detaylı olmalı" / özellik isteği), Ayşe normal cevabını DEĞİŞTİRMEDEN verir; geri bildirim
// AYRICA doktor_beta_feedback'e yazılır + doktor Telegram botuna iletilir. Additif, non-blocking yan-etki
// (ortak gözlemci); ses-kilit yolu hiç çağrılmaz. Onay ("Not aldım…") kilitsiz UI'da (AsistanYuzenPanel).
import { geriBildirimGozle } from "@/lib/asistan/geriBildirim/gozlemci"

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

    // NOTYA-ASISTAN-GERI-01: her yazılı ifade additif olarak gözlenir (hangi cevap yolu çalışırsa çalışsın —
    // yardım ya da normal sohbet). Geri bildirimse non-blocking yazılır + Telegram'a gider; Ayşe cevabı
    // değişmez/gecikmez. ozet = hekimin KENDİ sözleri; hasta verisi EKLENMEZ (PHI/KVKK).
    if (typeof message === "string") {
      geriBildirimGozle({
        urun: "doktor",
        supabase,
        metin: message,
        doktorId: user.id,
        ekran: typeof (body as { ekran?: unknown }).ekran === "string" && (body as { ekran?: string }).ekran?.trim() ? (body as { ekran?: string }).ekran! : "ayse-yazi",
        kaynak: "ayse_yazi",
        brans: typeof specialty === "string" ? specialty : null,
        yuzey: "yazi",
      })
    }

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
