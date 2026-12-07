/**
 * MALI-FISILTI-01 — GET /api/mali/fisilti (the one endpoint the mali whisper UI + Derya call) and
 * POST (hide / "7 gün sonra hatırlat" / restore). The mali analogue of /api/doktor/fisilti, scoped
 * by musavir_id. Reuses the doctor engine's fact-bound hash + window via lib/mali/fisilti/motor.ts.
 */
import { NextRequest, NextResponse } from 'next/server'
import { servisSupabase, maliMusavir } from '@/lib/mali/musteri-dosyasi/sunucu'
import { maliFisiltiOgeleri } from '@/lib/mali/fisilti/topla'
import { maliFisiltiAyir } from '@/lib/mali/fisilti/motor'
import { fisiltiOzeti } from '@/lib/mali/fisilti/ozet'
import { fisiltiIcerikOzeti, gizleUntil, type FisiltiGizlemeKaydi, type GizleSure } from '@/lib/doktor/fisiltiGizle'

export const dynamic = 'force-dynamic'

async function gizlemeler(sb: ReturnType<typeof servisSupabase>, musavirId: string): Promise<FisiltiGizlemeKaydi[]> {
  try {
    const { data } = await sb.from('mali_fisilti_gizlenen').select('id, patient_id, tur, icerik_ozeti, until, created_at').eq('musavir_id', musavirId)
    return (data || []) as FisiltiGizlemeKaydi[]
  } catch { return [] }
}

export async function GET(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı.' }, { status: 401 })

  const ogeler = await maliFisiltiOgeleri(sb, musavirId)
  const { gorunen, gizli } = maliFisiltiAyir(ogeler, await gizlemeler(sb, musavirId), new Date())
  if (!gorunen.length) return NextResponse.json({ item: null, toplam: 0, gizliSayisi: gizli.length, ozet: fisiltiOzeti([]) })

  const item = gorunen[0]
  item.toplamBekleyen = gorunen.length
  return NextResponse.json({ item, toplam: gorunen.length, gizliSayisi: gizli.length, ozet: fisiltiOzeti(gorunen) })
}

export async function POST(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı.' }, { status: 401 })
  const body = await req.json().catch(() => ({})) as { eylem?: string; id?: string; baslik?: string; detay?: string[]; musteriId?: string; sure?: GizleSure; gizleId?: string }

  if (body.eylem === 'geri' && body.gizleId) {
    await sb.from('mali_fisilti_gizlenen').delete().eq('musavir_id', musavirId).eq('id', body.gizleId)
    return NextResponse.json({ success: true })
  }

  if (body.eylem === 'gizle' && body.id) {
    const ozet = fisiltiIcerikOzeti({ id: body.id, baslik: body.baslik || '', detay: body.detay || [] })
    const { error } = await sb.from('mali_fisilti_gizlenen').insert({
      musavir_id: musavirId,
      patient_id: body.musteriId || '-',
      tur: body.id,
      icerik_ozeti: ozet,
      until: gizleUntil(body.sure === '7gun' ? '7gun' : 'kalici', new Date()),
    })
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ error: 'Geçersiz istek.' }, { status: 400 })
}
