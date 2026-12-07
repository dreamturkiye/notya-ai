/**
 * MALI-EKIP-01 — davet doğrulama (public, no auth): the accept page shows "<Müşavir> sizi ... davet etti"
 * before the invitee has any account. The token itself is the credential.
 */
import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'crypto'
import { servisSupabase } from '@/lib/mali/musteri-dosyasi/sunucu'

export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, { params }: { params: { token: string } }) {
  const tokenHash = createHash('sha256').update(params.token).digest('hex')
  const sb = servisSupabase()

  const { data: davet } = await sb
    .from('mali_personel')
    .select('id, ad_soyad, email, rol, davet_expires_at, davet_kabul_edildi_at, musavir_id')
    .eq('davet_token_hash', tokenHash)
    .maybeSingle()

  if (!davet) return NextResponse.json({ error: 'Davet bulunamadı.' }, { status: 404 })
  if (davet.davet_kabul_edildi_at) return NextResponse.json({ error: 'Bu davet zaten kullanılmış.' }, { status: 400 })
  if (davet.davet_expires_at && new Date(davet.davet_expires_at) < new Date()) {
    return NextResponse.json({ error: 'Davetin süresi dolmuş. Müşavirinizden yeni bir davet isteyin.' }, { status: 400 })
  }

  const { data: musavir } = await sb
    .from('users')
    .select('full_name, first_name, last_name, title')
    .eq('id', davet.musavir_id)
    .maybeSingle()

  const musavirAdi = musavir
    ? String(musavir.full_name || [musavir.title, musavir.first_name, musavir.last_name].filter(Boolean).join(' ')).trim()
    : ''

  return NextResponse.json({
    adSoyad: davet.ad_soyad,
    email: davet.email,
    musavirAdi: musavirAdi || 'Müşaviriniz',
    rol: davet.rol ?? 'sekreter',
  })
}
