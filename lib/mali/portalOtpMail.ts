/**
 * MALI-PORTAL-OTP-01 (2026-12-07) — sends the müşteri-portal one-time code to the CLIENT's own e-mail.
 *
 * Mirrors lib/kurucu/smtpGonder.ts's transport (Purelymail SMTP over implicit TLS, notya.io SPF/DKIM),
 * but here the recipient is the client on file, not Kaan's mailbox. Türkiye build only — the SMTP_PASS
 * lives on the notya-ai Vercel project. If SMTP_PASS is unset the send is a logged no-op (durum
 * 'sifre-yok') and the caller tells the user to use the PIN or ask the müşavir — the code is never
 * logged or returned to the client.
 *
 * The From address + display name match the internal sender so DKIM/SPF line up.
 */
import { SMTP_VARSAYILAN } from '@/lib/kurucu/smtpGonder'
import { BILDIRIM_ALICISI } from '@/lib/kurucu/denemeBildirimi'

export type OtpGonderimSonucu = { durum: 'gonderildi' | 'sifre-yok' | 'hata'; ayrinti?: string }

export async function portalOtpGonder(aliciEposta: string, kod: string): Promise<OtpGonderimSonucu> {
  const env = process.env
  const pass = env.SMTP_PASS
  if (!pass) return { durum: 'sifre-yok' }
  const host = (env.SMTP_HOST || SMTP_VARSAYILAN.host).trim()
  const port = Number(env.SMTP_PORT || SMTP_VARSAYILAN.port) || SMTP_VARSAYILAN.port
  const user = (env.SMTP_USER || SMTP_VARSAYILAN.user).trim()

  const konu = `Notya Mali portal giriş kodunuz: ${kod}`
  const metin = [
    'Mali müşavirlik portalınıza giriş için doğrulama kodunuz:',
    '',
    kod,
    '',
    `Bu kod ${10} dakika geçerlidir. Kodu kimseyle paylaşmayın.`,
    'Bu girişi siz başlatmadıysanız bu e-postayı yok sayabilirsiniz.',
  ].join('\n')
  const html = `<div style="font-family:system-ui,Segoe UI,sans-serif;max-width:440px;margin:0 auto;color:#0a1a2b">
    <p style="font-size:14px;color:#3e5a66">Mali müşavirlik portalınıza giriş için doğrulama kodunuz:</p>
    <p style="font-size:34px;font-weight:800;letter-spacing:8px;color:#0b1f33;background:#e7f0ee;border-radius:12px;padding:16px 0;text-align:center;margin:16px 0">${kod}</p>
    <p style="font-size:13px;color:#3e5a66">Bu kod <strong>10 dakika</strong> geçerlidir. Kodu kimseyle paylaşmayın.</p>
    <p style="font-size:12px;color:#8aa0a6">Bu girişi siz başlatmadıysanız bu e-postayı yok sayabilirsiniz.</p>
  </div>`

  let tasiyici: { sendMail: (p: unknown) => Promise<unknown>; close?: () => void } | null = null
  try {
    const { createTransport } = await import('nodemailer')
    tasiyici = createTransport({
      host, port, secure: port === 465,
      auth: { user, pass },
      connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 10_000,
      tls: { minVersion: 'TLSv1.2', servername: host },
    }) as unknown as { sendMail: (p: unknown) => Promise<unknown>; close?: () => void }
    await tasiyici.sendMail({
      from: { name: 'Notya Mali', address: BILDIRIM_ALICISI },
      to: aliciEposta,
      subject: konu,
      text: metin,
      html,
    })
    return { durum: 'gonderildi' }
  } catch (err) {
    const kodKlas = err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code) : ''
    return { durum: 'hata', ayrinti: [err instanceof Error ? err.name : 'smtp', kodKlas].filter(Boolean).join(' ') }
  } finally {
    try { tasiyici?.close?.() } catch { /* yok */ }
  }
}
