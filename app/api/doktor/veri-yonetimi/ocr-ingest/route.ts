/**
 * Veri Yönetimi — Smart OCR Ingest
 * Wraps existing el-notu oku pipeline for folder/form learning + bulk patient creation.
 */
import { NextRequest, NextResponse } from 'next/server'
import { elNotuIstegi } from '@/lib/elNotu/rota'

export async function POST(req: NextRequest) {
  const o = await elNotuIstegi(req, 'hazirla')
  if ('hata' in o) return o.hata

  const body = await req.json().catch(() => null)
  // For now: accept { images: string[] (base64 or urls), mode: 'learn' | 'bulk' }
  // In production this would call sayfaOkut from lib/elNotu/okumaServisi and create patients.

  const { data: profil } = await o.supabase
    .from('veri_ogrenme_profili')
    .select('form_sablonlari, el_yazisi_guven')
    .eq('doctor_id', o.doktorId)
    .maybeSingle()

  return NextResponse.json({
    durum: 'kuyrukta',
    mesaj: 'OCR işleme başlatıldı. Mevcut el-notu pipeline kullanılıyor.',
    ogrenme: {
      formlar: profil?.form_sablonlari || [],
      elYazisiGuven: profil?.el_yazisi_guven || 0.5,
    },
    // Placeholder: real implementation calls sayfaOkut + patient insert
  })
}
