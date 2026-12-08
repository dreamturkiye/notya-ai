/**
 * Learning profile read/write
 */
import { NextRequest, NextResponse } from 'next/server'
import { elNotuIstegi } from '@/lib/elNotu/rota'

export async function GET(req: NextRequest) {
  const o = await elNotuIstegi(req, 'hazirla')
  if ('hata' in o) return o.hata

  const { data } = await o.supabase
    .from('veri_ogrenme_profili')
    .select('*')
    .eq('doctor_id', o.doktorId)
    .maybeSingle()

  return NextResponse.json(data || { excel_mapping: null, form_sablonlari: [], el_yazisi_guven: 0 })
}

export async function POST(req: NextRequest) {
  const o = await elNotuIstegi(req, 'hazirla')
  if ('hata' in o) return o.hata

  const body = await req.json().catch(() => ({}))

  const { data, error } = await o.supabase
    .from('veri_ogrenme_profili')
    .upsert({
      doctor_id: o.doktorId,
      excel_mapping: body.excel_mapping ?? null,
      form_sablonlari: body.form_sablonlari ?? [],
      el_yazisi_guven: body.el_yazisi_guven ?? 0.5,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'doctor_id' })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
