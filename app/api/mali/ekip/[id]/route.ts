/**
 * MALI-EKIP-01 — a single office staff member: activate/deactivate, change role, change mükellef scope,
 * renew an unaccepted invite, or remove. OWNER (müşavir) only and ONLY their own staff (id AND musavir_id
 * in the same query — the mali isolation pattern). Every change is written to mali_islem_log.
 */
import { NextRequest, NextResponse } from 'next/server'
import { randomBytes, createHash } from 'crypto'
import { servisSupabase, maliEkipKullanici, musteriSahibiMi } from '@/lib/mali/musteri-dosyasi/sunucu'
import { maliPersonelRoluMu } from '@/lib/mali/personel/yetki'
import { maliPersonelGunlugeYaz } from '@/lib/mali/personel/gunluk'

export const dynamic = 'force-dynamic'

async function sadeceMusavir(req: NextRequest, sb: ReturnType<typeof servisSupabase>) {
  const ekip = await maliEkipKullanici(req, sb)
  if (!ekip) return { hata: NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 }) }
  if (ekip.rol !== 'musavir') return { hata: NextResponse.json({ error: 'Bu işlem yalnızca müşavir hesabı içindir.' }, { status: 403 }) }
  return { musavirId: ekip.musavirId }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const sb = servisSupabase()
  const o = await sadeceMusavir(req, sb)
  if ('hata' in o) return o.hata
  const { musavirId } = o

  const body = (await req.json().catch(() => ({}))) as {
    aktif?: unknown; rol?: unknown; yeniDavet?: unknown
    tumMusteriler?: unknown; musteriIds?: unknown
  }

  const { data: mevcut } = await sb
    .from('mali_personel')
    .select('id, email, rol, aktif, tum_musteriler, davet_kabul_edildi_at')
    .eq('id', params.id)
    .eq('musavir_id', musavirId)
    .maybeSingle()
  if (!mevcut) return NextResponse.json({ error: 'Personel bulunamadı.' }, { status: 404 })

  // Renew an invite that was never accepted (the link is shown once, lives 7 days).
  if (body.yeniDavet === true) {
    if (mevcut.davet_kabul_edildi_at) return NextResponse.json({ error: 'Bu davet zaten kabul edildi.' }, { status: 409 })
    const token = randomBytes(24).toString('hex')
    const { error } = await sb
      .from('mali_personel')
      .update({ davet_token_hash: createHash('sha256').update(token).digest('hex'), davet_expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() })
      .eq('id', params.id).eq('musavir_id', musavirId)
    if (error) return NextResponse.json({ error: 'Davet yenilenemedi.' }, { status: 500 })
    await maliPersonelGunlugeYaz(sb, { musavirId, personelId: params.id, olay: 'personel_davet', detay: { yenileme: true } })
    const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.notya.io'
    return NextResponse.json({ davetLinki: `${site}/davet/mali/${token}` })
  }

  // Mükellef scope change.
  if (body.tumMusteriler !== undefined || body.musteriIds !== undefined) {
    const tumMusteriler = body.tumMusteriler !== false
    await sb.from('mali_personel_musteri').delete().eq('personel_id', params.id).eq('musavir_id', musavirId)
    let kapsamIds: string[] = []
    if (!tumMusteriler) {
      const istenen = Array.isArray(body.musteriIds) ? (body.musteriIds as unknown[]).map((x) => String(x)) : []
      for (const mid of istenen) if (await musteriSahibiMi(sb, musavirId, mid)) kapsamIds.push(mid)
      kapsamIds = Array.from(new Set(kapsamIds))
      if (kapsamIds.length) {
        await sb.from('mali_personel_musteri').insert(kapsamIds.map((mid) => ({ musavir_id: musavirId, personel_id: params.id, musteri_id: mid })))
      }
    }
    const { error } = await sb.from('mali_personel').update({ tum_musteriler: tumMusteriler }).eq('id', params.id).eq('musavir_id', musavirId)
    if (error) return NextResponse.json({ error: 'Erişim kapsamı kaydedilemedi.' }, { status: 500 })
    await maliPersonelGunlugeYaz(sb, { musavirId, personelId: params.id, olay: 'personel_kapsam', detay: { tum_musteriler: tumMusteriler, kapsam_sayi: kapsamIds.length } })
    return NextResponse.json({ ok: true, tumMusteriler, musteriIds: kapsamIds })
  }

  const guncelleme: { aktif?: boolean; rol?: string } = {}
  if (body.aktif !== undefined) {
    if (typeof body.aktif !== 'boolean') return NextResponse.json({ error: 'aktif alanı geçersiz.' }, { status: 400 })
    guncelleme.aktif = body.aktif
  }
  if (body.rol !== undefined) {
    if (!maliPersonelRoluMu(body.rol)) return NextResponse.json({ error: 'Geçersiz personel rolü.' }, { status: 400 })
    guncelleme.rol = body.rol
  }
  if (guncelleme.aktif === undefined && guncelleme.rol === undefined) {
    return NextResponse.json({ error: 'aktif veya rol alanı zorunludur.' }, { status: 400 })
  }

  const { data, error } = await sb
    .from('mali_personel')
    .update(guncelleme)
    .eq('id', params.id).eq('musavir_id', musavirId)
    .select()
    .single()
  if (error || !data) {
    const rolHatasi = /mali_personel_rol_check|check constraint/i.test(String(error?.message || ''))
    return NextResponse.json(
      { error: rolHatasi ? 'Bu rol için veritabanı güncellemesi henüz uygulanmadı. Notya ekibine bildirin.' : 'Personel güncellenemedi.' },
      { status: rolHatasi ? 400 : 500 },
    )
  }

  const eskiRol = String(mevcut.rol ?? 'sekreter')
  if (guncelleme.rol !== undefined && guncelleme.rol !== eskiRol) {
    await maliPersonelGunlugeYaz(sb, { musavirId, personelId: params.id, olay: 'personel_rol', detay: { eski_rol: eskiRol, yeni_rol: guncelleme.rol } })
  }
  if (guncelleme.aktif !== undefined && guncelleme.aktif !== Boolean(mevcut.aktif)) {
    await maliPersonelGunlugeYaz(sb, { musavirId, personelId: params.id, olay: 'personel_aktif', detay: { yeni_aktif: guncelleme.aktif } })
  }
  return NextResponse.json({ personel: data })
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const sb = servisSupabase()
  const o = await sadeceMusavir(req, sb)
  if ('hata' in o) return o.hata
  const { musavirId } = o

  const { data: mevcut } = await sb
    .from('mali_personel')
    .select('id, rol')
    .eq('id', params.id).eq('musavir_id', musavirId)
    .maybeSingle()
  if (!mevcut) return NextResponse.json({ error: 'Personel bulunamadı.' }, { status: 404 })

  const { error } = await sb.from('mali_personel').delete().eq('id', params.id).eq('musavir_id', musavirId)
  if (error) return NextResponse.json({ error: 'Personel silinemedi.' }, { status: 500 })
  await maliPersonelGunlugeYaz(sb, { musavirId, personelId: params.id, olay: 'personel_kaldir', detay: { eski_rol: String(mevcut.rol ?? 'sekreter') } })
  return NextResponse.json({ silindi: true })
}
