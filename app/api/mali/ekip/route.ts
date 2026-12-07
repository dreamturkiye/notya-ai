/**
 * MALI-EKIP-01 — büro kullanıcıları (office staff) management. The müşavir/mükellef analogue of
 * /api/doktor/personel. OWNER (müşavir) only — a staff member is refused centrally by maliMusavir
 * (the /api/mali/ekip prefix is owner-only in lib/mali/personel/yetki.ts) and again here.
 *
 *   GET  → list the office staff (with role, status, invite state and mükellef scope).
 *   POST → invite a staff member: ad + soyad + e-posta + rol (+ optional mükellef scope) → davet linki.
 *
 * Scoped by musavir_id; the invite token is stored only as a sha256 hash (7-day, single-use).
 */
import { NextRequest, NextResponse } from 'next/server'
import { randomBytes, createHash } from 'crypto'
import { servisSupabase, maliEkipKullanici, musteriSahibiMi } from '@/lib/mali/musteri-dosyasi/sunucu'
import { personelAdSoyadBirlesik } from '@/lib/doktor/personelAd'
import { maliPersonelRoluMu } from '@/lib/mali/personel/yetki'
import { maliPersonelGunlugeYaz } from '@/lib/mali/personel/gunluk'

export const dynamic = 'force-dynamic'

async function sadeceMusavir(req: NextRequest, sb: ReturnType<typeof servisSupabase>) {
  const ekip = await maliEkipKullanici(req, sb)
  if (!ekip) return { hata: NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 }) }
  if (ekip.rol !== 'musavir') return { hata: NextResponse.json({ error: 'Bu sayfa yalnızca müşavir hesabı içindir.' }, { status: 403 }) }
  return { musavirId: ekip.musavirId, userId: ekip.user.id }
}

export async function GET(req: NextRequest) {
  const sb = servisSupabase()
  const o = await sadeceMusavir(req, sb)
  if ('hata' in o) return o.hata

  const { data, error } = await sb
    .from('mali_personel')
    .select('id, ad, soyad, ad_soyad, email, rol, aktif, tum_musteriler, davet_kabul_edildi_at, davet_expires_at, created_at')
    .eq('musavir_id', o.musavirId)
    .order('created_at', { ascending: false })
  if (error) return NextResponse.json({ error: 'Ekip listesi alınamadı.' }, { status: 500 })

  const personelIds = (data || []).map((p) => String(p.id))
  const kapsamHaritasi: Record<string, string[]> = {}
  if (personelIds.length) {
    const { data: kapsamlar } = await sb
      .from('mali_personel_musteri')
      .select('personel_id, musteri_id')
      .eq('musavir_id', o.musavirId)
      .in('personel_id', personelIds)
    for (const k of kapsamlar || []) {
      const pid = String((k as { personel_id: string }).personel_id)
      ;(kapsamHaritasi[pid] ||= []).push(String((k as { musteri_id: string }).musteri_id))
    }
  }

  return NextResponse.json({
    personel: (data || []).map((p) => ({
      id: String(p.id),
      ad: p.ad != null ? String(p.ad) : '',
      soyad: p.soyad != null ? String(p.soyad) : '',
      adSoyad: String(p.ad_soyad ?? ''),
      email: String(p.email ?? ''),
      rol: String(p.rol ?? 'sekreter'),
      aktif: Boolean(p.aktif),
      tumMusteriler: p.tum_musteriler !== false,
      musteriIds: kapsamHaritasi[String(p.id)] || [],
      davetBeklemede: !p.davet_kabul_edildi_at,
      davetSuresiDoldu: !p.davet_kabul_edildi_at && p.davet_expires_at != null
        ? new Date(String(p.davet_expires_at)) < new Date()
        : false,
    })),
  })
}

export async function POST(req: NextRequest) {
  const sb = servisSupabase()
  const o = await sadeceMusavir(req, sb)
  if ('hata' in o) return o.hata

  const body = (await req.json().catch(() => ({}))) as {
    ad?: string; soyad?: string; email?: string; rol?: string
    tumMusteriler?: boolean; musteriIds?: string[]
  }
  const rol = body.rol === undefined ? 'sekreter' : body.rol
  if (!maliPersonelRoluMu(rol)) return NextResponse.json({ error: 'Geçersiz personel rolü.' }, { status: 400 })

  const ad = String(body.ad || '').trim()
  const soyad = String(body.soyad || '').trim()
  const email = String(body.email || '').trim().toLowerCase()
  if (!ad || !soyad || !email) return NextResponse.json({ error: 'Ad, soyad ve e-posta zorunludur.' }, { status: 400 })
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: 'Geçersiz e-posta.' }, { status: 400 })

  const tumMusteriler = body.tumMusteriler !== false
  // When scoped, validate every mükellef id belongs to this müşavir (never trust the client).
  let kapsamIds: string[] = []
  if (!tumMusteriler) {
    const istenen = Array.isArray(body.musteriIds) ? body.musteriIds.map((x) => String(x)) : []
    for (const mid of istenen) {
      if (await musteriSahibiMi(sb, o.musavirId, mid)) kapsamIds.push(mid)
    }
    kapsamIds = Array.from(new Set(kapsamIds))
  }

  const adSoyad = personelAdSoyadBirlesik(ad, soyad)
  const token = randomBytes(24).toString('hex')
  const tokenHash = createHash('sha256').update(token).digest('hex')
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

  const { data, error } = await sb
    .from('mali_personel')
    .insert({
      musavir_id: o.musavirId, ad, soyad, ad_soyad: adSoyad, email, rol,
      tum_musteriler: tumMusteriler, davet_token_hash: tokenHash, davet_expires_at: expiresAt,
    })
    .select()
    .single()

  if (error || !data) {
    const msg = String(error?.message || '')
    const kullaniciMesaji = msg.includes('duplicate')
      ? 'Bu e-posta için zaten bir kayıt var.'
      : /mali_personel_rol_check|check constraint/i.test(msg)
        ? 'Bu rol için veritabanı güncellemesi henüz uygulanmadı. Notya ekibine bildirin.'
        : 'Personel eklenemedi.'
    return NextResponse.json({ error: kullaniciMesaji }, { status: 400 })
  }

  if (!tumMusteriler && kapsamIds.length) {
    await sb.from('mali_personel_musteri').insert(
      kapsamIds.map((mid) => ({ musavir_id: o.musavirId, personel_id: String(data.id), musteri_id: mid })),
    )
  }

  await maliPersonelGunlugeYaz(sb, {
    musavirId: o.musavirId, personelId: String(data.id), olay: 'personel_davet',
    detay: { rol, tum_musteriler: tumMusteriler, kapsam_sayi: kapsamIds.length },
  })

  const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.notya.io'
  return NextResponse.json({
    personel: { id: data.id, ad, soyad, adSoyad, email, rol },
    davetLinki: `${site}/davet/mali/${token}`,
  })
}
