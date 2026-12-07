/**
 * MALI-MUSTERI-DOSYASI-01 — authorization / KVKK consent API (Bağlantı tab).
 * The explicit record that the client authorized the müşavir to use their credentials this way.
 * Automation runs are gated on an active, in-window, in-scope row (yetkiKapisi). Scoped by musavir_id.
 */
import { NextRequest, NextResponse } from 'next/server'
import { servisSupabase, maliMusavir, musteriSahibiMi } from '@/lib/mali/musteri-dosyasi/sunucu'
import { denetimKaydiOlustur } from '@/lib/mali/musteri-dosyasi/denetimKaydi'
import { KAPSAMLAR } from '@/lib/mali/musteri-dosyasi/tipler'

export async function GET(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı.' }, { status: 401 })
  const musteriId = req.nextUrl.searchParams.get('musteri_id') || ''
  if (!(await musteriSahibiMi(sb, musavirId, musteriId))) return NextResponse.json({ error: 'Müşteri bulunamadı.' }, { status: 404 })
  const { data, error } = await sb.from('mali_musteri_yetki')
    .select('*').eq('musavir_id', musavirId).eq('musteri_id', musteriId).order('created_at', { ascending: false })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, data })
}

export async function POST(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı.' }, { status: 401 })
  const body = await req.json()
  const { musteri_id, onam_metni, onam_surumu, yetki_veren, kapsam, gecerli_bitis } = body || {}
  if (!(await musteriSahibiMi(sb, musavirId, musteri_id))) return NextResponse.json({ error: 'Müşteri bulunamadı.' }, { status: 404 })
  if (!onam_metni?.trim()) return NextResponse.json({ error: 'Onam metni gerekli.' }, { status: 400 })
  const kapsamlar: string[] = Array.isArray(kapsam) ? kapsam.filter((k: string) => (KAPSAMLAR as readonly string[]).includes(k)) : []
  if (kapsamlar.length === 0) return NextResponse.json({ error: 'En az bir kapsam seçilmeli.' }, { status: 400 })

  // Supersede any prior active consent for this client (one active record at a time).
  await sb.from('mali_musteri_yetki').update({ aktif: false }).eq('musavir_id', musavirId).eq('musteri_id', musteri_id).eq('aktif', true)
  const { data, error } = await sb.from('mali_musteri_yetki').insert({
    musavir_id: musavirId, musteri_id, onam_metni: onam_metni.trim(), onam_surumu: onam_surumu?.trim() || 'v1',
    yetki_veren: yetki_veren?.trim() || null, kapsam: kapsamlar, gecerli_bitis: gecerli_bitis || null, aktif: true,
  }).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  await sb.from('mali_islem_log').insert(denetimKaydiOlustur({ musavir_id: musavirId, musteri_id, eylem: 'yetki_dogrula', detay: { kapsam: kapsamlar, onam_surumu: data.onam_surumu, kapsam_sayi: kapsamlar.length } }))
  return NextResponse.json({ success: true, data })
}

export async function DELETE(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı.' }, { status: 401 })
  const musteriId = req.nextUrl.searchParams.get('musteri_id') || ''
  const yetkiId = req.nextUrl.searchParams.get('id') || ''
  if (!(await musteriSahibiMi(sb, musavirId, musteriId))) return NextResponse.json({ error: 'Müşteri bulunamadı.' }, { status: 404 })
  const { error } = await sb.from('mali_musteri_yetki')
    .update({ aktif: false, iptal_at: new Date().toISOString() })
    .eq('musavir_id', musavirId).eq('musteri_id', musteriId).eq('id', yetkiId)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
