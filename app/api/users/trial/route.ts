import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { referansKaydet } from '@/lib/billing/referans'
import { onboardingAlanlariTamamMi } from '@/lib/onboarding/onboardingTamam'
export const dynamic = 'force-dynamic'

const sb = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } })

export async function PUT(req: NextRequest) {
  const auth = req.headers.get('authorization')
  if (!auth?.startsWith('Bearer ')) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
  const tok = auth.slice(7)
  const { data: { user }, error } = await sb().auth.getUser(tok)
  if (error || !user) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })

  const meta = user.user_metadata || {}
  if (meta.trial_ends) {
    const end = new Date(meta.trial_ends)
    const days = Math.max(0, Math.ceil((end.getTime() - Date.now()) / 86400000))
    return NextResponse.json({
      ok: true,
      plan: meta.plan || 'professional',
      trial_start: meta.trial_start || null,
      trial_ends: meta.trial_ends,
      days_remaining: days,
      already_started: true,
    })
  }

  const trialStart = new Date()
  const trialEnd = new Date(trialStart)
  trialEnd.setDate(trialEnd.getDate() + 15)

  // PLAN-ONBOARDING-01 (Kaan, 2026-11-07): starting the trial does NOT mark the account onboarded by itself any more.
  // Only an account whose required onboarding answers are on record (name, mobile, branch, title, form of address,
  // consent — lib/onboarding/onboardingTamam.ts) gets onboarding_completed here. The trial itself is unchanged:
  // 15 days, no card, no invitation code.
  const { data: satir } = await sb()
    .from('users')
    .select('profession_type, specialty, title, first_name, last_name, cep_telefonu, gender, addressing_preference, kvkk_consent_at')
    .eq('id', user.id)
    .maybeSingle()
  const tamam = onboardingAlanlariTamamMi(satir, meta)

  // Store trial in auth metadata
  await sb().auth.admin.updateUserById(user.id, {
    user_metadata: {
      ...user.user_metadata,
      plan: 'professional',
      trial_start: trialStart.toISOString(),
      trial_ends: trialEnd.toISOString(),
      ...(tamam ? { onboarding_completed: true } : {}),
    }
  })

  // The users row has no plan / trial_ends columns (auth metadata is the source of truth for the trial); only the
  // onboarding flag is written there, and only when the required answers are on record.
  if (tamam) {
    try {
      await sb().from('users').update({ onboarding_completed: true, updated_at: new Date().toISOString() }).eq('id', user.id)
    } catch { /* metadata above already carries it */ }
  }

  // REFERANS-01: the referral code the account signed up with (its own metadata, written at sign-up) is recorded once,
  // here, when the trial starts. Optional and never blocking: no code, a wrong code or a failure changes nothing.
  if (meta.ref_kodu) {
    try { await referansKaydet((ad, a) => sb().rpc(ad, { ...a, p_ulke: 'tr' }), meta.ref_kodu, user.id) } catch { /* the first paid invoice records it instead */ }
  }

  // TPK CRM: if this e-mail is on the pediatrician list, record the 15-day trial. Never blocks kayıt.
  try {
    const { kayitDonusumIsle } = await import('@/lib/pazarlama/donusum')
    await kayitDonusumIsle(sb(), user.email, meta.pazarlama_kayit_t)
  } catch (e) {
    console.error('[users/trial] pazarlama CRM', e instanceof Error ? e.message : e)
  }

  return NextResponse.json({
    ok: true,
    plan: 'professional',
    trial_start: trialStart.toISOString(),
    trial_ends: trialEnd.toISOString(),
    days_remaining: 15,
  })
}

export async function GET(req: NextRequest) {
  const auth = req.headers.get('authorization')
  if (!auth?.startsWith('Bearer ')) return NextResponse.json({ active: false })
  const tok = auth.slice(7)
  const { data: { user } } = await sb().auth.getUser(tok)
  if (!user) return NextResponse.json({ active: false })

  const meta = user.user_metadata || {}
  if (!meta.trial_ends) return NextResponse.json({ active: false, plan: meta.plan || 'none' })

  const now = new Date()
  const end = new Date(meta.trial_ends)
  const active = end > now
  const days = Math.max(0, Math.ceil((end.getTime() - now.getTime()) / 86400000))

  return NextResponse.json({ active, plan: meta.plan, trial_ends: meta.trial_ends, days_remaining: days })
}
