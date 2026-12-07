/**
 * MALI-MUSTERI-DOSYASI-01 — history + results API (Geçmiş tab).
 * Returns the sanitized audit log (id/count/hash only), the worker job history, and the agent
 * results surfaced for this client. Read-only. Scoped by musavir_id + ownership.
 */
import { NextRequest, NextResponse } from 'next/server'
import { servisSupabase, maliMusavir, musteriSahibiMi } from '@/lib/mali/musteri-dosyasi/sunucu'

export async function GET(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı.' }, { status: 401 })
  const musteriId = req.nextUrl.searchParams.get('musteri_id') || ''
  if (!(await musteriSahibiMi(sb, musavirId, musteriId))) return NextResponse.json({ error: 'Müşteri bulunamadı.' }, { status: 404 })

  const [log, isler, sonuclar] = await Promise.all([
    sb.from('mali_islem_log').select('id, eylem, detay, is_id, created_at').eq('musavir_id', musavirId).eq('musteri_id', musteriId).order('created_at', { ascending: false }).limit(100),
    sb.from('mali_worker_isleri').select('id, tur, durum, tetik, hata, deneme, created_at, updated_at').eq('musavir_id', musavirId).eq('musteri_id', musteriId).order('created_at', { ascending: false }).limit(50),
    sb.from('mali_is_sonuclari').select('id, tur, baslik, durum, created_at').eq('musavir_id', musavirId).eq('musteri_id', musteriId).order('created_at', { ascending: false }).limit(100),
  ])
  if (log.error) return NextResponse.json({ error: log.error.message }, { status: 500 })
  return NextResponse.json({ success: true, data: { log: log.data || [], isler: isler.data || [], sonuclar: sonuclar.data || [] } })
}
