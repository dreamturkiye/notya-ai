/**
 * NOTYA-RANDEVU-V2 PR2 — a Notya appointment moved or deleted in Google Takvim is shown as a proposal.
 * GET  → { oneriler }                       (empty when Google is dormant or not connected)
 * POST { id, islem: 'uygula' | 'yoksay' }   uygula = take Google's change; yoksay = Notya wins, event pushed back
 *
 * SEKRETER-DENETIM-2026-11: the calendar is shared, so the secretary sees and answers these proposals too
 * (pratikOturum → the PRACTICE's doktorId; 'randevu.gor' to read, 'randevu.yonet' to answer — lib/doktor/personelYetki.ts).
 * Applying a proposal is the same act as moving / cancelling the appointment, which she already does in the calendar.
 * Connecting or disconnecting the doctor's Google account stays doctor-only (../route.ts, ../baslat).
 * Proposal and appointment are each resolved with id AND doktor_id = the practice's doctor.
 */
import { NextRequest, NextResponse } from 'next/server'
import { pratikOturum } from '@/lib/doktor/pratikOturum'
import { googleTakvimHazirMi } from '@/lib/randevu/v2/google/istemci'
import { bekleyenOneriler, oneriYanitla } from '@/lib/randevu/v2/google/senk'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  if (!googleTakvimHazirMi()) return NextResponse.json({ oneriler: [] })
  const oturum = await pratikOturum(req)
  if ('hata' in oturum) return oturum.hata
  return NextResponse.json({ oneriler: await bekleyenOneriler(oturum.supabase, oturum.doktorId) })
}

export async function POST(req: NextRequest) {
  const oturum = await pratikOturum(req)
  if ('hata' in oturum) return oturum.hata
  const { supabase, user, doktorId, rol } = oturum
  const b = (await req.json().catch(() => ({}))) as { id?: string; islem?: string }
  if (!b.id || (b.islem !== 'uygula' && b.islem !== 'yoksay')) return NextResponse.json({ error: 'Geçersiz istek.' }, { status: 400 })
  const s = await oneriYanitla(supabase, doktorId, String(b.id), b.islem, user.id, rol)
  if (!s.ok) return NextResponse.json({ error: s.hata }, { status: s.durum })
  return NextResponse.json({ ok: true })
}
