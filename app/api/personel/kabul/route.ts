/**
 * NOTYA-RANDEVU-01 / NOTYA-SEKRETER-01 — davet kabul: personel için Supabase auth hesabı.
 *
 * Uses `auth.admin.createUser({ email_confirm: true })` rather than normal signup — that is the
 * deliberate choice, not an oversight. Standard email/password signup requires Supabase's
 * confirmation e-mail, and no custom SMTP is configured yet. The doctor's act of sharing the
 * invite link IS the verification.
 *
 * E-posta zaten varsa: yalnız yarım kalmış önceki kabulde (davetle açılmış, hiç giriş yapılmamış) şifre ayarlanır;
 * kullanılan bir hesap (ör. başka hekimin sekreteri) mevcut şifresiyle doğrulanır ve şifresi DEĞİŞMEZ
 * (SEKRETER-DENETIM-2026-11, lib/doktor/personelKabul.ts). Sonra personel.user_id bağlanır.
 */
import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'crypto'
import { createClient } from '@supabase/supabase-js'
import { servisSupabase } from '@/lib/doktor/serverAuth'
import { MEVCUT_HESAP_SIFRE_MESAJI, mevcutHesapKarari } from '@/lib/doktor/personelKabul'

export const dynamic = 'force-dynamic'

async function emailIleAuthKullanici(
  supabase: ReturnType<typeof servisSupabase>,
  email: string,
): Promise<{ id: string } | null> {
  const hedef = email.trim().toLowerCase()
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 })
    if (error || !data?.users?.length) return null
    const bul = data.users.find((u) => String(u.email || '').toLowerCase() === hedef)
    if (bul) return { id: bul.id }
    if (data.users.length < 200) return null
  }
  return null
}

/** Proves the typed password is the account's current one (anon key, no session kept). The password is not changed. */
async function mevcutSifreDogruMu(email: string, sifre: string): Promise<boolean> {
  try {
    const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: (url, opts) => fetch(url, { ...opts, cache: 'no-store' }) },
    })
    const { data, error } = await anon.auth.signInWithPassword({ email, password: sifre })
    if (error || !data?.session) return false
    // Close the check-only session at once (best effort).
    await servisSupabase().auth.admin.signOut(data.session.access_token, 'local').catch(() => undefined)
    return true
  } catch {
    return false
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  const { token, sifre } = body as { token?: string; sifre?: string }
  if (!token || !sifre) return NextResponse.json({ error: 'Token ve şifre zorunludur.' }, { status: 400 })
  if (sifre.length < 8) return NextResponse.json({ error: 'Şifre en az 8 karakter olmalıdır.' }, { status: 400 })

  const tokenHash = createHash('sha256').update(token).digest('hex')
  const supabase = servisSupabase()

  const { data: davet } = await supabase
    .from('personel')
    .select('id, email, ad_soyad, rol, davet_expires_at, davet_kabul_edildi_at, doktor_id')
    .eq('davet_token_hash', tokenHash)
    .maybeSingle()

  if (!davet) return NextResponse.json({ error: 'Davet bulunamadı.' }, { status: 404 })
  if (davet.davet_kabul_edildi_at) return NextResponse.json({ error: 'Bu davet zaten kullanılmış.' }, { status: 400 })
  if (davet.davet_expires_at && new Date(davet.davet_expires_at) < new Date()) {
    return NextResponse.json({ error: 'Davetin süresi dolmuş.' }, { status: 400 })
  }

  const email = String(davet.email || '').trim().toLowerCase()
  const adSoyad = String(davet.ad_soyad || '').trim()
  const meta = { ad_soyad: adSoyad, personel: true, personel_rol: davet.rol ?? 'sekreter', onboarding_completed: true }

  let userId: string | null = null

  const { data: yeniKullanici, error: olusturmaHatasi } = await supabase.auth.admin.createUser({
    email,
    password: sifre,
    email_confirm: true,
    user_metadata: meta,
  })

  if (yeniKullanici?.user?.id) {
    userId = yeniKullanici.user.id
  } else {
    const zatenVar = String(olusturmaHatasi?.message || '').toLowerCase().includes('already')
    if (!zatenVar) {
      return NextResponse.json({ error: 'Hesap oluşturulamadı.' }, { status: 400 })
    }
    const mevcut = await emailIleAuthKullanici(supabase, email)
    if (!mevcut) {
      return NextResponse.json({ error: 'Bu e-posta ile hesap bulundu ama bağlanamadı. Notya ekibine yazın.' }, { status: 400 })
    }
    // SEKRETER-DENETIM-2026-11 (lib/doktor/personelKabul.ts): never overwrite the password of a login that is in use.
    const [{ data: doktorProfil }, { data: authKayit }] = await Promise.all([
      supabase.from('users').select('id, profession_type').eq('id', mevcut.id).maybeSingle(),
      supabase.auth.admin.getUserById(mevcut.id),
    ])
    const karar = mevcutHesapKarari({
      doktorProfili: doktorProfil ? { id: String(doktorProfil.id), profession_type: doktorProfil.profession_type ?? null } : null,
      user_metadata: authKayit?.user?.user_metadata ?? null,
      last_sign_in_at: authKayit?.user?.last_sign_in_at ?? null,
    }, String(davet.doktor_id))
    if (karar.tur === 'doktor_hesabi') {
      return NextResponse.json({
        error: 'Bu e-posta bir hekim hesabına ait. Personel için ayrı bir e-posta kullanın.',
      }, { status: 400 })
    }
    if (karar.tur === 'sifre_ayarla') {
      // Half-finished earlier acceptance of an invite (account created, never signed in): finish it as before.
      const { error: guncelleHata } = await supabase.auth.admin.updateUserById(mevcut.id, {
        password: sifre,
        email_confirm: true,
        user_metadata: meta,
      })
      if (guncelleHata) {
        return NextResponse.json({ error: 'Mevcut hesap güncellenemedi.' }, { status: 400 })
      }
    } else if (!(await mevcutSifreDogruMu(email, sifre))) {
      return NextResponse.json({ error: MEVCUT_HESAP_SIFRE_MESAJI, kod: 'mevcut_hesap' }, { status: 400 })
    }
    userId = mevcut.id
  }

  const { error: baglaHata } = await supabase
    .from('personel')
    .update({
      user_id: userId,
      davet_kabul_edildi_at: new Date().toISOString(),
      aktif: true,
    })
    .eq('id', davet.id)

  if (baglaHata) {
    return NextResponse.json({ error: 'Personel kaydı bağlanamadı.' }, { status: 500 })
  }

  return NextResponse.json({ basarili: true, email })
}
