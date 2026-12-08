/**
 * Veri Yönetimi — Bulk Export
 * GET ?tip=excel|json|zip
 */
import { NextRequest, NextResponse } from 'next/server'
import { elNotuIstegi } from '@/lib/elNotu/rota'

export async function GET(req: NextRequest) {
  const o = await elNotuIstegi(req, 'hazirla')
  if ('hata' in o) return o.hata

  const tip = req.nextUrl.searchParams.get('tip') || 'json'

  const { data: hastalar } = await o.supabase
    .from('patients')
    .select('id, full_name, tc_no, phone, created_at')
    .eq('doctor_id', o.doktorId)
    .limit(500)

  if (tip === 'excel' || tip === 'csv') {
    const rows = ['Ad Soyad,TC,Telefon,Oluşturulma']
    for (const h of hastalar || []) {
      rows.push(`"${h.full_name || ''}","${h.tc_no || ''}","${h.phone || ''}","${h.created_at || ''}"`)
    }
    const csv = rows.join('\n')
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="notya-hastalar.csv"',
      },
    })
  }

  return NextResponse.json({
    hastalar: hastalar || [],
    toplam: (hastalar || []).length,
    tip,
  })
}
