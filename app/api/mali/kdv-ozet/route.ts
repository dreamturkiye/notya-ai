import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { kdvOzetHesapla } from "@/lib/mali/muhasebe/kdvOzet"

const getSB = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } })

export async function GET(req: NextRequest) {
  try {
    const auth = req.headers.get("Authorization")?.replace("Bearer ", "")
    if (!auth) return NextResponse.json({ error: "Oturum bulunamadı. Lütfen tekrar giriş yapın." }, { status: 401 })
    const sb = getSB()
    const { data: { user } } = await sb.auth.getUser(auth)
    if (!user) return NextResponse.json({ error: "Oturum bulunamadı. Lütfen tekrar giriş yapın." }, { status: 401 })

    const donem = req.nextUrl.searchParams.get("donem") || new Date().toISOString().slice(0,7)
    const musteriId = req.nextUrl.searchParams.get("musteriId")

    let q = sb.from("normalized_transactions").select("*")
      .eq("musavir_id", user.id)
      .eq("donem", donem)

    if (musteriId) q = (q as any).eq("musteri_id", musteriId)
    const { data: txns } = await q

    // MALI-RAPOR-01: tek saf hesap (lib/mali/muhasebe/kdvOzet) — /api/mali/rapor ile paylaşılır.
    const ozet = kdvOzetHesapla(txns ?? [], donem)
    return NextResponse.json({ success: true, ...ozet })
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Hata" }, { status: 500 })
  }
}
