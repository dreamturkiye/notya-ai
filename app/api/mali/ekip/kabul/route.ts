/**
 * MALI-EKIP-01 — davet kabul: a Supabase auth account for an office staff member.
 *
 * Mirrors the doctor's /api/personel/kabul: uses auth.admin.createUser({ email_confirm: true }) because
 * the müşavir sharing the invite link IS the verification (no custom SMTP). If the e-posta already has an
 * account, a half-finished invite (created, never signed in) has its password set; a login already in use
 * (e.g. a staff member who works for another müşavir) is verified with its CURRENT password and NOT changed.
 * Then mali_personel.user_id is linked. Türkiye only.
 */
import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'crypto'
import { createClient } from '@supabase/supabase-js'
import { servisSupabase } from '@/lib/mali/musteri-dosyasi/sunucu'

export const dynamic = 'force-dynamic'

const MEVCUT_HESAP_MESAJI =
  'Bu e-posta ile zaten bir Notya hesabı var. Devam etmek için o hesabın mevcut şifresini girin; şifreniz değişmez.'

async function emailIleAuthKullanici(sb: ReturnType<typeof servisSupabase>, email: string): Promise<{ id: string } | null> {
  const hedef = email.trim().toLowerCase()
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 })
    if (error || !data?.users?.length) return null
    const bul = data.users.find((u) => String(u.email || '').toLowerCase() === hedef)
    if (bul) return { id: bul.id }
    if (data.users.length < 200) return null
  }
  return null
}

/** Proves the typed password is the account's current one (anon key, no session kept); never changes it. */
async function mevcutSifreDogruMu(email: string, sifre: string): Promise<boolean> {
  try {
    const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: (url, opts) => fetch(url, { ...opts, cache: 'no-store' }) },
    })
    const { data, error } = await anon.auth.signInWithPassword({ email, password: sifre })
    if (error || !data?.session) return false
    await servisSupabase().auth.admin.signOut(data.session.access_token, 'local').catch(() => undefined)
    return true
  } catch {
    return false
  }
}

export async function POST(req: NextRequest) {
  const { token, sifre } = (await req.json().catch(() => ({}))) as { token?: string; sifre?: string }
  if (!token || !sifre) return NextResponse.json({ error: 'Token ve şifre zorunludur.' }, { status: 400 })
  if (sifre.length < 8) return NextResponse.json({ error: 'Şifre en az 8 karakter olmalıdır.' }, { status: 400 })

  const tokenHash = createHash('sha256').update(token).digest('hex')
  const sb = servisSupabase()

  const { data: davet } = await sb
    .from('mali_personel')
    .select('id, email, ad_soyad, rol, davet_expires_at, davet_kabul_edildi_at, musavir_id')
    .eq('davet_token_hash', tokenHash)
    .maybeSingle()

  if (!davet) return NextResponse.json({ error: 'Davet bulunamadı.' }, { status: 404 })
  if (davet.davet_kabul_edildi_at) return NextResponse.json({ error: 'Bu davet zaten kullanılmış.' }, { status: 400 })
  if (davet.davet_expires_at && new Date(davet.davet_expires_at) < new Date()) {
    return NextResponse.json({ error: 'Davetin süresi dolmuş.' }, { status: 400 })
  }

  const email = String(davet.email || '').trim().toLowerCase()
  const meta = { ad_soyad: String(davet.ad_soyad || '').trim(), mali_personel: true, mali_personel_rol: davet.rol ?? 'sekreter', musavir_id: davet.musavir_id, onboarding_completed: true }

  let userId: string | null = null
  const { data: yeni, error: olusturmaHatasi } = await sb.auth.admin.createUser({ email, password: sifre, email_confirm: true, user_metadata: meta })

  if (yeni?.user?.id) {
    userId = yeni.user.id
  } else {
    const zatenVar = String(olusturmaHatasi?.message || '').toLowerCase().includes('already')
    if (!zatenVar) return NextResponse.json({ error: 'Hesap oluşturulamadı.' }, { status: 400 })
    const mevcut = await emailIleAuthKullanici(sb, email)
    if (!mevcut) return NextResponse.json({ error: 'Bu e-posta ile hesap bulundu ama bağlanamadı. Notya ekibine yazın.' }, { status: 400 })
    const { data: authKayit } = await sb.auth.admin.getUserById(mevcut.id)
    const hicGirmemis = !authKayit?.user?.last_sign_in_at
    if (hicGirmemis) {
      // Half-finished earlier acceptance (account created, never signed in): finish it.
      const { error: guncelleHata } = await sb.auth.admin.updateUserById(mevcut.id, { password: sifre, email_confirm: true, user_metadata: meta })
      if (guncelleHata) return NextResponse.json({ error: 'Mevcut hesap güncellenemedi.' }, { status: 400 })
    } else if (!(await mevcutSifreDogruMu(email, sifre))) {
      return NextResponse.json({ error: MEVCUT_HESAP_MESAJI, kod: 'mevcut_hesap' }, { status: 400 })
    }
    userId = mevcut.id
  }

  const { error: baglaHata } = await sb
    .from('mali_personel')
    .update({ user_id: userId, davet_kabul_edildi_at: new Date().toISOString(), aktif: true })
    .eq('id', davet.id)
  if (baglaHata) return NextResponse.json({ error: 'Personel kaydı bağlanamadı.' }, { status: 500 })

  return NextResponse.json({ basarili: true, email })
}
