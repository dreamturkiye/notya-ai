/**
 * PAZARLAMA-AJAN-01 — founder dashboard aggregates from pazarlama_* + Resend webhook rows.
 * Counts only: no contact e-mail, name, or phone leaves this module.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { ayarOku, jsonbDogruMu, pazarlamaSayfaOku } from './depo'
import { hekimEslesmesiniOku, kampanyaZiyaretOku, type KampanyaZiyaret } from './donusum'
import { BOS_HUNI, huniOku, type HuniOzet } from './huni'
import { MAMUR_DEMO_VARSAYILAN } from './sabitler'
import type { IletisimDurumu } from './tipler'

export { kampanyaTrafikVarMi } from './ozetGorunum'

export function oran(a: number, b: number) {
  return b <= 0 ? 0 : Math.round((1000 * a) / b) / 10
}

async function sayEq(sb: SupabaseClient, tablo: string, kolon: string, deger: string | boolean) {
  const { count } = await sb.from(tablo).select('id', { count: 'exact', head: true }).eq(kolon, deger)
  return count ?? 0
}

async function sayTablo(sb: SupabaseClient, tablo: string) {
  const { count } = await sb.from(tablo).select('id', { count: 'exact', head: true })
  return count ?? 0
}

export type PazarlamaOlaySayilari = {
  sent: number
  opened: number
  clicked: number
  video_watched: number
  bounced: number
  unsubscribed: number
  complained: number
}

export type PazarlamaKisiHuni = {
  toplam: number
  sent: number
  opened: number
  clicked: number
  video: number
  demoIstenen: number
  replied: number
}

/** Kaan's five campaign-effectiveness tiles. Counts only — live tables, never estimates. */
export type PazarlamaEtki = {
  ziyaret: KampanyaZiyaret
  yanit: number
  mamurDemo: number
  deneme15: number
  abonelik: number
}

export type PazarlamaAbSatir = {
  ad: string
  varyant: string
  gonderilen: number
  acilan: number
  tiklanan: number
  oranAc: number
  oranTik: number
  kazanan: boolean | null
  olduruldu: boolean
}

export type PazarlamaOzet = {
  hun: { cold: number; opened: number; clicked: number; video: number; demo: number; trial: number; paid: number }
  /** Touch rows with event=sent. After 2026-11-30, Resend sent/delivered webhooks do not insert a second sent row for the same resend_id. */
  olay: PazarlamaOlaySayilari
  /** Unique contacts per event — the funnel a person walks once. */
  kisi: PazarlamaKisiHuni
  kesitler: {
    segment: Record<string, { gonderilen: number; acilan: number; tiklanan: number; oranAc: number; oranTik: number }>
    video: Record<string, { n: number }>
    konu: Array<{ subject: string; n: number; acilan: number }>
    adim: Array<{ step: string; n: number; acilan: number }>
  }
  ab: PazarlamaAbSatir[]
  niyet: { kova: Record<string, number>; ortalama: number }
  unsub: number
  bounce: number
  mamurKalan: number
  mamurToplam: number
  kuyrukBekleyen: number
  gonderimAcik: boolean
  etki: PazarlamaEtki
  /** First-party /kayit funnel (page view → focus → submit → error → success). */
  kayitHuni: HuniOzet
}

const BOS_OLAY: PazarlamaOlaySayilari = {
  sent: 0, opened: 0, clicked: 0, video_watched: 0, bounced: 0, unsubscribed: 0, complained: 0,
}

type Dokunus = {
  event: string
  subject: string | null
  video_id: string | null
  sequence_step_id: string | null
  contact_id: string
  a_b_variant: string | null
  resend_id: string | null
}

type AbKayit = {
  ad: string
  varyant: string
  gonderilen: number
  acilan: number
  tiklanan: number
  kazanan: boolean | null
  olduruldu: boolean
  step_id: string | null
}

function abAnahtar(ad: string, varyant: string) {
  return `${ad}::${varyant}`
}

/** True when the payload contains an e-mail address or a contact-identity key. Founder dashboards must stay counts-only. */
export function ozetKimlikTasiyorMu(o: unknown): boolean {
  const json = JSON.stringify(o)
  if (/"email"|"email_norm"|"ad_soyad"|"telefon"/.test(json)) return true
  return /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(json)
}

export async function ozetTopla(sb: SupabaseClient): Promise<PazarlamaOzet> {
  const [
    cold, trial, paid, unsub, bounce, toplamKisi, demoIstenen,
    opened, clicked, video, demo, kuyrukBekleyen,
    mamurHam, gonderimHam, kayitHuniHam,
  ] = await Promise.all([
    sayEq(sb, 'pazarlama_contacts', 'status', 'cold'),
    sayEq(sb, 'pazarlama_contacts', 'status', 'trial'),
    sayEq(sb, 'pazarlama_contacts', 'status', 'paid'),
    sayEq(sb, 'pazarlama_contacts', 'status', 'unsub'),
    sayEq(sb, 'pazarlama_contacts', 'status', 'bounced'),
    sayTablo(sb, 'pazarlama_contacts'),
    sayEq(sb, 'pazarlama_contacts', 'demo_requested', true),
    sayEq(sb, 'pazarlama_touch_history', 'event', 'opened'),
    sayEq(sb, 'pazarlama_touch_history', 'event', 'clicked'),
    sayEq(sb, 'pazarlama_touch_history', 'event', 'video_watched'),
    sayEq(sb, 'pazarlama_conversions', 'tur', 'demo'),
    sayEq(sb, 'pazarlama_send_queue', 'status', 'pending'),
    ayarOku(sb, 'mamur_demo_slots', MAMUR_DEMO_VARSAYILAN),
    ayarOku(sb, 'gonderim_acik', false),
    huniOku(sb),
  ])
  const mamurToplam = typeof mamurHam === 'number' ? mamurHam : Number(mamurHam) || MAMUR_DEMO_VARSAYILAN

  const [kisiId, dokunus, adimlar, abKayit, ziyaret] = await Promise.all([
    pazarlamaSayfaOku<{
      id: string
      segment: string
      intent_score: number
      email_norm: string
      email?: string | null
      status: IletisimDurumu
      demo_requested?: boolean
      trial_started?: string | null
      paid_at?: string | null
    }>(sb, 'pazarlama_contacts', 'id, segment, intent_score, email_norm, email, status, demo_requested, trial_started, paid_at'),
    pazarlamaSayfaOku<Dokunus>(sb, 'pazarlama_touch_history', 'event, subject, video_id, sequence_step_id, contact_id, a_b_variant, resend_id'),
    pazarlamaSayfaOku<{ id: string; sira: number }>(sb, 'pazarlama_sequence_steps', 'id, sira'),
    pazarlamaSayfaOku<AbKayit>(sb, 'pazarlama_ab_tests', 'ad, varyant, gonderilen, acilan, tiklanan, kazanan, olduruldu, step_id'),
    kampanyaZiyaretOku(sb),
  ])

  const adimAd = new Map<string, string>()
  for (const a of adimlar || []) adimAd.set(String((a as { id: string }).id), `adım ${(a as { sira: number }).sira}`)

  type KisiSatir = {
    id: string
    segment: string
    intent_score: number
    email_norm: string
    email?: string | null
    status: IletisimDurumu
    demo_requested?: boolean
    trial_started?: string | null
    paid_at?: string | null
  }
  const kisiSeg = new Map<string, string>()
  const kisiEslesme: { email_norm: string; email?: string | null; status: IletisimDurumu }[] = []
  const niyetKova: Record<string, number> = { '0-19': 0, '20-39': 0, '40-59': 0, '60-79': 0, '80-100': 0 }
  let niyetToplam = 0, niyetN = 0
  for (const k of kisiId || []) {
    const r = k as KisiSatir
    kisiSeg.set(r.id, r.segment)
    kisiEslesme.push({ email_norm: r.email_norm, email: r.email, status: r.status })
    niyetToplam += r.intent_score
    niyetN++
    const b = r.intent_score < 20 ? '0-19' : r.intent_score < 40 ? '20-39' : r.intent_score < 60 ? '40-59' : r.intent_score < 80 ? '60-79' : '80-100'
    niyetKova[b]++
  }
  const hekim = await hekimEslesmesiniOku(sb, kisiEslesme)

  const segment: PazarlamaOzet['kesitler']['segment'] = {}
  const videoMap: Record<string, { n: number }> = {}
  const konuMap = new Map<string, { n: number; acilan: number }>()
  const adimMap = new Map<string, { n: number; acilan: number }>()
  const olay: PazarlamaOlaySayilari = { ...BOS_OLAY }
  const kisiKumeleri: Record<keyof Omit<PazarlamaKisiHuni, 'toplam' | 'demoIstenen'>, Set<string>> = {
    sent: new Set(), opened: new Set(), clicked: new Set(), video: new Set(), replied: new Set(),
  }
  const varyantByResend = new Map<string, string>()
  const stepByResend = new Map<string, string>()

  const satirlar = (dokunus || []) as Dokunus[]
  for (const r of satirlar) {
    if (r.event === 'sent' && r.resend_id && r.a_b_variant) varyantByResend.set(r.resend_id, r.a_b_variant)
    if (r.event === 'sent' && r.resend_id && r.sequence_step_id) stepByResend.set(r.resend_id, r.sequence_step_id)
  }

  const abCanli = new Map<string, { gonderilen: Set<string>; acilan: Set<string>; tiklanan: Set<string> }>()
  const abEtiket = new Map<string, { ad: string; varyant: string }>()

  for (const r of (abKayit || []) as AbKayit[]) {
    const k = abAnahtar(r.ad, r.varyant)
    abEtiket.set(k, { ad: r.ad, varyant: r.varyant })
    if (!abCanli.has(k)) abCanli.set(k, { gonderilen: new Set(), acilan: new Set(), tiklanan: new Set() })
  }

  for (const r of satirlar) {
    if (r.event in olay) olay[r.event as keyof PazarlamaOlaySayilari]++
    if (r.event === 'sent') kisiKumeleri.sent.add(r.contact_id)
    if (r.event === 'opened') kisiKumeleri.opened.add(r.contact_id)
    if (r.event === 'clicked') kisiKumeleri.clicked.add(r.contact_id)
    if (r.event === 'video_watched') kisiKumeleri.video.add(r.contact_id)
    if (r.event === 'replied') kisiKumeleri.replied.add(r.contact_id)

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

    const varyant = r.a_b_variant || (r.resend_id ? varyantByResend.get(r.resend_id) : undefined) || null
    if (varyant) {
      const stepId = r.sequence_step_id || (r.resend_id ? stepByResend.get(r.resend_id) : undefined) || null
      let k: string | null = null
      for (const kayit of (abKayit || []) as AbKayit[]) {
        if (kayit.varyant === varyant && (!stepId || !kayit.step_id || kayit.step_id === stepId)) {
          k = abAnahtar(kayit.ad, kayit.varyant)
          break
        }
      }
      if (!k) {
        k = abAnahtar(stepId ? (adimAd.get(stepId) || 'step') : 'campaign', varyant)
        if (!abEtiket.has(k)) abEtiket.set(k, { ad: k.split('::')[0], varyant })
      }
      if (!abCanli.has(k)) abCanli.set(k, { gonderilen: new Set(), acilan: new Set(), tiklanan: new Set() })
      const hucre = abCanli.get(k)!
      if (r.event === 'sent') hucre.gonderilen.add(r.contact_id)
      if (r.event === 'opened') hucre.acilan.add(r.contact_id)
      if (r.event === 'clicked') hucre.tiklanan.add(r.contact_id)
    }
  }
  for (const s of Object.values(segment)) {
    s.oranAc = oran(s.acilan, s.gonderilen)
    s.oranTik = oran(s.tiklanan, s.gonderilen)
  }

  const abTablo = new Map<string, AbKayit>()
  for (const r of (abKayit || []) as AbKayit[]) abTablo.set(abAnahtar(r.ad, r.varyant), r)

  const ab: PazarlamaAbSatir[] = [...abEtiket.entries()].map(([k, et]) => {
    const kayit = abTablo.get(k)
    const canli = abCanli.get(k)
    const gonderilenSayi = canli && canli.gonderilen.size > 0 ? canli.gonderilen.size : (kayit?.gonderilen ?? 0)
    const acilanSayi = canli && canli.acilan.size > 0 ? canli.acilan.size : (kayit?.acilan ?? 0)
    const tiklananSayi = canli && canli.tiklanan.size > 0 ? canli.tiklanan.size : (kayit?.tiklanan ?? 0)
    return {
      ad: et.ad,
      varyant: et.varyant,
      gonderilen: gonderilenSayi,
      acilan: acilanSayi,
      tiklanan: tiklananSayi,
      oranAc: oran(acilanSayi, gonderilenSayi),
      oranTik: oran(tiklananSayi, gonderilenSayi),
      kazanan: kayit?.kazanan ?? null,
      olduruldu: kayit?.olduruldu ?? false,
    }
  }).sort((a, b) => a.ad.localeCompare(b.ad) || a.varyant.localeCompare(b.varyant))

  return {
    hun: { cold, opened, clicked, video, demo, trial, paid },
    olay,
    kisi: {
      toplam: toplamKisi,
      sent: kisiKumeleri.sent.size,
      opened: kisiKumeleri.opened.size,
      clicked: kisiKumeleri.clicked.size,
      video: kisiKumeleri.video.size,
      demoIstenen,
      replied: kisiKumeleri.replied.size,
    },
    etki: {
      ziyaret,
      yanit: kisiKumeleri.replied.size,
      mamurDemo: Math.max(demo, demoIstenen),
      deneme15: hekim.trial,
      abonelik: hekim.paid,
    },
    kesitler: {
      segment,
      video: videoMap,
      konu: [...konuMap.entries()].map(([subject, v]) => ({ subject, ...v })).sort((a, b) => b.n - a.n).slice(0, 20),
      adim: [...adimMap.entries()].map(([step, v]) => ({ step, ...v })).sort((a, b) => b.n - a.n),
    },
    ab,
    niyet: { kova: niyetKova, ortalama: niyetN ? Math.round((10 * niyetToplam) / niyetN) / 10 : 0 },
    unsub,
    bounce,
    mamurKalan: Math.max(0, mamurToplam - demo),
    mamurToplam,
    kuyrukBekleyen,
    gonderimAcik: jsonbDogruMu(gonderimHam),
    kayitHuni: kayitHuniHam || { ...BOS_HUNI },
  }
}
