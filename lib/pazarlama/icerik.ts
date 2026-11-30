/**
 * PAZARLAMA-AJAN-01 — Content agent: personalize Turkish subject/body from step templates + video.
 * Optional Groq rewrite; template always used if the model is missing or fails the language lock.
 */
import { dilTemizMi } from './dil'
import { aboneBaglantisi, videoBaglantisi } from './jeton'
import { PAZARLAMA_DEMO_YOL, PAZARLAMA_KAYIT_YOL, SITE_KOKU, pazarlamaSayfaUrl } from './sabitler'
import type { AdimSablonu, IcerikTaslagi } from './tipler'

export type IcerikGirdi = {
  adim: AdimSablonu
  adSoyad: string | null
  unvan: string | null
  kurum: string | null
  il: string | null
  contactId: string
  videoUrlMap?: Record<string, string>
  kok?: string
  jetonAnahtari?: string
}

function adParca(adSoyad: string | null): string {
  const p = String(adSoyad || '').trim().split(/\s+/)
  return p[0] || 'Hekim'
}

function doldur(sablon: string, alan: Record<string, string>): string {
  return sablon.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, (_, k: string) => alan[k] ?? '')
}

const HTTPS_URL = /https:\/\/[A-Za-z0-9._~:/?#\[\]@!$&'()*+,;=%-]+/g

function htmlYap(metin: string): string {
  const kacis = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const baglanti = (kacisli: string) =>
    kacisli.replace(HTTPS_URL, (ham) => {
      const son = ham.match(/[.,;:!?)]+$/)
      const url = son ? ham.slice(0, -son[0].length) : ham
      const art = son ? son[0] : ''
      return `<a href="${url}">${url}</a>${art}`
    })
  const satirlar = metin.split('\n').map((s) => (s.trim() ? `<p>${baglanti(kacis(s))}</p>` : '<p></p>'))
  return `<div style="font-family:Georgia,serif;font-size:16px;line-height:1.5;color:#3b2e24">${satirlar.join('\n')}</div>`
}

export function icerikUret(g: IcerikGirdi): IcerikTaslagi {
  const kok = g.kok || SITE_KOKU
  const unsub = aboneBaglantisi(g.contactId, kok, g.jetonAnahtari) || '{{unsub}}'
  const videoId = g.adim.video_id
  const videoHedef = videoId ? (g.videoUrlMap?.[videoId] || `https://www.youtube.com/watch?v=${videoId}`) : ''
  const video = videoId ? (videoBaglantisi(g.contactId, videoId, kok, g.jetonAnahtari) || videoHedef) : ''
  const kurumSatiri = g.kurum ? `${g.kurum}${g.il ? ` · ${g.il}` : ''}\n\n` : (g.il ? `${g.il}\n\n` : '')
  const alan = {
    ad: adParca(g.adSoyad),
    ad_soyad: g.adSoyad || 'meslektaşım',
    unvan: g.unvan || 'Uzm. Dr.',
    kurum: g.kurum || '',
    il: g.il || '',
    kurum_satiri: kurumSatiri,
    video,
    demo: pazarlamaSayfaUrl(PAZARLAMA_DEMO_YOL, kok),
    kayit: pazarlamaSayfaUrl(PAZARLAMA_KAYIT_YOL, kok),
    unsub,
  }
  const subject = doldur(g.adim.subject_template, alan).replace(/\s+/g, ' ').trim()
  const bodyText = doldur(g.adim.body_template, alan).trim()
  return {
    subject,
    bodyText,
    bodyHtml: htmlYap(bodyText),
    videoId,
    variant: g.adim.a_b_variant,
  }
}

export async function icerikBelkiYenidenYaz(
  taslak: IcerikTaslagi,
  opts: { apiAnahtari?: string; fetchFn?: typeof fetch } = {},
): Promise<IcerikTaslagi> {
  const key = opts.apiAnahtari ?? process.env.GROQ_API_KEY
  if (!key) return taslak
  const f = opts.fetchFn ?? fetch
  try {
    const yanit = await f('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        temperature: 0.4,
        max_tokens: 700,
        messages: [
          {
            role: 'system',
            content:
              'Türkçe meslekî tanıtım e-postası yaz. yasakliEslesmeler listesindeki ifadeler yasak. Kullan: Akıllı Meslektaşınız, Ayşe Kaya, Muayene Notu. Konu ve gövdeyi JSON olarak {"subject","body"} döndür. Anlamı koru, kişiselleştir.',
          },
          { role: 'user', content: JSON.stringify({ subject: taslak.subject, body: taslak.bodyText }) },
        ],
      }),
      signal: AbortSignal.timeout(10_000),
      cache: 'no-store',
    })
    if (!yanit.ok) return taslak
    const j = (await yanit.json()) as { choices?: Array<{ message?: { content?: string } }> }
    const ham = j.choices?.[0]?.message?.content || ''
    const json = ham.match(/\{[\s\S]*\}/)
    if (!json) return taslak
    const o = JSON.parse(json[0]) as { subject?: string; body?: string }
    const subject = String(o.subject || taslak.subject)
    const bodyText = String(o.body || taslak.bodyText)
    if (!dilTemizMi(subject) || !dilTemizMi(bodyText)) return taslak
    return { ...taslak, subject, bodyText, bodyHtml: htmlYap(bodyText) }
  } catch {
    return taslak
  }
}
