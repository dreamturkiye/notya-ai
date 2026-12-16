/**
 * PAZARLAMA-AJAN-01 — isolated pediatrician-outreach types. Not patient / doctor-app records.
 */
export const ILETISIM_DURUMLARI = ['cold', 'trial', 'paid', 'unsub', 'bounced'] as const
export type IletisimDurumu = (typeof ILETISIM_DURUMLARI)[number]

export const SEGMENTLER = ['yuksek', 'standart', 'zayif'] as const
export type Segment = (typeof SEGMENTLER)[number]

export const DOKUNUS_OLAYLARI = [
  'sent', 'opened', 'clicked', 'replied', 'bounced', 'unsubscribed', 'video_watched', 'complained',
] as const
export type DokunusOlayi = (typeof DOKUNUS_OLAYLARI)[number]

export const KANALLAR = ['email', 'linkedin', 'whatsapp'] as const
export type Kanal = (typeof KANALLAR)[number]

export const KUYRUK_DURUMLARI = ['pending', 'sending', 'sent', 'blocked', 'cancelled'] as const
export type KuyrukDurumu = (typeof KUYRUK_DURUMLARI)[number]

export const DONUSUM_TURLERI = ['demo', 'trial', 'paid'] as const
export type DonusumTuru = (typeof DONUSUM_TURLERI)[number]

export const AJANLAR = [
  'ingest', 'segment', 'content', 'compliance', 'send', 'tracking', 'intent', 'nurture', 'optimizer', 'escalation', 'etkililik',
] as const
export type Ajan = (typeof AJANLAR)[number]

export type PazarlamaKisi = {
  id: string
  email: string
  email_norm: string
  ad_soyad: string | null
  unvan: string | null
  uzmanlik: string | null
  yan_dal: string | null
  kurum: string | null
  il: string | null
  telefon: string | null
  orcid: string | null
  data_quality_score: number
  segment: Segment
  status: IletisimDurumu
  owner_agent: string | null
  last_touch: string | null
  next_action: string | null
  intent_score: number
  demo_requested: boolean
  trial_started: string | null
  paid_at: string | null
  unsubscribed_at: string | null
  sequence_id: string | null
  sequence_step_index: number
  source: string | null
  created_at: string
  updated_at: string
}

export type HamKisi = {
  email?: unknown
  ad_soyad?: unknown
  ad?: unknown
  soyad?: unknown
  unvan?: unknown
  uzmanlik?: unknown
  yan_dal?: unknown
  kurum?: unknown
  il?: unknown
  telefon?: unknown
  orcid?: unknown
  [k: string]: unknown
}

export type AdimSablonu = {
  id: string
  sequence_id: string
  sira: number
  delay_hours: number
  subject_template: string
  body_template: string
  video_id: string | null
  a_b_variant: string | null
  kanal: Kanal
}

export type IcerikTaslagi = {
  subject: string
  bodyText: string
  bodyHtml: string
  videoId: string | null
  variant: string | null
}

export type UyumSonucu =
  | { ok: true }
  | { ok: false; nedenler: string[] }

export type GazKarari =
  | { izin: true; beklenenMs: number }
  | { izin: false; neden: string; sonraki: string }

export type NiyetSonucu = {
  intent_score: number
  hizlandir: boolean
  sonrakiMs: number | null
  yukselt: boolean
  bastir: 'unsub' | 'bounced' | null
}
