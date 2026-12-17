/**
 * PAZARLAMA-AJAN-01 — Resend send with List-Unsubscribe + one-click header. Dedicated outreach sender.
 */
import { RESEND_URL, VARSAYILAN_GONDEREN, VARSAYILAN_YANIT } from './sabitler'

export function gonderenAdresi(ham: string | undefined): string {
  const s = String(ham || '').trim()
  const yalin = /^[a-z0-9._%+-]+@(outreach\.|mail\.)?notya\.io$/i
  const adli = /^[^<>@\r\n]{1,60}<[a-z0-9._%+-]+@(outreach\.|mail\.)?notya\.io>$/i
  return yalin.test(s) || adli.test(s) ? s : VARSAYILAN_GONDEREN
}

/** Reply-To must be a notya.io / notya.ai box. Default is drhanmamur@notya.io (header only — not From / MAIL FROM). */
export function yanitAdresi(ham: string | undefined): string {
  const s = String(ham || '').trim()
  const yalin = /^[a-z0-9._%+-]+@(notya\.io|notya\.ai)$/i
  const adli = /^[^<>@\r\n]{1,60}<[a-z0-9._%+-]+@(notya\.io|notya\.ai)>$/i
  return yalin.test(s) || adli.test(s) ? s : VARSAYILAN_YANIT
}

export type GonderimIstek = {
  to: string
  subject: string
  html: string
  text: string
  unsubUrl: string
  idempotencyKey: string
}

export type GonderimSonucu = { tamam: true; id: string | null } | { tamam: false; durum: number; neden: string }

export function resendGovdesi(i: GonderimIstek, gonderen?: string, yanit?: string): Record<string, unknown> {
  return {
    from: gonderenAdresi(gonderen ?? process.env.PAZARLAMA_RESEND_FROM),
    to: [i.to],
    reply_to: yanitAdresi(yanit ?? process.env.PAZARLAMA_REPLY_TO),
    subject: i.subject,
    html: i.html,
    text: i.text,
    tags: [{ name: 'kanal', value: 'pazarlama' }],
    headers: {
      'List-Unsubscribe': `<${i.unsubUrl}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  }
}

export async function pazarlamaEpostasiGonder(
  i: GonderimIstek,
  ayar: { apiAnahtari: string; gonderen?: string; fetchFn?: typeof fetch },
): Promise<GonderimSonucu> {
  const f = ayar.fetchFn ?? fetch
  let yanit: Response
  try {
    yanit = await f(RESEND_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${ayar.apiAnahtari}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': i.idempotencyKey.slice(0, 256),
      },
      body: JSON.stringify(resendGovdesi(i, ayar.gonderen, process.env.PAZARLAMA_REPLY_TO)),
      signal: AbortSignal.timeout(10_000),
      cache: 'no-store',
    })
  } catch (err) {
    return { tamam: false, durum: 0, neden: err instanceof Error ? err.name : 'ag' }
  }
  if (!yanit.ok) {
    const ozet = (await yanit.text().catch(() => '')).slice(0, 200)
    return { tamam: false, durum: yanit.status, neden: ozet }
  }
  const j = (await yanit.json().catch(() => ({}))) as { id?: string }
  return { tamam: true, id: typeof j.id === 'string' ? j.id : null }
}
