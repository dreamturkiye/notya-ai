export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * NOTYA-ACCOUNTING-01 — Paraşüt sends the müşavir back here after the consent screen. Always ends
 * with a redirect to Entegrasyonlar carrying `?parasut=<sonuc>`; never shows a provider error or a
 * token. Register this EXACT URL as the redirect_uri on Paraşüt DevHub
 * (…/api/accounting/parasut/donus). The authorization code is exchanged for an access + refresh
 * token pair, stored encrypted per müşavir, and Paraşüt is marked the active e-belge integrator.
 */
import { NextRequest, NextResponse } from 'next/server'
import { servisSupabase } from '@/lib/doktor/serverAuth'
import { decryptPII } from '@/lib/security/encryption'
import { durumDogrula, ayniNonceMi } from '@/lib/iletisim/otomatik/eposta/durum'
import { kodTakas, parasutHazirMi, PARASUT_API_BASE } from '@/lib/accounting/ebelge/parasutOauth'
import { persistJetonlar } from '@/lib/accounting/ebelge/parasutBaglanti'
import { encryptSecrets } from '@/lib/accounting/vault'
import {
  PARASUT_CEREZI,
  PARASUT_CEREZ_YOLU,
  PARASUT_DURUM_TURU,
  entegrasyonlaraDonus,
  type ParasutSonucu,
} from '@/lib/accounting/ebelge/parasutBaglan'

function bitir(sonuc: ParasutSonucu) {
  const y = NextResponse.redirect(entegrasyonlaraDonus(sonuc), 303)
  y.headers.set('Cache-Control', 'no-store')
  y.cookies.set(PARASUT_CEREZI, '', { path: PARASUT_CEREZ_YOLU, maxAge: 0 })
  return y
}

function cerezOku(req: NextRequest): { n: string; c: string } | null {
  const ham = req.cookies.get(PARASUT_CEREZI)?.value
  if (!ham) return null
  try {
    const c = JSON.parse(decryptPII(ham)) as { n?: unknown; c?: unknown }
    return typeof c.n === 'string' && typeof c.c === 'string' ? { n: c.n, c: c.c } : null
  } catch {
    return null
  }
}

export async function GET(req: NextRequest) {
  if (!parasutHazirMi()) return bitir('kapali')
  const q = req.nextUrl.searchParams
  if (q.get('error')) return bitir(q.get('error') === 'access_denied' ? 'vazgecildi' : 'hata')

  const durum = durumDogrula(q.get('state'))
  const cerez = cerezOku(req)
  const kod = q.get('code')
  if (!durum || durum.s !== PARASUT_DURUM_TURU || !cerez || !ayniNonceMi(durum.n, cerez.n) || !kod) {
    return bitir('hata')
  }

  try {
    const takas = await kodTakas(kod)
    if (!takas.ok) {
      console.warn('[parasut] bağlantı kurulamadı', takas.hata)
      return bitir('hata')
    }
    const sb = servisSupabase()
    await persistJetonlar(sb, durum.d, takas.jetonlar, { companyId: cerez.c })

    // Mark Paraşüt the active e-belge integrator for this müşavir. The secrets_enc blob carries only
    // the (non-secret) v4 base URL — the real tokens live in accounting_parasut_baglantilari.
    await sb
      .from('accounting_ebelge_credentials')
      .update({ is_active: false })
      .eq('doctor_id', durum.d)
      .eq('is_active', true)
    await sb.from('accounting_ebelge_credentials').insert({
      doctor_id: durum.d,
      vendor: 'parasut',
      environment: 'live',
      secrets_enc: encryptSecrets({ apiBaseUrl: PARASUT_API_BASE, companyId: cerez.c }),
      is_active: true,
    })

    return bitir('baglandi')
  } catch (e) {
    console.error('[parasut] dönüş hatası', (e as Error).message)
    return bitir('hata')
  }
}
