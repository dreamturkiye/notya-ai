/**
 * PAZARLAMA-AJAN-01 — intent score + next-touch acceleration.
 * Click / video / reply → next_action now (next send cron slot). Complaint / bounce / unsub suppress.
 */
import { NIYET_HIZ_MS, NIYET_YUKSELT } from './sabitler'
import type { DokunusOlayi, NiyetSonucu } from './tipler'

export const NIYET_PUAN: Record<DokunusOlayi, number> = {
  sent: 0,
  opened: 8,
  clicked: 18,
  video_watched: 28,
  replied: 40,
  bounced: 0,
  unsubscribed: 0,
  complained: 0,
}

const HIZLANDIRAN: ReadonlySet<DokunusOlayi> = new Set(['clicked', 'video_watched', 'replied'])
const KIZGIN = [
  'dava', 'avukat', 'sikayet', 'şikayet', 'rahatsiz', 'rahatsız', 'spam', 'cikarin', 'çıkarın',
  'bela', 'iftira', ' savci', 'savcı',
]

export function kizginMi(metin: string): boolean {
  const t = String(metin || '').toLocaleLowerCase('tr-TR')
  return KIZGIN.some((k) => t.includes(k))
}

export function niyetUygula(opts: {
  mevcut: number
  olay: DokunusOlayi
  simdiMs: number
  sonrakiMs?: number | null
  yanitMetni?: string
}): NiyetSonucu {
  const puan = NIYET_PUAN[opts.olay] ?? 0
  const intent_score = Math.max(0, Math.min(100, opts.mevcut + puan))
  const hizlandir = HIZLANDIRAN.has(opts.olay)
  const tavan = opts.simdiMs + NIYET_HIZ_MS
  let sonrakiMs: number | null = opts.sonrakiMs ?? null
  if (hizlandir) {
    sonrakiMs = sonrakiMs == null ? tavan : Math.min(sonrakiMs, tavan)
  }
  const kizgin = opts.olay === 'replied' && kizginMi(opts.yanitMetni || '')
  const yukselt = intent_score >= NIYET_YUKSELT || kizgin || opts.olay === 'complained'
  const bastir =
    opts.olay === 'unsubscribed' || opts.olay === 'complained' ? 'unsub'
      : opts.olay === 'bounced' ? 'bounced'
        : null
  return { intent_score, hizlandir, sonrakiMs, yukselt, bastir }
}
