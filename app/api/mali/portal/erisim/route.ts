/**
 * MALI-PORTAL-OTP-01 (2026-12-07) — the KVKK access gate for the public müşteri portal.
 *
 * The portal link (HMAC token) is the FIRST factor. This route handles the SECOND factor before any
 * identifying client data is served by /api/mali/portal:
 *   action 'durum'      → what factors are available (booleans only; no names/e-mail/data), lockout state.
 *   action 'otp-gonder' → e-mail a fresh 6-digit code to the client's own address on file.
 *   action 'dogrula'    → verify an OTP or the müşavir-set PIN; on success set the signed erişim cookie.
 *
 * Rate-limited with lockout (5 wrong → 15 min), short OTP expiry (10 min), per-code guess cap. Every
 * attempt is written to mali_portal_erisim_log with enums/counts/hashes only (no content) — KVKK audit.
 */
import { NextRequest, NextResponse } from 'next/server'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { verifyToken, hashPortalToken } from '@/lib/mali/musteriPortalEngine'
import {
  kodUret, kodHashle, kodDogru, denetimHash,
  erisimTokenUret, ERISIM_COOKIE, ERISIM_SURE_SANIYE,
  KILIT_ESIK, KILIT_DK, OTP_GECERLILIK_DK, OTP_KOD_DENEME, OTP_GONDER_BEKLEME_SN,
} from '@/lib/mali/portalErisim'
import { portalOtpGonder } from '@/lib/mali/portalOtpMail'

export const dynamic = 'force-dynamic'

const getSupabase = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) },
  })

type PortalToken = { id: string; musteri_id: string; expires_at: string | null; is_active: boolean }

async function tokenCoz(sb: SupabaseClient, token: string) {
  const payload = verifyToken(token)
  if (!payload) return { hata: 'Geçersiz veya süresi dolmuş link', kod: 401 as const }
  const { data: pt } = await sb
    .from('mali_portal_tokens').select('*').eq('token_hash', hashPortalToken(token)).eq('is_active', true).single()
  if (!pt) return { hata: 'Geçersiz veya iptal edilmiş link', kod: 404 as const }
  if (pt.expires_at && new Date(pt.expires_at) < new Date())
    return { hata: 'Bu linkin süresi dolmuş. Mali müşavirinizden yeni link isteyin.', kod: 410 as const }
  return { pt: pt as PortalToken, jti: payload.jti }
}

async function denetimYaz(
  sb: SupabaseClient, req: NextRequest,
  musteriId: string | null, tokenHash: string | null, yontem: string, sonuc: string,
) {
  try {
    await sb.from('mali_portal_erisim_log').insert({
      musteri_id: musteriId, token_hash: tokenHash, yontem, sonuc,
      ip_hash: denetimHash(req.headers.get('x-forwarded-for')?.split(',')[0] || null),
      ua_hash: denetimHash(req.headers.get('user-agent')),
    })
  } catch { /* audit is best-effort, never blocks the gate */ }
}

/** How many wrong tries in the lockout window, and when the lock lifts. */
async function kilitDurumu(sb: SupabaseClient, tokenHash: string) {
  const since = new Date(Date.now() - KILIT_DK * 60_000).toISOString()
  const { data } = await sb
    .from('mali_portal_erisim_log')
    .select('created_at')
    .eq('token_hash', tokenHash).eq('sonuc', 'hatali')
    .gte('created_at', since)
    .order('created_at', { ascending: false })
  const hatalar = data || []
  if (hatalar.length < KILIT_ESIK) return { kilitli: false, kalanSaniye: 0 }
  const enEski = new Date(hatalar[Math.min(hatalar.length, KILIT_ESIK) - 1].created_at).getTime()
  const bitis = enEski + KILIT_DK * 60_000
  const kalan = Math.max(0, Math.ceil((bitis - Date.now()) / 1000))
  return { kilitli: kalan > 0, kalanSaniye: kalan }
}

export async function POST(req: NextRequest) {
  try {
    const sb = getSupabase()
    const body = await req.json().catch(() => ({}))
    const token = String(body?.token || '')
    const action = String(body?.action || '')
    if (!token) return NextResponse.json({ error: 'Token gerekli' }, { status: 400 })

    const t = await tokenCoz(sb, token)
    if (t.hata) return NextResponse.json({ error: t.hata }, { status: t.kod })
    const pt = t.pt!
    const jti = t.jti!
    const tokenHash = hashPortalToken(token)

    // Owning client's e-mail (for OTP) + active PIN — fetched server-side, never exposed to the client.
    const { data: musteri } = await sb.from('mali_musteriler').select('email').eq('id', pt.musteri_id).single()
    const { data: pinRow } = await sb.from('mali_portal_pin').select('pin_hash,aktif').eq('musteri_id', pt.musteri_id).maybeSingle()
    const pinVar = Boolean(pinRow?.aktif && pinRow?.pin_hash)
    const emailVar = Boolean((musteri?.email || '').trim())
    const kilit = await kilitDurumu(sb, tokenHash)

    if (action === 'durum') {
      return NextResponse.json({ success: true, data: { pinVar, otpKullanilabilir: emailVar, kilitli: kilit.kilitli, kalanSaniye: kilit.kalanSaniye } })
    }

    if (kilit.kilitli) {
      await denetimYaz(sb, req, pt.musteri_id, tokenHash, action || 'bilinmeyen', 'kilitli')
      return NextResponse.json({ error: `Çok fazla hatalı deneme. Lütfen ${Math.ceil(kilit.kalanSaniye / 60)} dakika sonra tekrar deneyin.`, kilitli: true, kalanSaniye: kilit.kalanSaniye }, { status: 429 })
    }

    if (action === 'otp-gonder') {
      if (!emailVar) return NextResponse.json({ error: 'Kayıtlı e-posta bulunmadığından kod gönderilemiyor. Lütfen müşavirinizin verdiği PIN ile giriş yapın veya müşavirinizle iletişime geçin.' }, { status: 400 })
      // resend throttle
      const { data: sonKod } = await sb.from('mali_portal_otp').select('created_at').eq('token_hash', tokenHash).order('created_at', { ascending: false }).limit(1).maybeSingle()
      if (sonKod?.created_at && Date.now() - new Date(sonKod.created_at).getTime() < OTP_GONDER_BEKLEME_SN * 1000) {
        const bekle = Math.ceil((OTP_GONDER_BEKLEME_SN * 1000 - (Date.now() - new Date(sonKod.created_at).getTime())) / 1000)
        return NextResponse.json({ error: `Yeni kod istemek için ${bekle} saniye bekleyin.`, kalanSaniye: bekle }, { status: 429 })
      }
      const kod = kodUret()
      // invalidate any previous live codes for this link, then store the new one hashed
      await sb.from('mali_portal_otp').update({ kullanildi: true }).eq('token_hash', tokenHash).eq('kullanildi', false)
      await sb.from('mali_portal_otp').insert({
        musteri_id: pt.musteri_id, token_hash: tokenHash, kod_hash: kodHashle(kod),
        expires_at: new Date(Date.now() + OTP_GECERLILIK_DK * 60_000).toISOString(),
      })
      const gonderim = await portalOtpGonder(String(musteri!.email), kod)
      await denetimYaz(sb, req, pt.musteri_id, tokenHash, 'otp-gonder', gonderim.durum === 'gonderildi' ? 'gonderildi' : 'hatali')
      if (gonderim.durum === 'gonderildi') {
        return NextResponse.json({ success: true, message: 'Doğrulama kodu e-postanıza gönderildi. 10 dakika geçerlidir.' })
      }
      // mail not configured / failed — honest message; never leak the code
      return NextResponse.json({ error: 'E-posta gönderimi şu anda yapılamıyor. Lütfen müşavirinizin verdiği PIN ile giriş yapın veya müşavirinizle iletişime geçin.' }, { status: 503 })
    }

    if (action === 'dogrula') {
      const yontem = String(body?.yontem || '')
      const girilenKod = String(body?.kod || '').trim()
      if (!/^\d{6}$/.test(girilenKod)) return NextResponse.json({ error: '6 haneli kodu girin.' }, { status: 400 })

      let basarili = false
      if (yontem === 'pin') {
        basarili = pinVar && kodDogru(girilenKod, String(pinRow!.pin_hash))
      } else if (yontem === 'otp') {
        const { data: kodRow } = await sb.from('mali_portal_otp')
          .select('id,kod_hash,deneme,kullanildi,expires_at')
          .eq('token_hash', tokenHash).eq('kullanildi', false)
          .order('created_at', { ascending: false }).limit(1).maybeSingle()
        if (!kodRow) return NextResponse.json({ error: 'Geçerli kod yok. Lütfen yeni kod isteyin.' }, { status: 400 })
        if (new Date(kodRow.expires_at) < new Date()) {
          await denetimYaz(sb, req, pt.musteri_id, tokenHash, 'otp', 'suresi_dolmus')
          return NextResponse.json({ error: 'Kodun süresi doldu. Lütfen yeni kod isteyin.' }, { status: 400 })
        }
        if ((kodRow.deneme || 0) >= OTP_KOD_DENEME) {
          await sb.from('mali_portal_otp').update({ kullanildi: true }).eq('id', kodRow.id)
          return NextResponse.json({ error: 'Bu kod için çok fazla deneme yapıldı. Lütfen yeni kod isteyin.' }, { status: 400 })
        }
        basarili = kodDogru(girilenKod, String(kodRow.kod_hash))
        if (basarili) await sb.from('mali_portal_otp').update({ kullanildi: true }).eq('id', kodRow.id)
        else await sb.from('mali_portal_otp').update({ deneme: (kodRow.deneme || 0) + 1 }).eq('id', kodRow.id)
      } else {
        return NextResponse.json({ error: 'Geçersiz yöntem.' }, { status: 400 })
      }

      if (!basarili) {
        await denetimYaz(sb, req, pt.musteri_id, tokenHash, yontem, 'hatali')
        const yeni = await kilitDurumu(sb, tokenHash)
        return NextResponse.json({ error: 'Kod hatalı.', kilitli: yeni.kilitli, kalanSaniye: yeni.kalanSaniye }, { status: 401 })
      }

      await denetimYaz(sb, req, pt.musteri_id, tokenHash, yontem, 'basarili')
      const erisim = erisimTokenUret(pt.musteri_id, jti)
      const res = NextResponse.json({ success: true })
      res.cookies.set(ERISIM_COOKIE, erisim, {
        httpOnly: true, secure: true, sameSite: 'strict', path: '/', maxAge: ERISIM_SURE_SANIYE,
      })
      return res
    }

    return NextResponse.json({ error: 'Geçersiz işlem' }, { status: 400 })
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Hata' }, { status: 500 })
  }
}
