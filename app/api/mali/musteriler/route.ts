import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { maliEkipKullanici, musteriKapsamindaMi } from '@/lib/mali/musteri-dosyasi/sunucu'

const getSupabase = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } })

function fullNameTuret(user: { email?: string | null; user_metadata?: Record<string, unknown> } | null | undefined): string {
  const meta = user?.user_metadata || {}
  const ad = String(meta.full_name || meta.name || meta.ad || '').trim()
  if (ad) return ad
  const email = String(user?.email || '').trim()
  if (email) return email.split('@')[0] || 'Mali Müşavir'
  return 'Mali Müşavir'
}

async function usersSatiriGarantiEt(sb: ReturnType<typeof getSupabase>, userId: string, email?: string | null, fullName?: string) {
  const { data: mevcut } = await sb.from('users').select('id').eq('id', userId).maybeSingle()
  if (mevcut) return
  await sb.from('users').insert({
    id: userId,
    email: email || null,
    full_name: fullName || 'Mali Müşavir',
    profession_type: 'mali_musavir',
  }).then(({ error }) => {
    if (error && !/duplicate|already exists/i.test(error.message || '')) {
      console.warn('users satiri olusturulamadi:', error.message)
    }
  })
}

export async function GET(req: NextRequest) {
  try {
    const sb = getSupabase()
    const ekip = await maliEkipKullanici(req, sb)
    if (!ekip) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
    const id = req.nextUrl.searchParams.get('id')
    if (id && !musteriKapsamindaMi(ekip, id)) return NextResponse.json({ error: 'Müşteri bulunamadı.' }, { status: 404 })
    let q = sb.from('mali_musteriler').select('*').eq('musavir_id', ekip.musavirId).eq('is_active', true).order('sirket_adi')
    if (id) q = (q as any).eq('id', id)
    if (!ekip.tumMusteriler) q = (q as any).in('id', ekip.musteriKapsami.length ? ekip.musteriKapsami : ['00000000-0000-0000-0000-000000000000'])
    const { data, error } = await q
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true, data })
  } catch (e: unknown) { return NextResponse.json({ error: String(e) }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const sb = getSupabase()
    const ekip = await maliEkipKullanici(req, sb)
    if (!ekip) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
    const user = { id: ekip.musavirId }
    await usersSatiriGarantiEt(sb, user.id, ekip.user?.email, fullNameTuret(ekip.user))
    const body = await req.json()
    const { sirket_adi, vergi_no, yetkili_kisi, telefon, email, faaliyet_alani, sirket_turu, notlar } = body
    if (!sirket_adi?.trim()) return NextResponse.json({ error: 'Sirket adi gerekli' }, { status: 400 })
    const { data, error } = await sb.from('mali_musteriler').insert({
      musavir_id: user.id,
      sirket_adi: sirket_adi.trim(),
      vergi_no: vergi_no?.trim() || null,
      yetkili_kisi: yetkili_kisi?.trim() || null,
      telefon: telefon?.trim() || null,
      email: email?.trim() || null,
      faaliyet_alani: faaliyet_alani?.trim() || null,
      sirket_turu: sirket_turu || 'sahis',
      notlar: notlar?.trim() || null,
      is_active: true
    }).select().single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true, data })
  } catch (e: unknown) { return NextResponse.json({ error: String(e) }, { status: 500 }) }
}

export async function PUT(req: NextRequest) {
  try {
    const sb0 = getSupabase()
    const ekip = await maliEkipKullanici(req, sb0)
    if (!ekip) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
    const user = { id: ekip.musavirId }
    const body = await req.json()
    const id = body?.id
    if (!id) return NextResponse.json({ error: 'ID gerekli' }, { status: 400 })
    if (!musteriKapsamindaMi(ekip, id)) return NextResponse.json({ error: 'Müşteri bulunamadı.' }, { status: 404 })
    const izin = ['sirket_adi', 'vergi_no', 'yetkili_kisi', 'telefon', 'email', 'faaliyet_alani', 'sirket_turu', 'notlar', 'muhasebe_sistemi', 'baglanti_tipi'] as const
    const guncel: Record<string, unknown> = { updated_at: new Date().toISOString() }
    for (const alan of izin) {
      if (body[alan] === undefined) continue
      const deger = body[alan]
      guncel[alan] = typeof deger === 'string' ? deger.trim() : deger
    }
    if (typeof guncel.sirket_adi === 'string' && !guncel.sirket_adi) {
      return NextResponse.json({ error: 'Sirket adi gerekli' }, { status: 400 })
    }
    const sb = getSupabase()
    const { data, error } = await sb.from('mali_musteriler')
      .update(guncel)
      .eq('id', id).eq('musavir_id', user.id).select().single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true, data })
  } catch (e: unknown) { return NextResponse.json({ error: String(e) }, { status: 500 }) }
}

export async function DELETE(req: NextRequest) {
  try {
    const sb = getSupabase()
    const ekip = await maliEkipKullanici(req, sb)
    if (!ekip) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
    if (ekip.rol !== 'musavir') return NextResponse.json({ error: 'Mükellef silme yetkisi yalnızca müşavire aittir.' }, { status: 403 })
    const user = { id: ekip.musavirId }
    const id = req.nextUrl.searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'ID gerekli' }, { status: 400 })
    const { error } = await sb.from('mali_musteriler')
      .update({ is_active: false }).eq('id', id).eq('musavir_id', user.id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true })
  } catch (e: unknown) { return NextResponse.json({ error: String(e) }, { status: 500 }) }
}
