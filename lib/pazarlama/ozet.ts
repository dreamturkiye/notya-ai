/**
 * PAZARLAMA-AJAN-01 — founder dashboard aggregates. No patient fields.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { ayarOku } from './depo'
import { MAMUR_DEMO_VARSAYILAN } from './sabitler'

function oran(a: number, b: number) {
  return b <= 0 ? 0 : Math.round((1000 * a) / b) / 10
}

async function sayEq(sb: SupabaseClient, tablo: string, kolon: string, deger: string) {
  const { count } = await sb.from(tablo).select('id', { count: 'exact', head: true }).eq(kolon, deger)
  return count ?? 0
}

export type PazarlamaOzet = {
  hun: { cold: number; opened: number; clicked: number; video: number; demo: number; trial: number; paid: number }
  kesitler: {
    segment: Record<string, { gonderilen: number; acilan: number; tiklanan: number; oranAc: number; oranTik: number }>
    video: Record<string, { n: number }>
    konu: Array<{ subject: string; n: number; acilan: number }>
    adim: Array<{ step: string; n: number; acilan: number }>
  }
  niyet: { kova: Record<string, number>; ortalama: number }
  unsub: number
  bounce: number
  mamurKalan: number
  mamurToplam: number
  kuyrukBekleyen: number
  gonderimAcik: boolean
}

export async function ozetTopla(sb: SupabaseClient): Promise<PazarlamaOzet> {
  const [
    cold, trial, paid, unsub, bounce,
    opened, clicked, video, demo, kuyrukBekleyen,
    mamurHam, gonderimHam,
  ] = await Promise.all([
    sayEq(sb, 'pazarlama_contacts', 'status', 'cold'),
    sayEq(sb, 'pazarlama_contacts', 'status', 'trial'),
    sayEq(sb, 'pazarlama_contacts', 'status', 'paid'),
    sayEq(sb, 'pazarlama_contacts', 'status', 'unsub'),
    sayEq(sb, 'pazarlama_contacts', 'status', 'bounced'),
    sayEq(sb, 'pazarlama_touch_history', 'event', 'opened'),
    sayEq(sb, 'pazarlama_touch_history', 'event', 'clicked'),
    sayEq(sb, 'pazarlama_touch_history', 'event', 'video_watched'),
    sayEq(sb, 'pazarlama_conversions', 'tur', 'demo'),
    sayEq(sb, 'pazarlama_send_queue', 'status', 'pending'),
    ayarOku(sb, 'mamur_demo_slots', MAMUR_DEMO_VARSAYILAN),
    ayarOku(sb, 'gonderim_acik', false),
  ])
  const mamurToplam = typeof mamurHam === 'number' ? mamurHam : Number(mamurHam) || MAMUR_DEMO_VARSAYILAN

  const { data: kisiId } = await sb.from('pazarlama_contacts').select('id, segment, intent_score')
  const { data: dokunus } = await sb.from('pazarlama_touch_history').select('event, subject, video_id, sequence_step_id, contact_id')
  const { data: adimlar } = await sb.from('pazarlama_sequence_steps').select('id, sira')

  const adimAd = new Map<string, string>()
  for (const a of adimlar || []) adimAd.set(String((a as { id: string }).id), `adım ${(a as { sira: number }).sira}`)

  const kisiSeg = new Map<string, string>()
  const niyetKova: Record<string, number> = { '0-19': 0, '20-39': 0, '40-59': 0, '60-79': 0, '80-100': 0 }
  let niyetToplam = 0, niyetN = 0
  for (const k of kisiId || []) {
    const r = k as { id: string; segment: string; intent_score: number }
    kisiSeg.set(r.id, r.segment)
    niyetToplam += r.intent_score
    niyetN++
    const b = r.intent_score < 20 ? '0-19' : r.intent_score < 40 ? '20-39' : r.intent_score < 60 ? '40-59' : r.intent_score < 80 ? '60-79' : '80-100'
    niyetKova[b]++
  }

  const segment: PazarlamaOzet['kesitler']['segment'] = {}
  const videoMap: Record<string, { n: number }> = {}
  const konuMap = new Map<string, { n: number; acilan: number }>()
  const adimMap = new Map<string, { n: number; acilan: number }>()

  for (const d of dokunus || []) {
    const r = d as { event: string; subject: string | null; video_id: string | null; sequence_step_id: string | null; contact_id: string }
    const seg = kisiSeg.get(r.contact_id) || 'standart'
    if (!segment[seg]) segment[seg] = { gonderilen: 0, acilan: 0, tiklanan: 0, oranAc: 0, oranTik: 0 }
    if (r.event === 'sent') segment[seg].gonderilen++
    if (r.event === 'opened') segment[seg].acilan++
    if (r.event === 'clicked') segment[seg].tiklanan++
    if (r.video_id && r.event === 'video_watched') videoMap[r.video_id] = { n: (videoMap[r.video_id]?.n || 0) + 1 }
    if (r.subject) {
      const k = konuMap.get(r.subject) || { n: 0, acilan: 0 }
      if (r.event === 'sent') k.n++
      if (r.event === 'opened') k.acilan++
      konuMap.set(r.subject, k)
    }
    if (r.sequence_step_id) {
      const ad = adimAd.get(r.sequence_step_id) || r.sequence_step_id
      const a = adimMap.get(ad) || { n: 0, acilan: 0 }
      if (r.event === 'sent') a.n++
      if (r.event === 'opened') a.acilan++
      adimMap.set(ad, a)
    }
  }
  for (const s of Object.values(segment)) {
    s.oranAc = oran(s.acilan, s.gonderilen)
    s.oranTik = oran(s.tiklanan, s.gonderilen)
  }

  return {
    hun: { cold, opened, clicked, video, demo, trial, paid },
    kesitler: {
      segment,
      video: videoMap,
      konu: [...konuMap.entries()].map(([subject, v]) => ({ subject, ...v })).sort((a, b) => b.n - a.n).slice(0, 20),
      adim: [...adimMap.entries()].map(([step, v]) => ({ step, ...v })).sort((a, b) => b.n - a.n),
    },
    niyet: { kova: niyetKova, ortalama: niyetN ? Math.round((10 * niyetToplam) / niyetN) / 10 : 0 },
    unsub,
    bounce,
    mamurKalan: Math.max(0, mamurToplam - demo),
    mamurToplam,
    kuyrukBekleyen,
    gonderimAcik: gonderimHam === true || gonderimHam === 'true',
  }
}
