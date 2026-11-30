/**
 * NOTYA-RANDEVU-01 / MOBIL-PERSONEL-01 — tekil personel: aktif/pasif yap, rolünü değiştir, kaldır, kabul edilmemiş daveti yenile.
 * Yalnız doktor hesabı (sadeceDoktor) ve yalnız KENDİ personeli (id VE doktor_id aynı sorguda — hasta-izolasyon deseni).
 * SEKRETER-01: `mbysBildirim` — "MBYS bildirimini benim adıma yapabilir" (yalnız sekreter rolü; varsayılan kapalı; günlüğe yazılır).
 * Rol değişikliği anında etkilidir: pratikOturum her istekte personel satırını okur. Her değişiklik
 * personel_rol_gecmisi'ne (append-only) yazılır.
 */
import { NextRequest, NextResponse } from 'next/server'
import { randomBytes, createHash } from 'crypto'
import { pratikOturum, sadeceDoktor } from '@/lib/doktor/pratikOturum'
import { personelRoluMu } from '@/lib/doktor/personelYetki'
import { personelGunlugeYaz } from '@/lib/doktor/personelGunluk'

export const dynamic = 'force-dynamic'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const oturum = await pratikOturum(req)
  if ('hata' in oturum) return oturum.hata
  const engel = sadeceDoktor(oturum)
  if (engel) return engel
  const { supabase, doktorId, user } = oturum

  const body = (await req.json().catch(() => ({}))) as { aktif?: unknown; rol?: unknown; yeniDavet?: unknown; mbysBildirim?: unknown }

  // SEKRETER-01 (Kaan, 2026-11-30): per-secretary switch. Only for a secretary of THIS doctor; every change is logged.
  if (body.mbysBildirim !== undefined) {
    if (typeof body.mbysBildirim !== 'boolean') return NextResponse.json({ error: 'mbysBildirim alanı geçersiz.' }, { status: 400 })
    const { data: p } = await supabase
      .from('personel')
      .select('id, email, rol, mbys_bildirim')
      .eq('id', params.id)
      .eq('doktor_id', doktorId)
      .maybeSingle()
    if (!p) return NextResponse.json({ error: 'Personel bulunamadı.' }, { status: 404 })
    const rolu = String(p.rol ?? 'sekreter')
    if (body.mbysBildirim && rolu !== 'sekreter') {
      return NextResponse.json({ error: 'MBYS bildirimi yalnız sekreter rolündeki personele açılabilir.' }, { status: 409 })
    }
    const eski = p.mbys_bildirim === true
    const { error } = await supabase.from('personel').update({ mbys_bildirim: body.mbysBildirim }).eq('id', params.id).eq('doktor_id', doktorId)
    if (error) return NextResponse.json({ error: 'Ayar kaydedilemedi.' }, { status: 500 })
    if (eski !== body.mbysBildirim) {
      await personelGunlugeYaz(supabase, { doktorId, personelId: params.id, email: String(p.email ?? ''), olay: 'mbys_yetkisi_degisti', eskiMbys: eski, yeniMbys: body.mbysBildirim, yapanId: user.id })
    }
    return NextResponse.json({ ok: true, mbysBildirim: body.mbysBildirim })
  }

  // SEKRETER-DENETIM-2026-11: the invite link is shown once and lives 7 days. A lost or expired link used to need
  // "Kaldır" + a new invite (the e-mail is unique per doctor). Renew it for an invite that was never accepted.
  if (body.yeniDavet === true) {
    const { data: davet } = await supabase
      .from('personel')
      .select('id, email, rol, davet_kabul_edildi_at')
      .eq('id', params.id)
      .eq('doktor_id', doktorId)
      .maybeSingle()
    if (!davet) return NextResponse.json({ error: 'Personel bulunamadı.' }, { status: 404 })
    if (davet.davet_kabul_edildi_at) return NextResponse.json({ error: 'Bu davet zaten kabul edildi.' }, { status: 409 })
    const token = randomBytes(24).toString('hex')
    const { error } = await supabase
      .from('personel')
      .update({ davet_token_hash: createHash('sha256').update(token).digest('hex'), davet_expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() })
      .eq('id', params.id)
      .eq('doktor_id', doktorId)
    if (error) return NextResponse.json({ error: 'Davet yenilenemedi.' }, { status: 500 })
    await personelGunlugeYaz(supabase, { doktorId, personelId: params.id, email: String(davet.email ?? ''), olay: 'davet', yeniRol: String(davet.rol ?? 'sekreter'), yeniAktif: true, yapanId: user.id })
    const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.notya.io'
    return NextResponse.json({ davetLinki: `${site}/davet/personel/${token}` })
  }
  const guncelleme: { aktif?: boolean; rol?: string; mbys_bildirim?: boolean } = {}
  if (body.aktif !== undefined) {
    if (typeof body.aktif !== 'boolean') return NextResponse.json({ error: 'aktif alanı geçersiz.' }, { status: 400 })
    guncelleme.aktif = body.aktif
  }
  if (body.rol !== undefined) {
    if (!personelRoluMu(body.rol)) return NextResponse.json({ error: 'Geçersiz personel rolü.' }, { status: 400 })
    guncelleme.rol = body.rol
    // SEKRETER-01: the MBYS switch belongs to the secretary role; another role never keeps it.
    if (body.rol !== 'sekreter') guncelleme.mbys_bildirim = false
  }
  if (guncelleme.aktif === undefined && guncelleme.rol === undefined) {
    return NextResponse.json({ error: 'aktif veya rol alanı zorunludur.' }, { status: 400 })
  }

  const { data: mevcut } = await supabase
    .from('personel')
    .select('id, email, rol, aktif, mbys_bildirim')
    .eq('id', params.id)
    .eq('doktor_id', doktorId)
    .maybeSingle()
  if (!mevcut) return NextResponse.json({ error: 'Personel bulunamadı.' }, { status: 404 })

  const { data, error } = await supabase
    .from('personel')
    .update(guncelleme)
    .eq('id', params.id)
    .eq('doktor_id', doktorId)
    .select()
    .single()

  if (error || !data) {
    const rolHatasi = /personel_rol_check|check constraint/i.test(String(error?.message || ''))
    return NextResponse.json(
      { error: rolHatasi ? 'Bu rol için veritabanı güncellemesi henüz uygulanmadı. Notya ekibine bildirin.' : 'Personel güncellenemedi.' },
      { status: rolHatasi ? 400 : 500 },
    )
  }

  const eskiRol = String(mevcut.rol ?? 'sekreter')
  if (guncelleme.rol !== undefined && guncelleme.rol !== eskiRol) {
    await personelGunlugeYaz(supabase, { doktorId, personelId: params.id, email: mevcut.email, olay: 'rol_degisti', eskiRol, yeniRol: guncelleme.rol, yapanId: user.id })
  }
  if (guncelleme.mbys_bildirim === false && mevcut.mbys_bildirim === true) {
    await personelGunlugeYaz(supabase, { doktorId, personelId: params.id, email: mevcut.email, olay: 'mbys_yetkisi_degisti', eskiMbys: true, yeniMbys: false, yapanId: user.id })
  }
  if (guncelleme.aktif !== undefined && guncelleme.aktif !== Boolean(mevcut.aktif)) {
    await personelGunlugeYaz(supabase, { doktorId, personelId: params.id, email: mevcut.email, olay: 'aktiflik_degisti', eskiAktif: Boolean(mevcut.aktif), yeniAktif: guncelleme.aktif, yapanId: user.id })
  }
  return NextResponse.json({ personel: data })
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const oturum = await pratikOturum(req)
  if ('hata' in oturum) return oturum.hata
  const engel = sadeceDoktor(oturum)
  if (engel) return engel
  const { supabase, doktorId, user } = oturum

  const { data: mevcut } = await supabase
    .from('personel')
    .select('id, email, rol')
    .eq('id', params.id)
    .eq('doktor_id', doktorId)
    .maybeSingle()
  if (!mevcut) return NextResponse.json({ error: 'Personel bulunamadı.' }, { status: 404 })

  const { error } = await supabase.from('personel').delete().eq('id', params.id).eq('doktor_id', doktorId)
  if (error) return NextResponse.json({ error: 'Personel silinemedi.' }, { status: 500 })
  await personelGunlugeYaz(supabase, { doktorId, personelId: params.id, email: mevcut.email, olay: 'kaldirildi', eskiRol: String(mevcut.rol ?? 'sekreter'), yapanId: user.id })
  return NextResponse.json({ silindi: true })
}
