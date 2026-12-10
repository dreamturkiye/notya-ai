/**
 * NOTYA-ACCOUNTING-01 — per-müşavir Paraşüt OAuth connection: load / refresh / persist the stored
 * access + refresh tokens and hand the e-belge adapter a valid bearer token.
 *
 * This is the server seam between the stored connection (`accounting_parasut_baglantilari`, written
 * by the OAuth callback) and the stateless adapter (`parasut.ts`, which only knows how to use a
 * bearer token). `resolveParasutCredentials` returns ready-to-use `EbelgeCredentials` whose `fields`
 * carry a currently-valid access token, plus an `onUnauthorized` hook so the adapter can refresh +
 * persist once on a 401. Türkiye-only; never touched by the 40-branch or 6-country propagation rules.
 *
 * HONESTY: never live-tested against Paraşüt (no DevHub credentials yet — see parasutOauth.ts).
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { encryptPII, decryptPII } from '@/lib/security/encryption'
import { erisimYenile, type Jetonlar, PARASUT_API_BASE } from './parasutOauth'
import type { EbelgeCredentials } from './types'

const TABLO = 'accounting_parasut_baglantilari'
/** Refresh a little before the real expiry so an in-flight call does not race the clock. */
const YENILEME_PAYI_MS = 60_000

export interface ParasutBaglantiRow {
  doctor_id: string
  access_token_encrypted: string | null
  refresh_token_encrypted: string
  token_expires_at: string | null
  company_id: string | null
  company_name: string | null
  scope: string | null
  durum: 'bagli' | 'kopuk' | 'hata'
  son_hata: string | null
}

export async function getParasutBaglanti(supabase: SupabaseClient, doctorId: string): Promise<ParasutBaglantiRow | null> {
  const { data } = await supabase.from(TABLO).select('*').eq('doctor_id', doctorId).maybeSingle()
  return (data as ParasutBaglantiRow | null) ?? null
}

/** Store (upsert) a freshly-obtained or refreshed token set. Secrets are encrypted before write. */
export async function persistJetonlar(
  supabase: SupabaseClient,
  doctorId: string,
  jetonlar: Jetonlar,
  extra?: { companyId?: string | null; companyName?: string | null }
): Promise<void> {
  const satir: Record<string, unknown> = {
    doctor_id: doctorId,
    access_token_encrypted: encryptPII(jetonlar.erisimJetonu),
    refresh_token_encrypted: encryptPII(jetonlar.yenilemeJetonu),
    token_expires_at: new Date(jetonlar.sonErisim).toISOString(),
    scope: jetonlar.kapsam,
    durum: 'bagli',
    son_hata: null,
    updated_at: new Date().toISOString(),
  }
  if (extra && 'companyId' in extra) satir.company_id = extra.companyId ?? null
  if (extra && 'companyName' in extra) satir.company_name = extra.companyName ?? null
  await supabase.from(TABLO).upsert(satir, { onConflict: 'doctor_id' })
}

/** Persist only the fields a refresh changes (keeps company_id/name). */
async function persistYenileme(supabase: SupabaseClient, doctorId: string, jetonlar: Jetonlar): Promise<void> {
  await supabase
    .from(TABLO)
    .update({
      access_token_encrypted: encryptPII(jetonlar.erisimJetonu),
      refresh_token_encrypted: encryptPII(jetonlar.yenilemeJetonu),
      token_expires_at: new Date(jetonlar.sonErisim).toISOString(),
      scope: jetonlar.kapsam,
      durum: 'bagli',
      son_hata: null,
      updated_at: new Date().toISOString(),
    })
    .eq('doctor_id', doctorId)
}

async function markHata(supabase: SupabaseClient, doctorId: string, hata: string, kopuk: boolean): Promise<void> {
  await supabase
    .from(TABLO)
    .update({ durum: kopuk ? 'kopuk' : 'hata', son_hata: hata.slice(0, 300), updated_at: new Date().toISOString() })
    .eq('doctor_id', doctorId)
}

/** Disconnect: drop the stored tokens and mark the connection severed. */
export async function disconnectParasut(supabase: SupabaseClient, doctorId: string): Promise<void> {
  await supabase
    .from(TABLO)
    .update({
      access_token_encrypted: null,
      token_expires_at: null,
      durum: 'kopuk',
      updated_at: new Date().toISOString(),
    })
    .eq('doctor_id', doctorId)
  // Stop treating Paraşüt as the active integrator for this müşavir.
  await supabase
    .from('accounting_ebelge_credentials')
    .update({ is_active: false })
    .eq('doctor_id', doctorId)
    .eq('vendor', 'parasut')
    .eq('is_active', true)
}

function suresiDolduMu(row: ParasutBaglantiRow): boolean {
  if (!row.access_token_encrypted) return true
  if (!row.token_expires_at) return true
  return new Date(row.token_expires_at).getTime() - YENILEME_PAYI_MS <= Date.now()
}

/**
 * Build EbelgeCredentials with a currently-valid access token for this müşavir's Paraşüt account.
 * Refreshes + persists up front when the stored token is stale, and supplies `onUnauthorized` so the
 * adapter refreshes + persists once more if Paraşüt still answers 401. Throws a clear Turkish error
 * when the müşavir has not connected or has not set their şirket (company) no.
 */
export async function resolveParasutCredentials(supabase: SupabaseClient, doctorId: string): Promise<EbelgeCredentials> {
  const row = await getParasutBaglanti(supabase, doctorId)
  if (!row || row.durum === 'kopuk' || !row.refresh_token_encrypted) {
    throw new Error('Paraşüt hesabı bağlı değil — Faturalama ayarlarından "Paraşüt\'e Bağlan" ile bağlanın.')
  }
  if (!row.company_id) {
    throw new Error('Paraşüt şirket (firma) numarası ayarlanmadı — Faturalama ayarlarından girin.')
  }

  const refreshToken = decryptPII(row.refresh_token_encrypted)

  let accessToken: string
  if (suresiDolduMu(row)) {
    const yen = await erisimYenile(refreshToken)
    if (!yen.ok) {
      await markHata(supabase, doctorId, yen.hata, yen.iptal)
      throw new Error(
        yen.iptal
          ? 'Paraşüt yetkisi geçersiz oldu — lütfen Paraşüt hesabınızı yeniden bağlayın.'
          : `Paraşüt erişim jetonu yenilenemedi: ${yen.hata}`
      )
    }
    await persistYenileme(supabase, doctorId, yen.jetonlar)
    accessToken = yen.jetonlar.erisimJetonu
  } else {
    accessToken = decryptPII(row.access_token_encrypted as string)
  }

  const onUnauthorized = async (): Promise<string | null> => {
    const yen = await erisimYenile(refreshToken)
    if (!yen.ok) {
      await markHata(supabase, doctorId, yen.hata, yen.iptal)
      return null
    }
    await persistYenileme(supabase, doctorId, yen.jetonlar)
    return yen.jetonlar.erisimJetonu
  }

  return {
    vendor: 'parasut',
    environment: 'live',
    fields: { accessToken, companyId: row.company_id, apiBaseUrl: PARASUT_API_BASE },
    onUnauthorized,
  }
}
