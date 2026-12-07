/**
 * MALI-MUSTERI-DOSYASI-01 — credential vault API (Bağlantı tab).
 * Stores CIPHERTEXT ONLY; the plaintext credential is never returned and never logged. GET returns
 * the display mask; POST encrypts + saves; DELETE "bağlantıyı kes" (soft) + removes the ciphertext.
 * Every read/write is scoped by musavir_id and proven to own the mükellef.
 */
import { NextRequest, NextResponse } from 'next/server'
import { servisSupabase, maliMusavir, musteriSahibiMi } from '@/lib/mali/musteri-dosyasi/sunucu'
import { kimlikSakla } from '@/lib/mali/musteri-dosyasi/kimlikKasa'
import { denetimKaydiOlustur } from '@/lib/mali/musteri-dosyasi/denetimKaydi'
import { sistemGecerliMi } from '@/lib/mali/musteri-dosyasi/muhasebeSistemleri'
import type { BaglantiTipi } from '@/lib/mali/musteri-dosyasi/tipler'

const BAGLANTI_TIPLERI: BaglantiTipi[] = ['api', 'web', 'rdp']

export async function GET(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı.' }, { status: 401 })
  const musteriId = req.nextUrl.searchParams.get('musteri_id') || ''
  if (!(await musteriSahibiMi(sb, musavirId, musteriId))) return NextResponse.json({ error: 'Müşteri bulunamadı.' }, { status: 404 })
  const { data, error } = await sb.from('mali_musteri_kimlik')
    .select('id, muhasebe_sistemi, baglanti_tipi, maske, aktif, updated_at')
    .eq('musavir_id', musavirId).eq('musteri_id', musteriId).eq('aktif', true)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, data }) // never includes kimlik_enc
}

export async function POST(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı.' }, { status: 401 })
  const body = await req.json()
  const { musteri_id, muhasebe_sistemi, baglanti_tipi, kimlik } = body || {}
  if (!(await musteriSahibiMi(sb, musavirId, musteri_id))) return NextResponse.json({ error: 'Müşteri bulunamadı.' }, { status: 404 })
  if (!sistemGecerliMi(muhasebe_sistemi)) return NextResponse.json({ error: 'Geçersiz muhasebe sistemi.' }, { status: 400 })
  if (!BAGLANTI_TIPLERI.includes(baglanti_tipi)) return NextResponse.json({ error: 'Geçersiz bağlantı tipi.' }, { status: 400 })
  if (!kimlik || typeof kimlik !== 'object') return NextResponse.json({ error: 'Kimlik bilgisi gerekli.' }, { status: 400 })

  const { enc, maske } = kimlikSakla(kimlik as Record<string, unknown>)
  // One active credential per (müşteri, sistem): deactivate any prior, then insert.
  await sb.from('mali_musteri_kimlik').update({ aktif: false }).eq('musavir_id', musavirId).eq('musteri_id', musteri_id).eq('aktif', true)
  const { data, error } = await sb.from('mali_musteri_kimlik').insert({
    musavir_id: musavirId, musteri_id, muhasebe_sistemi, baglanti_tipi, kimlik_enc: enc, maske, aktif: true,
  }).select('id, muhasebe_sistemi, baglanti_tipi, maske, aktif').single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await sb.from('mali_musteriler').update({ muhasebe_sistemi, baglanti_tipi, son_baglanti_durumu: 'baglanti_bekliyor' }).eq('id', musteri_id).eq('musavir_id', musavirId)
  await sb.from('mali_islem_log').insert(denetimKaydiOlustur({ musavir_id: musavirId, musteri_id, eylem: 'kimlik_sakla', detay: { muhasebe_sistemi, baglanti_tipi, maske } }))
  return NextResponse.json({ success: true, data })
}

export async function DELETE(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı.' }, { status: 401 })
  const musteriId = req.nextUrl.searchParams.get('musteri_id') || ''
  if (!(await musteriSahibiMi(sb, musavirId, musteriId))) return NextResponse.json({ error: 'Müşteri bulunamadı.' }, { status: 404 })
  // "Bağlantıyı kes": deactivate + wipe the ciphertext so nothing decryptable remains.
  const { error } = await sb.from('mali_musteri_kimlik')
    .update({ aktif: false, kimlik_enc: '' })
    .eq('musavir_id', musavirId).eq('musteri_id', musteriId)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  await sb.from('mali_musteriler').update({ son_baglanti_durumu: 'hic' }).eq('id', musteriId).eq('musavir_id', musavirId)
  await sb.from('mali_islem_log').insert(denetimKaydiOlustur({ musavir_id: musavirId, musteri_id: musteriId, eylem: 'baglanti_kes', detay: {} }))
  return NextResponse.json({ success: true })
}
