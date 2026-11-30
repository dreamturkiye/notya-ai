import { NextRequest, NextResponse } from 'next/server'
import { pratikOturum } from '@/lib/doktor/pratikOturum'
import {
  loadIntegrationSecrets,
  type NviSecrets,
} from '@/lib/doktor/integrations'
import { lookupKimlikWithDoctorCreds } from '@/lib/nvi/kps'

export const dynamic = 'force-dynamic'

function validateTC(tc: string): boolean {
  if (!/^[1-9][0-9]{10}$/.test(tc)) return false
  const d = tc.split('').map(Number)
  const odd = d[0] + d[2] + d[4] + d[6] + d[8]
  const even = d[1] + d[3] + d[5] + d[7]
  if ((odd * 7 - even) % 10 !== d[9]) return false
  if ((d.slice(0, 10).reduce((a, b) => a + b, 0)) % 10 !== d[10]) return false
  return true
}

/**
 * SEKRETER-DENETIM-2026-11: patient registration is front-desk work. pratikOturum resolves the PRACTICE, so a secretary
 * (or a patient liaison — 'hasta.kayit' in lib/doktor/personelYetki.ts) uses her doctor's own NVI/KPS connection; before,
 * the lookup used her own empty user id and never reached NVI. The credentials never leave the server; nothing is stored.
 */
export async function POST(req: NextRequest) {
  const oturum = await pratikOturum(req)
  if ('hata' in oturum) return oturum.hata
  const doctor = { userId: oturum.doktorId }

  const body = await req.json().catch(() => ({}))
  const tc = String((body as { tc?: string }).tc || '').replace(/\D/g, '')
  if (!tc || !validateTC(tc)) {
    return NextResponse.json({ error: 'Geçersiz TC Kimlik' }, { status: 400 })
  }

  const vault = await loadIntegrationSecrets<NviSecrets>(doctor.userId, 'nvi_kps')

  if (vault) {
    const result = await lookupKimlikWithDoctorCreds(tc, vault.secrets)
    if (result.ok) {
      return NextResponse.json({
        success: true,
        source: 'nvi_kps',
        populated: true,
        adSoyad: result.adSoyad,
        dogumTarihi: result.dogumTarihi || undefined,
        cinsiyet: result.cinsiyet || undefined,
        message: "NVI'dan bilgiler getirildi",
        nviConnected: true,
      })
    }
    return NextResponse.json({
      success: true,
      source: 'checksum',
      populated: false,
      verified: true,
      tc,
      nviConnected: true,
      reason: result.reason,
      message: result.message,
    })
  }

  // No doctor NVI credentials — checksum only.
  return NextResponse.json({
    success: true,
    source: 'checksum',
    populated: false,
    verified: true,
    tc,
    nviConnected: false,
    message: oturum.rol === 'doktor'
      ? 'TC Kimlik No doğrulandı. Ad Soyad için NVI hesabınızı Entegrasyonlar’dan bağlayın, kimlik kartı fotoğrafı çekin veya manuel girin.'
      : 'TC Kimlik No doğrulandı. Ad Soyad için kimlik kartı fotoğrafı çekin veya elle girin (hekiminiz NVI hesabını Ayarlar › Entegrasyonlar’dan bağlayabilir).',
  })
}
