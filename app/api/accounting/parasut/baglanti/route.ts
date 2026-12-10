export const dynamic = 'force-dynamic'

/**
 * NOTYA-ACCOUNTING-01 — Paraşüt connection status (GET) and disconnect (DELETE). Doktor/müşavir-only
 * (Bearer session). Never returns a token — only whether the account is connected, the şirket no and
 * the last error. Türkiye-only; not a doktor-branch or country-build change.
 */
import { NextRequest, NextResponse } from 'next/server'
import { doktorOturum } from '@/lib/doktor/serverAuth'
import { parasutHazirMi } from '@/lib/accounting/ebelge/parasutOauth'
import { getParasutBaglanti, disconnectParasut } from '@/lib/accounting/ebelge/parasutBaglanti'

export async function GET(req: NextRequest) {
  const oturum = await doktorOturum(req)
  if ('hata' in oturum) return oturum.hata
  const row = await getParasutBaglanti(oturum.supabase, oturum.user.id)
  const connected = !!row && row.durum === 'bagli' && !!row.refresh_token_encrypted
  return NextResponse.json({
    success: true,
    data: {
      available: parasutHazirMi(),
      connected,
      durum: row?.durum ?? null,
      companyId: row?.company_id ?? null,
      companyName: row?.company_name ?? null,
      sonHata: row?.son_hata ?? null,
      tokenExpiresAt: row?.token_expires_at ?? null,
    },
  })
}

export async function DELETE(req: NextRequest) {
  const oturum = await doktorOturum(req)
  if ('hata' in oturum) return oturum.hata
  await disconnectParasut(oturum.supabase, oturum.user.id)
  return NextResponse.json({ success: true })
}
