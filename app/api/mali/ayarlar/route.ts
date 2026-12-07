/**
 * MALI-AYARLAR-01 — müşavir ayarları API'si (profil, Derya/asistan, bildirim, KVKK).
 * GET → ayarları getir (yoksa boş bölümler). PUT { bolum, deger } → o bölümü birleştirerek kaydet.
 * musavir_id ile kapsanır (mali RLS: service-role + uygulama kodu izolasyonu).
 */
import { NextRequest, NextResponse } from 'next/server'
import { servisSupabase, maliMusavir } from '@/lib/mali/musteri-dosyasi/sunucu'

export const dynamic = 'force-dynamic'

const BOLUMLER = ['profil', 'asistan', 'bildirim', 'kvkk'] as const
type Bolum = (typeof BOLUMLER)[number]

export async function GET(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
  const { data } = await sb.from('mali_musavir_ayarlari').select('*').eq('musavir_id', musavirId).maybeSingle()
  // Profil fotoğrafı aynı jsonb'de şifreli durur ama Ayarlar formuna taşınmaz (büyük blob + ayrı uç
  // yönetir): yalnız `/api/mali/profil/avatar` okur/yazar. Kaydetme sırasında PUT merge'i korur.
  const { avatar_mime: _m, avatar_sifreli: _s, ...profil } = (data?.profil as Record<string, unknown>) ?? {}
  void _m; void _s
  return NextResponse.json({
    success: true,
    data: {
      profil,
      asistan: data?.asistan ?? {},
      bildirim: data?.bildirim ?? {},
      kvkk: data?.kvkk ?? {},
    },
  })
}

export async function PUT(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
  const body = await req.json().catch(() => ({}))
  const bolum = String(body?.bolum || '') as Bolum
  if (!BOLUMLER.includes(bolum)) return NextResponse.json({ error: 'Geçersiz bölüm.' }, { status: 400 })
  const deger = body?.deger && typeof body.deger === 'object' ? body.deger : {}

  const { data: mevcut } = await sb.from('mali_musavir_ayarlari').select('*').eq('musavir_id', musavirId).maybeSingle()
  const birlesik = { ...((mevcut?.[bolum] as Record<string, unknown>) ?? {}), ...deger }
  const satir = {
    musavir_id: musavirId,
    profil: mevcut?.profil ?? {},
    asistan: mevcut?.asistan ?? {},
    bildirim: mevcut?.bildirim ?? {},
    kvkk: mevcut?.kvkk ?? {},
    [bolum]: birlesik,
    updated_at: new Date().toISOString(),
  }
  const { error } = await sb.from('mali_musavir_ayarlari').upsert(satir, { onConflict: 'musavir_id' })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, data: { [bolum]: birlesik } })
}
