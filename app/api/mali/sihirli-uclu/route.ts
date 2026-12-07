import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { deryaOzet, type IslenmisBelge } from '@/lib/mali/derya/otomasyon'

const getSB = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } })

/**
 * The "sihirli üçlü" dashboard feed: Derya's exception-surfacing summary + time saved over a
 * period's processed documents (all scoped to the signed-in müşavir + optional mükellef). One
 * round trip — no polling. Reads only.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!auth) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
    const sb = getSB()
    const { data: { user }, error: ae } = await sb.auth.getUser(auth)
    if (ae || !user) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })

    const { donem, musteriId } = await req.json().catch(() => ({ donem: '', musteriId: null }))
    const d = donem || new Date().toISOString().slice(0, 7)

    let q = sb.from('mali_belgeler').select('id,belge_turu,auto_detected_turu,guven_skor,inceleme_bekliyor,firma_adi,musteri_id').eq('musavir_id', user.id).eq('donem', d)
    if (musteriId) q = (q as unknown as { eq: (k: string, v: string) => typeof q }).eq('musteri_id', musteriId)
    const { data: belgeler } = await q

    // Mükellef adlarını tek sorguda çöz (N+1 yok).
    const musteriAdlari = new Map<string, string>()
    const ids = [...new Set((belgeler ?? []).map((b) => b.musteri_id).filter(Boolean) as string[])]
    if (ids.length) {
      const { data: musteriler } = await sb.from('mali_musteriler').select('id,sirket_adi').in('id', ids)
      for (const m of musteriler ?? []) musteriAdlari.set(String(m.id), String(m.sirket_adi ?? ''))
    }

    const islenmis: IslenmisBelge[] = (belgeler ?? []).map((b) => {
      const guvenSkor = Number(b.guven_skor) || 0
      const eksik = guvenSkor < 40
      const otomatikOnaylandi = guvenSkor >= 85 && !b.inceleme_bekliyor
      return {
        id: String(b.id),
        tur: String(b.belge_turu || b.auto_detected_turu || 'diger_belge'),
        guvenSkor,
        otomatikOnaylandi,
        eksik,
        mukellefAdi: b.musteri_id ? musteriAdlari.get(String(b.musteri_id)) ?? null : null,
      }
    })

    const ozet = deryaOzet(islenmis)
    return NextResponse.json({ success: true, donem: d, toplamBelge: islenmis.length, ...ozet })
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Hata' }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  const donem = new URL(req.url).searchParams.get('donem') || ''
  return POST(new NextRequest(req.url, { method: 'POST', headers: req.headers, body: JSON.stringify({ donem }) }))
}
