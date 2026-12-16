/**
 * PAZARLAMA-AJAN-01 — Content agent: personalize Turkish subject/body from step templates + video.
 * Optional Groq rewrite; template always used if the model is missing or fails the language lock.
 */
import { dilTemizMi } from './dil'
import { aboneBaglantisi, videoBaglantisi } from './jeton'
import { PAZARLAMA_KAYIT_YOL, SITE_KOKU, demoCalUrl, pazarlamaUtm } from './sabitler'
import type { AdimSablonu, IcerikTaslagi } from './tipler'

export const SELAMLAMA_YEDEK = 'Değerli Meslektaşım'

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
  kampanya?: string
}

function parcalar(adSoyad: string | null): string[] {
  return String(adSoyad || '').trim().split(/\s+/).filter(Boolean)
}

/** First token of `ad_soyad`. Empty when the contact has no name — never a fake "Hekim". */
export function adParca(adSoyad: string | null): string {
  return parcalar(adSoyad)[0] || ''
}

/**
 * Last token of `ad_soyad` when there are at least two parts.
 * Not a DB column — derived. A single token is treated as missing (could be ad or soyad).
 */
export function soyadParca(adSoyad: string | null): string {
  const p = parcalar(adSoyad)
  return p.length >= 2 ? p[p.length - 1] : ''
}

/** `Sayın Dr. {soyad}` when soyad is known; otherwise `Değerli Meslektaşım` (Turkish İ/ş). */
export function selamlamaYap(adSoyad: string | null): string {
  const soyad = soyadParca(adSoyad)
  return soyad ? `Sayın Dr. ${soyad}` : SELAMLAMA_YEDEK
}

function doldur(sablon: string, alan: Record<string, string>): string {
  return sablon.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, (_, k: string) => alan[k] ?? '')
}

/** If a template still says `Sayın Dr. {{soyad}}` and soyad was empty, never leave a blank Dr. */
export function bosSelamlamaOnar(metin: string): string {
  return metin
    .replace(/Sayın Dr\.\s*(?=[,\n]|$)/g, SELAMLAMA_YEDEK)
    .replace(/Sayın\s+(?=[,\n]|$)/g, SELAMLAMA_YEDEK)
    .replace(/Merhaba Dr\.\s*,/g, 'Merhaba Hocam,')
    .replace(/Merhaba Dr\.\s+(?=[,\n]|$)/g, 'Merhaba Hocam')
    .replace(/,\s*Dr\.\s*$/g, '')
}

const HTTPS_URL = /https:\/\/[A-Za-z0-9._~:/?#\[\]@!$&'()*+,;=%-]+/g

function htmlYap(metin: string): string {
  const kacis = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const baglanti = (hamSatir: string) => {
    let out = ''
    let last = 0
    for (const m of hamSatir.matchAll(HTTPS_URL)) {
      const ham = m[0]
      const idx = m.index ?? 0
      const son = ham.match(/[.,;:!?)]+$/)
      const url = son ? ham.slice(0, -son[0].length) : ham
      const art = son ? son[0] : ''
      out += kacis(hamSatir.slice(last, idx))
      out += `<a href="${kacis(url)}">${kacis(url)}</a>${kacis(art)}`
      last = idx + ham.length
    }
    return out + kacis(hamSatir.slice(last))
  }
  const satirlar = metin.split('\n').map((s) => (s.trim() ? `<p>${baglanti(s)}</p>` : '<p></p>'))
  return `<div style="font-family:Georgia,serif;font-size:16px;line-height:1.5;color:#3b2e24">${satirlar.join('\n')}</div>`
}

/** Stable 50/50 among same-`sira` A/B rows. Skips optimizer-killed step ids when any remain. */
export function adimSec<T extends { id: string; sira: number; a_b_variant: string | null }>(
  liste: T[],
  sira: number,
  contactId: string,
  oldurulenIds: ReadonlySet<string> = new Set(),
): T | undefined {
  const adaylar = liste
    .filter((a) => a.sira === sira)
    .slice()
    .sort((a, b) => String(a.a_b_variant || '').localeCompare(String(b.a_b_variant || '')))
  if (!adaylar.length) return undefined
  const acik = adaylar.filter((a) => !oldurulenIds.has(a.id))
  const havuz = acik.length ? acik : adaylar
  if (havuz.length === 1) return havuz[0]
  const hex = contactId.replace(/-/g, '').slice(-8)
  const n = Number.parseInt(hex, 16)
  return havuz[(Number.isFinite(n) ? n : 0) % havuz.length]
}

export function icerikUret(g: IcerikGirdi): IcerikTaslagi {
  const kok = g.kok || SITE_KOKU
  const unsub = aboneBaglantisi(g.contactId, kok, g.jetonAnahtari) || '{{unsub}}'
  const videoId = g.adim.video_id
  const videoHedef = videoId ? (g.videoUrlMap?.[videoId] || `https://www.youtube.com/watch?v=${videoId}`) : ''
  const video = videoId ? (videoBaglantisi(g.contactId, videoId, kok, g.jetonAnahtari) || videoHedef) : ''
  const kurumSatiri = g.kurum ? `${g.kurum}${g.il ? ` · ${g.il}` : ''}\n\n` : (g.il ? `${g.il}\n\n` : '')
  const soyad = soyadParca(g.adSoyad)
  const unvan = String(g.unvan || '').trim()
  const adSoyad = String(g.adSoyad || '').trim()
  const kampanya = g.kampanya || (g.adim.sira === 1 ? 'pediatri-gun0' : `pediatri-s${g.adim.sira}`)
  const utm = { kampanya, icerik: g.adim.a_b_variant }
  const demo = pazarlamaUtm(demoCalUrl(), utm)
  const kayit = pazarlamaUtm(`${kok}${PAZARLAMA_KAYIT_YOL}`, utm)
  /** Leftover {{dene}} in an un-migrated template must not emit a 404. */
  const dene = kayit
  const alan = {
    selamlama: selamlamaYap(g.adSoyad),
    ad: adParca(g.adSoyad),
    soyad,
    ad_soyad: adSoyad,
    unvan,
    kurum: g.kurum || '',
    il: g.il || '',
    kurum_satiri: kurumSatiri,
    video,
    demo,
    kayit,
    dene,
    unsub,
  }
  const subject = bosSelamlamaOnar(doldur(g.adim.subject_template, alan)).replace(/\s+/g, ' ').replace(/^[,–—\s]+/, '').trim()
  const bodyText = bosSelamlamaOnar(doldur(g.adim.body_template, alan)).replace(/[ \t]+\n/g, '\n').trim()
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
