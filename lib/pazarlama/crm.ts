/**
 * PAZARLAMA-AJAN-01 — founder CRM reads/writes on pazarlama_* (contacts, sequences, events, unsub).
 * Founder session only. List e-mails never go to /kurucu — that route stays on ozet counts.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { unsubUygula } from './ajanlar'
import { donusumYaz, yanitIsle } from './donusum'
import type { IletisimDurumu, PazarlamaKisi, Segment } from './tipler'

export const CRM_SAYFA = 50
export const CRM_OLAY_TAVAN = 80

export type CrmKisiOzet = {
  id: string
  email: string
  ad_soyad: string | null
  unvan: string | null
  kurum: string | null
  il: string | null
  segment: Segment
  status: IletisimDurumu
  intent_score: number
  sequence_step_index: number
  last_touch: string | null
  next_action: string | null
  demo_requested: boolean
  trial_started: string | null
  paid_at: string | null
  unsubscribed_at: string | null
}

export type CrmOlay = {
  id: string
  contact_id: string
  email: string | null
  event: string
  channel: string
  subject: string | null
  a_b_variant: string | null
  created_at: string
}

export type CrmDiziAdim = {
  id: string
  sira: number
  delay_hours: number
  subject_template: string
  a_b_variant: string | null
  video_id: string | null
  kanal: string
}

export type CrmDizi = {
  id: string
  slug: string
  ad: string
  aciklama: string | null
  aktif: boolean
  adimlar: CrmDiziAdim[]
}

function kisiOzet(k: PazarlamaKisi): CrmKisiOzet {
  return {
    id: k.id,
    email: k.email,
    ad_soyad: k.ad_soyad,
    unvan: k.unvan,
    kurum: k.kurum,
    il: k.il,
    segment: k.segment,
    status: k.status,
    intent_score: k.intent_score,
    sequence_step_index: k.sequence_step_index,
    last_touch: k.last_touch,
    next_action: k.next_action,
    demo_requested: k.demo_requested,
    trial_started: k.trial_started,
    paid_at: k.paid_at,
    unsubscribed_at: k.unsubscribed_at,
  }
}

export async function crmKisileriListele(
  sb: SupabaseClient,
  opts: { q?: string; status?: string; segment?: string; sayfa?: number } = {},
): Promise<{ kisiler: CrmKisiOzet[]; toplam: number; sayfa: number }> {
  const sayfa = Math.max(1, Math.floor(opts.sayfa || 1))
  const bas = (sayfa - 1) * CRM_SAYFA
  let q = sb.from('pazarlama_contacts').select('*', { count: 'exact' })
  if (opts.status) q = q.eq('status', opts.status)
  if (opts.segment) q = q.eq('segment', opts.segment)
  const arama = String(opts.q || '').trim().slice(0, 120)
  if (arama) q = q.ilike('email_norm', `%${arama.toLowerCase()}%`)
  const { data, count } = await q.order('updated_at', { ascending: false }).range(bas, bas + CRM_SAYFA - 1)
  return {
    kisiler: ((data || []) as PazarlamaKisi[]).map(kisiOzet),
    toplam: count ?? ((data || []).length),
    sayfa,
  }
}

export async function crmKisiGetir(sb: SupabaseClient, id: string): Promise<{
  kisi: CrmKisiOzet & { uzmanlik: string | null; telefon: string | null; source: string | null; sequence_id: string | null }
  olaylar: CrmOlay[]
  donusumler: { tur: string; kaynak: string | null; created_at: string }[]
  kuyruk: { id: string; status: string; subject: string | null; scheduled_at: string; a_b_variant: string | null }[]
} | null> {
  const { data } = await sb.from('pazarlama_contacts').select('*').eq('id', id).maybeSingle()
  const k = data as PazarlamaKisi | null
  if (!k) return null
  const [{ data: olaylar }, { data: donusumler }, { data: kuyruk }] = await Promise.all([
    sb.from('pazarlama_touch_history').select('id, contact_id, event, channel, subject, a_b_variant, created_at').eq('contact_id', id).order('created_at', { ascending: false }).limit(CRM_OLAY_TAVAN),
    sb.from('pazarlama_conversions').select('tur, kaynak, created_at').eq('contact_id', id).order('created_at', { ascending: false }).limit(20),
    sb.from('pazarlama_send_queue').select('id, status, subject, scheduled_at, a_b_variant').eq('contact_id', id).order('scheduled_at', { ascending: false }).limit(20),
  ])
  return {
    kisi: {
      ...kisiOzet(k),
      uzmanlik: k.uzmanlik,
      telefon: k.telefon,
      source: k.source,
      sequence_id: k.sequence_id,
    },
    olaylar: ((olaylar || []) as CrmOlay[]).map((o) => ({ ...o, email: k.email })),
    donusumler: (donusumler || []) as { tur: string; kaynak: string | null; created_at: string }[],
    kuyruk: (kuyruk || []) as { id: string; status: string; subject: string | null; scheduled_at: string; a_b_variant: string | null }[],
  }
}

export async function crmOlaylariListele(sb: SupabaseClient): Promise<CrmOlay[]> {
  const { data } = await sb
    .from('pazarlama_touch_history')
    .select('id, contact_id, event, channel, subject, a_b_variant, created_at')
    .order('created_at', { ascending: false })
    .limit(CRM_OLAY_TAVAN)
  const satirlar = (data || []) as Omit<CrmOlay, 'email'>[]
  const ids = [...new Set(satirlar.map((s) => s.contact_id))]
  const emailMap = new Map<string, string>()
  if (ids.length) {
    const { data: kisiler } = await sb.from('pazarlama_contacts').select('id, email').in('id', ids)
    for (const k of (kisiler || []) as { id: string; email: string }[]) emailMap.set(k.id, k.email)
  }
  return satirlar.map((s) => ({ ...s, email: emailMap.get(s.contact_id) || null }))
}

export async function crmDizileriListele(sb: SupabaseClient): Promise<CrmDizi[]> {
  const { data: diziler } = await sb.from('pazarlama_sequences').select('id, slug, ad, aciklama, aktif').order('slug', { ascending: true })
  const { data: adimlar } = await sb.from('pazarlama_sequence_steps').select('id, sequence_id, sira, delay_hours, subject_template, a_b_variant, video_id, kanal').order('sira', { ascending: true })
  const grup = new Map<string, CrmDiziAdim[]>()
  for (const a of (adimlar || []) as (CrmDiziAdim & { sequence_id: string })[]) {
    const liste = grup.get(a.sequence_id) || []
    liste.push({
      id: a.id,
      sira: a.sira,
      delay_hours: a.delay_hours,
      subject_template: a.subject_template,
      a_b_variant: a.a_b_variant,
      video_id: a.video_id,
      kanal: a.kanal,
    })
    grup.set(a.sequence_id, liste)
  }
  return ((diziler || []) as Omit<CrmDizi, 'adimlar'>[]).map((d) => ({ ...d, adimlar: grup.get(d.id) || [] }))
}

export type CrmIslem = 'unsub' | 'yanit' | 'demo'

export async function crmIslemUygula(
  sb: SupabaseClient,
  opts: { id: string; islem: CrmIslem; metin?: string },
): Promise<{ ok: boolean; neden?: string }> {
  if (opts.islem === 'unsub') {
    const ok = await unsubUygula(sb, opts.id)
    return ok ? { ok: true } : { ok: false, neden: 'kisi-yok' }
  }
  if (opts.islem === 'yanit') {
    const ok = await yanitIsle(sb, { contactId: opts.id, metin: opts.metin })
    return ok ? { ok: true } : { ok: false, neden: 'kisi-yok' }
  }
  if (opts.islem === 'demo') {
    const { data } = await sb.from('pazarlama_contacts').select('*').eq('id', opts.id).maybeSingle()
    const kisi = data as PazarlamaKisi | null
    if (!kisi) return { ok: false, neden: 'kisi-yok' }
    await donusumYaz(sb, { kisi, tur: 'demo', kaynak: 'crm:manuel' })
    return { ok: true }
  }
  return { ok: false, neden: 'islem' }
}
