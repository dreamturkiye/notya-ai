/**
 * MALI-MUSTERI-DOSYASI-01 — approval queue API (Onay Bekleyenler tab).
 * Lists pending agent drafts; lets the müşavir onayla / düzelt / reddet. An approved/edited draft
 * voucher/document finalizes its linked result (write-back eligible). Scoped by musavir_id + ownership.
 */
import { NextRequest, NextResponse } from 'next/server'
import { servisSupabase, maliMusavir, musteriSahibiMi } from '@/lib/mali/musteri-dosyasi/sunucu'
import { onayGecisi, sonucDurumuTuret, writeBackGerekir } from '@/lib/mali/musteri-dosyasi/onayKuyrugu'
import { denetimKaydiOlustur } from '@/lib/mali/musteri-dosyasi/denetimKaydi'
import type { OnayDurumu, OnayTuru } from '@/lib/mali/musteri-dosyasi/tipler'

export async function GET(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı.' }, { status: 401 })
  const musteriId = req.nextUrl.searchParams.get('musteri_id')
  let q = sb.from('mali_onay_kuyrugu').select('*').eq('musavir_id', musavirId).eq('durum', 'bekliyor').order('created_at', { ascending: false }).limit(100)
  if (musteriId) {
    if (!(await musteriSahibiMi(sb, musavirId, musteriId))) return NextResponse.json({ error: 'Müşteri bulunamadı.' }, { status: 404 })
    q = q.eq('musteri_id', musteriId)
  }
  const { data, error } = await q
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, data })
}

export async function POST(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı.' }, { status: 401 })
  const body = await req.json()
  const { id, eylem, taslak } = body || {} as { id: string; eylem: 'onayla' | 'duzelt' | 'reddet'; taslak?: Record<string, unknown> }
  if (!id || !['onayla', 'duzelt', 'reddet'].includes(eylem)) return NextResponse.json({ error: 'Geçersiz istek.' }, { status: 400 })

  // Load the queue item scoped to this müşavir; a foreign id = not found.
  const { data: kalem, error: le } = await sb.from('mali_onay_kuyrugu').select('*').eq('id', id).eq('musavir_id', musavirId).maybeSingle()
  if (le) return NextResponse.json({ error: le.message }, { status: 500 })
  if (!kalem) return NextResponse.json({ error: 'Kalem bulunamadı.' }, { status: 404 })

  const gecis = onayGecisi(kalem.durum as OnayDurumu, eylem)
  if (!gecis.izin || !gecis.yeniDurum) return NextResponse.json({ error: gecis.mesaj }, { status: 409 })

  const guncel: Record<string, unknown> = { durum: gecis.yeniDurum, onaylayan: musavirId, onay_at: new Date().toISOString() }
  if (eylem === 'duzelt' && taslak && typeof taslak === 'object') guncel.taslak = taslak
  const { error: ue } = await sb.from('mali_onay_kuyrugu').update(guncel).eq('id', id).eq('musavir_id', musavirId)
  if (ue) return NextResponse.json({ error: ue.message }, { status: 500 })

  // Finalize the linked result row's status.
  if (kalem.is_id) {
    const sonucDurum = sonucDurumuTuret(gecis.yeniDurum)
    await sb.from('mali_is_sonuclari').update({ durum: sonucDurum })
      .eq('musavir_id', musavirId).eq('musteri_id', kalem.musteri_id).eq('is_id', kalem.is_id)
  }

  const eylemKod = eylem === 'onayla' ? 'onay' : eylem === 'reddet' ? 'red' : 'duzelt'
  await sb.from('mali_islem_log').insert(denetimKaydiOlustur({
    musavir_id: musavirId, musteri_id: kalem.musteri_id, is_id: kalem.is_id, eylem: eylemKod as 'onay' | 'red' | 'duzelt',
    detay: { tur: kalem.tur, write_back: writeBackGerekir(kalem.tur as OnayTuru, gecis.yeniDurum) },
  }))
  return NextResponse.json({ success: true, durum: gecis.yeniDurum, writeBack: writeBackGerekir(kalem.tur as OnayTuru, gecis.yeniDurum) })
}
