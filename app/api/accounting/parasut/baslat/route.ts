export const dynamic = 'force-dynamic'

/**
 * NOTYA-ACCOUNTING-01 — "Paraşüt'e Bağlan": returns Paraşüt's consent URL. Same signed-state round
 * trip as the Google Takvim / e-posta connect: the müşavir id is bound into an HMAC-signed `state`;
 * a nonce (+ the chosen şirket no, which is not a secret) stays in an encrypted httpOnly cookie on
 * our own origin, checked in /api/accounting/parasut/donus. Doktor/müşavir-only (Bearer session).
 * Türkiye-only; not a doktor-branch or country-build change.
 */
import { NextRequest, NextResponse } from 'next/server'
import { doktorOturum } from '@/lib/doktor/serverAuth'
import { encryptPII } from '@/lib/security/encryption'
import { siteAdresi } from '@/lib/iletisim/otomatik/eposta/ayar'
import { DURUM_OMRU_MS, durumImzala, nonceUret } from '@/lib/iletisim/otomatik/eposta/durum'
import { parasutHazirMi, yetkiAdresi } from '@/lib/accounting/ebelge/parasutOauth'
import { PARASUT_CEREZI, PARASUT_CEREZ_YOLU, PARASUT_DURUM_TURU } from '@/lib/accounting/ebelge/parasutBaglan'

export async function POST(req: NextRequest) {
  if (!parasutHazirMi()) {
    return NextResponse.json({ error: 'Paraşüt bağlantısı henüz açık değil (uygulama kaydı bekleniyor).' }, { status: 503 })
  }
  const oturum = await doktorOturum(req)
  if ('hata' in oturum) return oturum.hata

  const body = await req.json().catch(() => ({}))
  const companyId = typeof body?.companyId === 'string' ? body.companyId.trim().slice(0, 64) : ''
  if (!companyId) {
    return NextResponse.json({ error: 'Önce Paraşüt şirket (firma) numaranızı girin.' }, { status: 400 })
  }

  const nonce = nonceUret()
  const durum = durumImzala({ doktorId: oturum.user.id, saglayici: PARASUT_DURUM_TURU, nonce })
  const yanit = NextResponse.json({ url: yetkiAdresi({ durum }) })
  yanit.headers.set('Cache-Control', 'no-store')
  yanit.cookies.set(PARASUT_CEREZI, encryptPII(JSON.stringify({ n: nonce, c: companyId })), {
    httpOnly: true,
    secure: siteAdresi().startsWith('https://'),
    sameSite: 'lax',
    path: PARASUT_CEREZ_YOLU,
    maxAge: Math.floor(DURUM_OMRU_MS / 1000),
  })
  return yanit
}
