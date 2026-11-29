/**
 * PAZARLAMA-AJAN-01 — compliance before every send: opt-out, forbidden words, one-click unsub, soft KVKK + CAN-SPAM.
 */
import { dilTemizMi, yasakliEslesmeler } from './dil'
import { pazarlamaJetonAnahtariVarMi } from './jeton'
import type { IletisimDurumu, UyumSonucu } from './tipler'

export type UyumGirdi = {
  status: IletisimDurumu
  unsubscribed_at?: string | null
  subject: string
  bodyText: string
  bodyHtml?: string
  unsubUrl?: string | null
  physicalAddress?: string | null
  jetonAnahtari?: string
}

export function uyumDenetle(g: UyumGirdi): UyumSonucu {
  const nedenler: string[] = []
  if (g.status === 'unsub' || g.unsubscribed_at) nedenler.push('unsub')
  if (g.status === 'bounced') nedenler.push('bounced')
  if (g.status === 'paid') nedenler.push('paid')
  const metin = `${g.subject}\n${g.bodyText}\n${g.bodyHtml || ''}`
  const yasak = yasakliEslesmeler(metin)
  if (yasak.length) nedenler.push(`dil:${yasak.join(',')}`)
  if (!dilTemizMi(metin)) {
    /* already recorded */
  }
  if (!g.unsubUrl) nedenler.push('unsub-yok')
  if (!pazarlamaJetonAnahtariVarMi(g.jetonAnahtari) && !g.unsubUrl) nedenler.push('jeton-yok')
  if (!String(g.physicalAddress || '').trim()) nedenler.push('adres-yok')
  const govde = `${g.bodyText}\n${g.bodyHtml || ''}`.toLocaleLowerCase('tr-TR')
  if (g.unsubUrl && !govde.includes('unsub') && !govde.includes('listeden') && !govde.includes(g.unsubUrl.toLocaleLowerCase('tr-TR'))) {
    nedenler.push('unsub-govdede-yok')
  }
  return nedenler.length ? { ok: false, nedenler } : { ok: true }
}
