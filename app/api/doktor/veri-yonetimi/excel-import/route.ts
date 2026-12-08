/**
 * Excel import onayı — mapping uygulayıp hastaKaydiOlustur ile kayıt oluşturur
 * POST { rows: Record<string, string>[], mapping: Record<string, {alan: string}> }
 */
import { NextRequest, NextResponse } from 'next/server'
import { elNotuIstegi } from '@/lib/elNotu/rota'
import { hastaKaydiOlustur } from '@/lib/doktor/hastaOlustur'

export async function POST(req: NextRequest) {
  const o = await elNotuIstegi(req, 'hazirla')
  if ('hata' in o) return o.hata

  const body = await req.json().catch(() => null)
  const rows = body?.rows as Record<string, string>[] | undefined
  const mapping = body?.mapping as Record<string, { alan: string }> | undefined
  if (!rows?.length || !mapping) return NextResponse.json({ error: 'rows ve mapping gerekli' }, { status: 400 })

  let olusturulan = 0
  let atlanan = 0
  const hatalar: string[] = []

  for (const row of rows.slice(0, 500)) {
    const alanlar: Record<string, string> = {}
    for (const [sutun, hedef] of Object.entries(mapping)) {
      if (hedef?.alan && hedef.alan !== 'bilinmiyor' && row[sutun] != null) {
        alanlar[hedef.alan] = String(row[sutun]).trim()
      }
    }
    const adSoyad = alanlar.ad_soyad || alanlar.ad || ''
    if (!adSoyad) { atlanan++; continue }

    const s = await hastaKaydiOlustur(o.supabase, o.doktorId, {
      adSoyad,
      tcKimlikNo: alanlar.tc_kimlik || null,
      telefon: alanlar.telefon || null,
      eposta: alanlar.eposta || null,
      dogumTarihi: alanlar.dogum_tarihi || null,
      cinsiyet: alanlar.cinsiyet || null,
      notlar: { kaynak: 'veri-yonetimi-excel', tani: alanlar.tani, not: alanlar.not },
    })
    if (s.ok) olusturulan++
    else hatalar.push(s.hata)
  }

  // Learning kaydet
  try {
    await o.supabase.from('veri_ogrenme_profili').upsert({
      doctor_id: o.doktorId,
      excel_mapping: mapping,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'doctor_id' })
  } catch { /* tablo yoksa sessiz geç */ }

  return NextResponse.json({ olusturulan, atlanan, hatalar: hatalar.slice(0, 5) })
}
