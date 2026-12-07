/**
 * MALI-DERYA-EYLEM-01 — Derya'nın onay katmanı API'si.
 * POST { adim: 'onayla'|'vazgec'|'geri_al', oneriId, duzeltmeler?, mesajId? } — müşavirin kart kararı.
 * GET  ?musteriId=... — bekleyen taslaklar (müşavir + mükellef kapsamlı).
 * Her şey musavir_id ile kapsanır (mali RLS: service-role + uygulama kodu izolasyonu).
 */
import { NextRequest, NextResponse } from 'next/server'
import { servisSupabase, maliMusavir } from '@/lib/mali/musteri-dosyasi/sunucu'
import { maliEylemOnayla, maliEylemVazgec, maliEylemGeriAl } from '@/lib/mali/eylem/onayla'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
  const musteriId = req.nextUrl.searchParams.get('musteriId')
  let q = sb.from('mali_eylem_onerileri').select('*').eq('musavir_id', musavirId).eq('durum', 'taslak').order('created_at', { ascending: false }).limit(50)
  if (musteriId) q = q.eq('musteri_id', musteriId)
  const { data, error } = await q
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, data: data ?? [] })
}

export async function POST(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const { adim, oneriId, duzeltmeler, mesajId } = body as { adim?: string; oneriId?: string; duzeltmeler?: Record<string, unknown>; mesajId?: string }
  if (!oneriId) return NextResponse.json({ error: 'oneriId zorunlu.' }, { status: 400 })

  if (adim === 'vazgec') {
    const ok = await maliEylemVazgec(sb, musavirId, oneriId)
    return ok ? NextResponse.json({ success: true }) : NextResponse.json({ error: 'Öneri bulunamadı veya zaten karara bağlanmış.' }, { status: 409 })
  }

  if (adim === 'geri_al') {
    const r = await maliEylemGeriAl(sb, musavirId, oneriId)
    return r.ok ? NextResponse.json({ success: true, kayitId: r.kayitId, etiket: r.etiket }) : NextResponse.json({ error: r.hata }, { status: r.durum })
  }

  if (adim === 'onayla') {
    const r = await maliEylemOnayla({ supabase: sb, musavirId, oneriId, duzeltmeler, mesajId: mesajId ?? null })
    return r.ok
      ? NextResponse.json({ success: true, kayitId: r.kayitId, etiket: r.etiket, sonuc: r.sonuc })
      : NextResponse.json({ error: r.hata }, { status: r.durum })
  }

  return NextResponse.json({ error: 'Geçersiz adım.' }, { status: 400 })
}
