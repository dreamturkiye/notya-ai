/**
 * PAZARLAMA-AJAN-01 — pipeline agents. Each function is the agent; routes are thin wrappers.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { bastirmaKaydi, gonderilebilirMi } from './abone'
import { ajanYaz, ayarOku, diziSluglari, jsonbDogruMu, kisiEmail, kisiGetir, pazarlamaSayfaOku } from './depo'
import { gazKarari, saatPencerisi } from './gaz'
import { pazarlamaEpostasiGonder } from './gonder'
import { adimSec, icerikBelkiYenidenYaz, icerikUret } from './icerik'
import { izlemeOlayiCoz } from './izleme'
import { aboneBaglantisi, izlemeMetniniDamgala, unsubMetniniDamgala, videoBaglantisi, type TikHedef } from './jeton'
import { kizginMi, niyetUygula } from './niyet'
import { kisiListesiTemizle, type TemizKisi } from './parcala'
import { kuyrukAdayiSec, sonrakiTakipIso, type KuyrukSatir } from './kuyrukOncelik'
import { huniYaz } from './huni'
import { INGEST_TOPLU, MAMUR_DEMO_VARSAYILAN, NIYET_YUKSELT, PAZARLAMA_KAYIT_YOL, SAATLIK_TAVAN, SITE_KOKU, STANDART_DIZI, TIK_TAVANI, YUKSEK_DIZI, demoCalUrl, pazarlamaUtm } from './sabitler'
import { TOHUM_LINKEDIN_TASLAK, TOHUM_WHATSAPP_TASLAK } from './tohum'
import type { AdimSablonu, DokunusOlayi, PazarlamaKisi } from './tipler'
import { uyumDenetle } from './uyum'

function simdi() { return new Date().toISOString() }

function saatEkle(iso: string, saat: number) {
  return new Date(new Date(iso).getTime() + saat * 3600_000).toISOString()
}

export async function ingestCalistir(sb: SupabaseClient, satirlar: unknown[], kaynak = 'yukle'): Promise<{ alinan: number; hatalar: number; upsert: number }> {
  const { kisiler, hatalar } = kisiListesiTemizle(satirlar)
  const diziler = await diziSluglari(sb)
  const now = simdi()
  let upsert = 0
  const topLu = Math.max(1, Math.min(INGEST_TOPLU, 1000))
  for (let i = 0; i < kisiler.length; i += topLu) {
    const dilim = kisiler.slice(i, i + topLu).map((k) => ({
      ...k,
      sequence_id: (k.segment === 'yuksek' ? diziler[YUKSEK_DIZI] : diziler[STANDART_DIZI]) || null,
      source: kaynak,
      next_action: now,
      updated_at: now,
    }))
    const { error } = await sb.from('pazarlama_contacts').upsert(dilim, { onConflict: 'email_norm' })
    if (!error) {
      upsert += dilim.length
      continue
    }
    for (const row of dilim) {
      const { error: e2 } = await sb.from('pazarlama_contacts').upsert(row, { onConflict: 'email_norm' })
      if (!e2) upsert++
    }
  }
  await ajanYaz(sb, 'ingest', `ingest ${upsert}/${kisiler.length} (hata ${hatalar})`, { meta: { kaynak, hatalar } })
  return { alinan: kisiler.length, hatalar, upsert }
}

export async function segmentCalistir(sb: SupabaseClient): Promise<{ guncellenen: number }> {
  const data = (await pazarlamaSayfaOku<PazarlamaKisi>(sb, 'pazarlama_contacts', '*'))
    .filter((k) => k.status === 'cold' || k.status === 'trial')
  const diziler = await diziSluglari(sb)
  const { segmentSec, veriKalitesi } = await import('./parcala')
  let n = 0
  for (const ham of data) {
    const k = ham as PazarlamaKisi
    const score = veriKalitesi({
      email: k.email,
      ad_soyad: k.ad_soyad,
      unvan: k.unvan,
      uzmanlik: k.uzmanlik,
      kurum: k.kurum,
      il: k.il,
      telefon: k.telefon,
      orcid: k.orcid,
    })
    const segment = segmentSec(score, k.uzmanlik)
    const sequence_id = k.sequence_step_index > 0 ? k.sequence_id
      : (segment === 'yuksek' ? diziler[YUKSEK_DIZI] : diziler[STANDART_DIZI]) || k.sequence_id
    if (score === k.data_quality_score && segment === k.segment && sequence_id === k.sequence_id) continue
    await sb.from('pazarlama_contacts').update({
      data_quality_score: score,
      segment,
      sequence_id,
      updated_at: simdi(),
    }).eq('id', k.id)
    n++
  }
  await ajanYaz(sb, 'segment', `segment ${n} kişi`)
  return { guncellenen: n }
}

async function adimlar(sb: SupabaseClient, sequenceId: string): Promise<AdimSablonu[]> {
  const { data } = await sb.from('pazarlama_sequence_steps').select('*').eq('sequence_id', sequenceId).order('sira', { ascending: true })
  return (data || []) as AdimSablonu[]
}

async function oldurulenAdimlar(sb: SupabaseClient, stepIds: string[]): Promise<Set<string>> {
  if (!stepIds.length) return new Set()
  const { data } = await sb.from('pazarlama_ab_tests').select('step_id').in('step_id', stepIds).eq('olduruldu', true)
  return new Set((data || []).map((r) => String((r as { step_id: string }).step_id)).filter(Boolean))
}

async function siraAdimi(sb: SupabaseClient, liste: AdimSablonu[], sira: number, contactId: string): Promise<AdimSablonu | undefined> {
  const ids = liste.filter((a) => a.sira === sira).map((a) => a.id)
  return adimSec(liste, sira, contactId, await oldurulenAdimlar(sb, ids))
}

async function sesOku(sb: SupabaseClient) {
  const { data } = await sb.from('pazarlama_brand_voice').select('*').eq('slug', 'tr-pediatri').maybeSingle()
  const r = data as { video_map?: Record<string, string>; kvkk_footer?: string; gonderen_adres?: string } | null
  return {
    videoMap: r?.video_map || {},
    adres: r?.gonderen_adres || 'Notya · İstanbul, Türkiye (taslak)',
    footer: r?.kvkk_footer || '',
  }
}

type Ses = Awaited<ReturnType<typeof sesOku>>
type AdimHarita = { siraByStep: Map<string, number>; delayByStep: Map<string, number> }

async function adimHaritasi(sb: SupabaseClient): Promise<AdimHarita> {
  const { data } = await sb.from('pazarlama_sequence_steps').select('id, sira, delay_hours')
  const siraByStep = new Map<string, number>()
  const delayByStep = new Map<string, number>()
  for (const ham of data || []) {
    const r = ham as { id: string; sira: number; delay_hours: number }
    siraByStep.set(r.id, Number(r.sira) || 1)
    delayByStep.set(r.id, Number(r.delay_hours) || 0)
  }
  return { siraByStep, delayByStep }
}

async function gun0SentHaritasi(
  sb: SupabaseClient,
  ids: string[],
  siraByStep: Map<string, number>,
): Promise<Map<string, number>> {
  const map = new Map<string, number>()
  if (!ids.length) return map
  const { data } = await sb.from('pazarlama_send_queue')
    .select('contact_id, sent_at, sequence_step_id')
    .in('contact_id', ids)
    .eq('status', 'sent')
  for (const ham of data || []) {
    const r = ham as { contact_id: string; sent_at: string | null; sequence_step_id: string | null }
    const sira = r.sequence_step_id ? (siraByStep.get(r.sequence_step_id) ?? 0) : 0
    if (sira !== 1 || !r.sent_at) continue
    const ms = new Date(r.sent_at).getTime()
    if (!Number.isFinite(ms)) continue
    const once = map.get(r.contact_id)
    if (once == null || ms < once) map.set(r.contact_id, ms)
  }
  return map
}

async function niyetKumesi(sb: SupabaseClient, ids: string[]): Promise<Set<string>> {
  const set = new Set<string>()
  if (!ids.length) return set
  const { data: kisiler } = await sb.from('pazarlama_contacts').select('id, intent_score').in('id', ids)
  for (const ham of kisiler || []) {
    const k = ham as { id: string; intent_score: number }
    if (Number(k.intent_score) >= NIYET_YUKSELT) set.add(k.id)
  }
  const { data: olay } = await sb.from('pazarlama_touch_history')
    .select('contact_id')
    .in('contact_id', ids)
    .in('event', ['clicked', 'video_watched', 'replied'])
  for (const ham of olay || []) set.add(String((ham as { contact_id: string }).contact_id))
  return set
}

async function adimKuyruktaMi(sb: SupabaseClient, contactId: string, stepId: string): Promise<boolean> {
  const { data } = await sb.from('pazarlama_send_queue')
    .select('id')
    .eq('contact_id', contactId)
    .eq('sequence_step_id', stepId)
    .in('status', ['pending', 'sending', 'sent'])
    .limit(1)
  return !!(data && data.length)
}

async function kisiAdimKuyrugaAl(
  sb: SupabaseClient,
  k: PazarlamaKisi,
  adim: AdimSablonu,
  ses: Ses,
  now: string,
): Promise<'ok' | 'uyum' | 'var'> {
  if (await adimKuyruktaMi(sb, k.id, adim.id)) return 'var'
  const taslak0 = icerikUret({
    adim,
    adSoyad: k.ad_soyad,
    unvan: k.unvan,
    kurum: k.kurum,
    il: k.il,
    contactId: k.id,
    videoUrlMap: ses.videoMap,
    kampanya: adim.sira === 1 ? 'pediatri-gun0' : `pediatri-s${adim.sira}`,
  })
  const taslak = await icerikBelkiYenidenYaz(taslak0)
  const unsub = aboneBaglantisi(k.id)
  const uyum = uyumDenetle({
    status: k.status,
    unsubscribed_at: k.unsubscribed_at,
    subject: taslak.subject,
    bodyText: taslak.bodyText + '\n' + ses.footer,
    bodyHtml: taslak.bodyHtml,
    unsubUrl: unsub,
    physicalAddress: ses.adres,
  })
  if (!uyum.ok) {
    await ajanYaz(sb, 'compliance', `blok ${k.email_norm}`, { seviye: 'warn', contactId: k.id, meta: { nedenler: uyum.nedenler } })
    return 'uyum'
  }
  await sb.from('pazarlama_send_queue').insert({
    contact_id: k.id,
    sequence_step_id: adim.id,
    scheduled_at: now,
    status: 'pending',
    subject: taslak.subject,
    body_html: taslak.bodyHtml,
    body_text: taslak.bodyText + '\n\n' + ses.footer,
    video_id: taslak.videoId,
    a_b_variant: taslak.variant,
  })
  await sb.from('pazarlama_contacts').update({
    sequence_step_index: adim.sira,
    next_action: null,
    updated_at: now,
  }).eq('id', k.id)
  return 'ok'
}

/** Stale next_action was set at Day 0 enroll. Re-key off sent_at (or clear until Day 0 actually sends). */
async function takipSaatiOnar(sb: SupabaseClient, limit = 400): Promise<number> {
  const { data } = await sb.from('pazarlama_contacts')
    .select('id, sequence_id, sequence_step_index, next_action')
    .in('status', ['cold', 'trial'])
    .eq('sequence_step_index', 1)
    .not('next_action', 'is', null)
    .limit(limit)
  const kisiler = (data || []) as Array<Pick<PazarlamaKisi, 'id' | 'sequence_id'>>
  if (!kisiler.length) return 0
  const harita = await adimHaritasi(sb)
  const gun0 = await gun0SentHaritasi(sb, kisiler.map((k) => k.id), harita.siraByStep)
  const now = simdi()
  const diziAdim = new Map<string, AdimSablonu[]>()
  let n = 0
  for (const k of kisiler) {
    const sentMs = gun0.get(k.id)
    if (sentMs == null) {
      await sb.from('pazarlama_contacts').update({ next_action: null, updated_at: now }).eq('id', k.id)
      n++
      continue
    }
    if (!k.sequence_id) continue
    let liste = diziAdim.get(k.sequence_id)
    if (!liste) {
      liste = await adimlar(sb, k.sequence_id)
      diziAdim.set(k.sequence_id, liste)
    }
    const sonraki = liste.find((a) => a.sira === 2)
    const due = sonraki ? sonrakiTakipIso(new Date(sentMs).toISOString(), sonraki.delay_hours) : null
    await sb.from('pazarlama_contacts').update({ next_action: due, updated_at: now }).eq('id', k.id)
    n++
  }
  return n
}

async function niyetTakibiniKuyrugaAl(sb: SupabaseClient, contact: PazarlamaKisi): Promise<void> {
  if (!gonderilebilirMi(contact) || !contact.sequence_id) return
  const now = simdi()
  const { data: bekleyen } = await sb.from('pazarlama_send_queue')
    .select('id')
    .eq('contact_id', contact.id)
    .eq('status', 'pending')
    .limit(1)
  if (bekleyen && bekleyen.length) {
    await kuyrukHizlandir(sb, contact.id, now)
    return
  }
  if (contact.sequence_step_index < 1) return
  const harita = await adimHaritasi(sb)
  const gun0 = await gun0SentHaritasi(sb, [contact.id], harita.siraByStep)
  if (!gun0.has(contact.id)) return
  const liste = await adimlar(sb, contact.sequence_id)
  const adim = await siraAdimi(sb, liste, contact.sequence_step_index + 1, contact.id)
  if (!adim) return
  const ses = await sesOku(sb)
  await kisiAdimKuyrugaAl(sb, contact, adim, ses, now)
}

async function pendingKuyruk(
  sb: SupabaseClient,
  simdiIso: string,
  opts: { stepIds?: string[]; limit: number },
): Promise<KuyrukSatir[]> {
  let q = sb.from('pazarlama_send_queue')
    .select('*')
    .eq('status', 'pending')
    .lte('scheduled_at', simdiIso)
  if (opts.stepIds?.length) q = q.in('sequence_step_id', opts.stepIds)
  const { data } = await q.order('scheduled_at', { ascending: true }).limit(opts.limit)
  return (data || []) as KuyrukSatir[]
}

export async function nurtureCalistir(sb: SupabaseClient, limit = 40): Promise<{ kuyruk: number; atlanan: number }> {
  const now = simdi()
  const nowMs = Date.parse(now)
  const { data } = await sb.from('pazarlama_contacts')
    .select('*')
    .in('status', ['cold', 'trial'])
    .lte('next_action', now)
    .not('sequence_id', 'is', null)
    .order('next_action', { ascending: true })
    .limit(limit)
  const kisiler = (data || []) as PazarlamaKisi[]
  const harita = await adimHaritasi(sb)
  const gun0Map = await gun0SentHaritasi(sb, kisiler.map((k) => k.id), harita.siraByStep)
  const niyet = await niyetKumesi(sb, kisiler.map((k) => k.id))
  const ses = await sesOku(sb)
  let kuyruk = 0, atlanan = 0
  for (const k of kisiler) {
    if (!gonderilebilirMi(k)) { atlanan++; continue }
    const liste = await adimlar(sb, k.sequence_id!)
    const sira = k.sequence_step_index + 1
    const adim = await siraAdimi(sb, liste, sira, k.id)
    if (!adim) {
      await sb.from('pazarlama_contacts').update({ next_action: null, updated_at: now }).eq('id', k.id)
      atlanan++
      continue
    }
    if (adim.sira > 1) {
      const gun0Ms = gun0Map.get(k.id)
      if (gun0Ms == null) {
        await sb.from('pazarlama_contacts').update({ next_action: null, updated_at: now }).eq('id', k.id)
        atlanan++
        continue
      }
      const dueIso = sonrakiTakipIso(new Date(gun0Ms).toISOString(), adim.delay_hours)
      if (!niyet.has(k.id) && nowMs < Date.parse(dueIso)) {
        await sb.from('pazarlama_contacts').update({ next_action: dueIso, updated_at: now }).eq('id', k.id)
        atlanan++
        continue
      }
    }
    const sonuc = await kisiAdimKuyrugaAl(sb, k, adim, ses, now)
    if (sonuc === 'ok') { kuyruk++; continue }
    if (sonuc === 'uyum') {
      await sb.from('pazarlama_contacts').update({ next_action: saatEkle(now, 24), updated_at: now }).eq('id', k.id)
    }
    atlanan++
  }
  await ajanYaz(sb, 'nurture', `nurture kuyruk=${kuyruk} atlanan=${atlanan}`)
  return { kuyruk, atlanan }
}

/** Re-render from the live step template so a pending row queued on old copy picks up new HTML at send. */
async function kuyrukMetniniTazele(
  sb: SupabaseClient,
  q: { sequence_step_id: string | null; subject: string; body_html: string; body_text: string; video_id: string | null; a_b_variant: string | null },
  k: PazarlamaKisi,
  ses: { videoMap: Record<string, string>; footer: string },
): Promise<{ subject: string; bodyHtml: string; bodyText: string; videoId: string | null; variant: string | null }> {
  const yedek = {
    subject: q.subject,
    bodyHtml: q.body_html,
    bodyText: q.body_text,
    videoId: q.video_id,
    variant: q.a_b_variant,
  }
  if (!q.sequence_step_id) return yedek
  const { data } = await sb.from('pazarlama_sequence_steps').select('*').eq('id', q.sequence_step_id).maybeSingle()
  const adim = data as AdimSablonu | null
  if (!adim?.body_template) return yedek
  const taslak = icerikUret({
    adim,
    adSoyad: k.ad_soyad,
    unvan: k.unvan,
    kurum: k.kurum,
    il: k.il,
    contactId: k.id,
    videoUrlMap: ses.videoMap,
    kampanya: adim.sira === 1 ? 'pediatri-gun0' : `pediatri-s${adim.sira}`,
  })
  return {
    subject: taslak.subject,
    bodyHtml: taslak.bodyHtml,
    bodyText: taslak.bodyText + (ses.footer ? `\n\n${ses.footer}` : ''),
    videoId: taslak.videoId,
    variant: taslak.variant,
  }
}

export async function sendCalistir(
  sb: SupabaseClient,
  opts: { fetchFn?: typeof fetch; simdiMs?: number; rastgele?: () => number } = {},
): Promise<{ gonderilen: number; blok: number; neden?: string }> {
  await takipSaatiOnar(sb)
  const acik = await ayarOku(sb, 'gonderim_acik', false)
  const simdiMs = opts.simdiMs ?? Date.now()
  const { bas, gunBas } = saatPencerisi(simdiMs)
  const [{ count: sonSaat }, { count: bugun }, { data: son }] = await Promise.all([
    sb.from('pazarlama_touch_history').select('id', { count: 'exact', head: true }).eq('event', 'sent').gte('created_at', bas),
    sb.from('pazarlama_touch_history').select('id', { count: 'exact', head: true }).eq('event', 'sent').gte('created_at', gunBas),
    sb.from('pazarlama_touch_history').select('created_at').eq('event', 'sent').order('created_at', { ascending: false }).limit(1),
  ])
  const warmupIso = await ayarOku<string>(sb, 'warmup_started_at', new Date(simdiMs).toISOString())
  const warmupGunu = Math.max(1, Math.floor((simdiMs - new Date(warmupIso).getTime()) / 86400000) + 1)
  const dbTavan = Number(await ayarOku<number | string>(sb, 'saatlik_tavan', SAATLIK_TAVAN))
  const saatlikTavan = Math.min(SAATLIK_TAVAN, Number.isFinite(dbTavan) && dbTavan > 0 ? dbTavan : SAATLIK_TAVAN)
  const gaz = gazKarari({
    sonSaat: sonSaat ?? 0,
    bugun: bugun ?? 0,
    sonGonderimMs: son?.[0] ? new Date(String((son[0] as { created_at: string }).created_at)).getTime() : null,
    simdiMs,
    warmupGunu,
    saatlikTavan,
    tikTavani: Math.min(1, TIK_TAVANI),
    gonderimAcik: jsonbDogruMu(acik),
  }, opts.rastgele)
  if (!gaz.izin) {
    await ajanYaz(sb, 'send', `throttle ${gaz.neden}`, { seviye: 'info', meta: { neden: gaz.neden } })
    return { gonderilen: 0, blok: 0, neden: gaz.neden }
  }
  const anahtar = process.env.RESEND_API_KEY || ''
  // One live Resend call per tick. FU / clicker rows are picked ahead of remaining Day 0 FIFO.
  const simdiIso = new Date(simdiMs).toISOString()
  const harita = await adimHaritasi(sb)
  const fuIds = [...harita.siraByStep.entries()].filter(([, sira]) => sira >= 2).map(([sid]) => sid)
  const gun0Ids = [...harita.siraByStep.entries()].filter(([, sira]) => sira === 1).map(([sid]) => sid)
  const fu = fuIds.length ? await pendingKuyruk(sb, simdiIso, { stepIds: fuIds, limit: 40 }) : []
  const gun0 = gun0Ids.length
    ? await pendingKuyruk(sb, simdiIso, { stepIds: gun0Ids, limit: 10 })
    : (fu.length ? [] : await pendingKuyruk(sb, simdiIso, { limit: 10 }))
  const goruldu = new Set<string>()
  const adaylar: KuyrukSatir[] = []
  for (const s of [...fu, ...gun0]) {
    if (goruldu.has(s.id)) continue
    goruldu.add(s.id)
    adaylar.push(s)
  }
  const niyet = await niyetKumesi(sb, adaylar.map((a) => a.contact_id))
  const gun0Sent = await gun0SentHaritasi(sb, adaylar.map((a) => a.contact_id), harita.siraByStep)
  const secilen = kuyrukAdayiSec(adaylar, {
    siraByStep: harita.siraByStep,
    delayByStep: harita.delayByStep,
    gun0SentMs: gun0Sent,
    niyet,
    simdiMs,
  })
  const kuyruk = secilen ? adaylar.filter((a) => a.id === secilen.id).slice(0, Math.min(1, TIK_TAVANI)) : []
  let gonderilen = 0, blok = 0
  const ses = await sesOku(sb)
  for (const q of kuyruk) {
    const k = await kisiGetir(sb, q.contact_id)
    if (!k || !gonderilebilirMi(k)) {
      await sb.from('pazarlama_send_queue').update({ status: 'cancelled', skip_reason: 'bastirildi' }).eq('id', q.id)
      blok++
      continue
    }
    const taze = await kuyrukMetniniTazele(sb, q, k, ses)
    const unsub = aboneBaglantisi(k.id)
    const bodyHtml = izlemeMetniniDamgala(unsubMetniniDamgala(taze.bodyHtml, unsub || ''), { contactId: k.id, html: true })
    const bodyText = izlemeMetniniDamgala(unsubMetniniDamgala(taze.bodyText, unsub || ''), { contactId: k.id, html: false })
    const uyum = uyumDenetle({
      status: k.status,
      unsubscribed_at: k.unsubscribed_at,
      subject: taze.subject,
      bodyText,
      bodyHtml,
      unsubUrl: unsub,
      physicalAddress: ses.adres,
    })
    if (!uyum.ok || !unsub) {
      await sb.from('pazarlama_send_queue').update({ status: 'blocked', skip_reason: (uyum.ok ? 'unsub-yok' : uyum.nedenler.join(',')) }).eq('id', q.id)
      blok++
      continue
    }
    if (!anahtar) {
      await sb.from('pazarlama_send_queue').update({ status: 'blocked', skip_reason: 'resend-yok' }).eq('id', q.id)
      blok++
      continue
    }
    await sb.from('pazarlama_send_queue').update({ status: 'sending' }).eq('id', q.id).eq('status', 'pending')
    const sonuc = await pazarlamaEpostasiGonder({
      to: k.email,
      subject: taze.subject,
      html: bodyHtml,
      text: bodyText,
      unsubUrl: unsub,
      idempotencyKey: `pazarlama/${q.id}`,
    }, { apiAnahtari: anahtar, gonderen: process.env.PAZARLAMA_RESEND_FROM, fetchFn: opts.fetchFn })
    if (!sonuc.tamam) {
      await sb.from('pazarlama_send_queue').update({ status: 'pending', skip_reason: sonuc.neden }).eq('id', q.id)
      blok++
      continue
    }
    const ts = new Date(simdiMs).toISOString()
    // Persist the send-time /ac pixel and /tik wraps so CRM shows what Resend actually got.
    await sb.from('pazarlama_send_queue').update({
      status: 'sent', sent_at: ts, resend_id: sonuc.id,
      subject: taze.subject, body_html: bodyHtml, body_text: bodyText, video_id: taze.videoId,
    }).eq('id', q.id)
    await sb.from('pazarlama_touch_history').insert({
      contact_id: k.id,
      sequence_step_id: q.sequence_step_id,
      event: 'sent',
      channel: 'email',
      subject: taze.subject,
      video_id: taze.videoId,
      a_b_variant: taze.variant ?? q.a_b_variant,
      resend_id: sonuc.id,
    })
    const gonderilenSira = q.sequence_step_id ? (harita.siraByStep.get(q.sequence_step_id) ?? 1) : 1
    const gun0Ms = gonderilenSira === 1 ? simdiMs : (gun0Sent.get(k.id) ?? simdiMs)
    let nextIso: string | null = null
    if (k.sequence_id) {
      const liste = await adimlar(sb, k.sequence_id)
      const sonraki = liste.find((a) => a.sira > gonderilenSira)
      if (sonraki) nextIso = sonrakiTakipIso(new Date(gun0Ms).toISOString(), sonraki.delay_hours)
    }
    await sb.from('pazarlama_contacts').update({ last_touch: ts, next_action: nextIso, updated_at: ts }).eq('id', k.id)
    if (q.sequence_step_id) {
      const { data: ab } = await sb.from('pazarlama_ab_tests').select('id, gonderilen').eq('step_id', q.sequence_step_id).eq('varyant', q.a_b_variant || 'A').maybeSingle()
      if (ab) await sb.from('pazarlama_ab_tests').update({ gonderilen: Number((ab as { gonderilen: number }).gonderilen) + 1 }).eq('id', (ab as { id: string }).id)
    }
    gonderilen++
    break
  }
  await ajanYaz(sb, 'send', `send ${gonderilen} blok=${blok}`)
  return { gonderilen, blok }
}

async function kuyrukHizlandir(sb: SupabaseClient, contactId: string, sonrakiIso: string) {
  await sb.from('pazarlama_send_queue')
    .update({ scheduled_at: sonrakiIso })
    .eq('contact_id', contactId)
    .eq('status', 'pending')
    .gt('scheduled_at', sonrakiIso)
}

export async function intentUygulaOlay(
  sb: SupabaseClient,
  opts: { contact: PazarlamaKisi; olay: DokunusOlayi; yanitMetni?: string; videoId?: string | null; resendId?: string | null; subject?: string | null },
): Promise<{ intent: number; bastirildi: boolean; yukselt: boolean }> {
  const r = niyetUygula({
    mevcut: opts.contact.intent_score,
    olay: opts.olay,
    simdiMs: Date.now(),
    sonrakiMs: opts.contact.next_action ? new Date(opts.contact.next_action).getTime() : null,
    yanitMetni: opts.yanitMetni,
  })
  const patch: Record<string, unknown> = {
    intent_score: r.intent_score,
    updated_at: simdi(),
  }
  if (r.sonrakiMs != null) patch.next_action = new Date(r.sonrakiMs).toISOString()
  if (r.bastir) Object.assign(patch, bastirmaKaydi({ neden: r.bastir === 'bounced' ? 'bounced' : r.bastir === 'unsub' ? 'unsub' : 'complained' }))
  await sb.from('pazarlama_contacts').update(patch).eq('id', opts.contact.id)
  if (r.hizlandir && r.sonrakiMs != null) await kuyrukHizlandir(sb, opts.contact.id, new Date(r.sonrakiMs).toISOString())
  if (r.bastir) {
    await sb.from('pazarlama_send_queue').update({ status: 'cancelled', skip_reason: r.bastir }).eq('contact_id', opts.contact.id).eq('status', 'pending')
  } else if (r.hizlandir || r.intent_score >= NIYET_YUKSELT) {
    await niyetTakibiniKuyrugaAl(sb, { ...opts.contact, intent_score: r.intent_score, next_action: r.sonrakiMs != null ? new Date(r.sonrakiMs).toISOString() : opts.contact.next_action })
  }
  if (r.yukselt) await escalationCalistir(sb, opts.contact, r.bastir ? 'sikayet' : 'niyet', opts.yanitMetni)
  return { intent: r.intent_score, bastirildi: !!r.bastir, yukselt: r.yukselt }
}

type KuyrukBaglam = {
  contact_id: string
  subject: string | null
  video_id: string | null
  a_b_variant: string | null
  sequence_step_id: string | null
}

async function abSayacArtir(sb: SupabaseClient, stepId: string | null, varyant: string | null, olay: DokunusOlayi) {
  if (!stepId || !varyant || (olay !== 'opened' && olay !== 'clicked')) return
  const kolon = olay === 'opened' ? 'acilan' : 'tiklanan'
  const { data: ab } = await sb.from('pazarlama_ab_tests').select(`id, ${kolon}`).eq('step_id', stepId).eq('varyant', varyant).maybeSingle()
  if (!ab) return
  const n = Number((ab as Record<string, unknown>)[kolon]) || 0
  await sb.from('pazarlama_ab_tests').update({ [kolon]: n + 1, updated_at: simdi() }).eq('id', (ab as { id: string }).id)
}

export async function trackingIsle(sb: SupabaseClient, govde: string): Promise<{ islenen: number; yoksay: string | null }> {
  const c = izlemeOlayiCoz(govde)
  if ('tur' in c) return { islenen: 0, yoksay: c.neden }
  if (c.olay === 'sent' && c.resendId) {
    const { data: varOlan } = await sb.from('pazarlama_touch_history').select('id').eq('resend_id', c.resendId).eq('event', 'sent').limit(1)
    if (varOlan && varOlan.length) return { islenen: 0, yoksay: 'sent-var' }
  }
  let kisi: PazarlamaKisi | null = null
  let kuyruk: KuyrukBaglam | null = null
  if (c.resendId) {
    const { data } = await sb.from('pazarlama_send_queue').select('contact_id, subject, video_id, a_b_variant, sequence_step_id').eq('resend_id', c.resendId).maybeSingle()
    if (data) {
      kuyruk = data as KuyrukBaglam
      kisi = await kisiGetir(sb, String(kuyruk.contact_id))
    }
  }
  if (!kisi && c.email) kisi = await kisiEmail(sb, c.email.trim().toLowerCase())
  if (!kisi) return { islenen: 0, yoksay: 'kisi-yok' }
  let variant = kuyruk?.a_b_variant ?? null
  let stepId = kuyruk?.sequence_step_id ?? null
  let subject = kuyruk?.subject ?? null
  let videoId = kuyruk?.video_id ?? null
  if (!variant || !stepId) {
    let q = sb.from('pazarlama_touch_history').select('a_b_variant, sequence_step_id, subject, video_id').eq('contact_id', kisi.id).eq('event', 'sent')
    if (c.resendId) q = q.eq('resend_id', c.resendId)
    const { data: onceki } = await q.order('created_at', { ascending: false }).limit(1).maybeSingle()
    const o = onceki as { a_b_variant?: string | null; sequence_step_id?: string | null; subject?: string | null; video_id?: string | null } | null
    if (o) {
      variant = variant || o.a_b_variant || null
      stepId = stepId || o.sequence_step_id || null
      subject = subject || o.subject || null
      videoId = videoId || o.video_id || null
    }
  }
  await sb.from('pazarlama_touch_history').insert({
    contact_id: kisi.id,
    sequence_step_id: stepId,
    event: c.olay,
    channel: 'email',
    subject,
    video_id: videoId,
    a_b_variant: variant,
    resend_id: c.resendId,
    meta: { url: c.url, resend_type: c.resendTip },
  })
  await abSayacArtir(sb, stepId, variant, c.olay)
  await intentUygulaOlay(sb, { contact: kisi, olay: c.olay })
  await ajanYaz(sb, 'tracking', `${c.olay} ${kisi.email_norm}`, { contactId: kisi.id })
  return { islenen: 1, yoksay: null }
}

export async function videoIzlemeIsle(sb: SupabaseClient, contactId: string, videoId: string): Promise<string | null> {
  const kisi = await kisiGetir(sb, contactId)
  if (!kisi) return null
  await sb.from('pazarlama_touch_history').insert({
    contact_id: contactId,
    event: 'video_watched',
    channel: 'email',
    video_id: videoId,
  })
  await intentUygulaOlay(sb, { contact: kisi, olay: 'video_watched', videoId })
  const ses = await sesOku(sb)
  const hedef = ses.videoMap[videoId]
  if (hedef && /^https:\/\/(www\.)?youtube\.com\//.test(hedef)) return hedef
  return `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`
}

async function sonGonderim(sb: SupabaseClient, contactId: string): Promise<KuyrukBaglam & { resend_id: string | null } | null> {
  const { data } = await sb.from('pazarlama_touch_history')
    .select('a_b_variant, sequence_step_id, subject, video_id, resend_id')
    .eq('contact_id', contactId)
    .eq('event', 'sent')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  const o = data as {
    a_b_variant?: string | null; sequence_step_id?: string | null
    subject?: string | null; video_id?: string | null; resend_id?: string | null
  } | null
  if (!o) return null
  return {
    contact_id: contactId,
    subject: o.subject ?? null,
    video_id: o.video_id ?? null,
    a_b_variant: o.a_b_variant ?? null,
    sequence_step_id: o.sequence_step_id ?? null,
    resend_id: o.resend_id ?? null,
  }
}

/** First-party open pixel. HMAC is the gate; missing contact is a no-op. */
export async function acIsle(sb: SupabaseClient, contactId: string): Promise<boolean> {
  const kisi = await kisiGetir(sb, contactId)
  if (!kisi) return false
  const g = await sonGonderim(sb, contactId)
  await sb.from('pazarlama_touch_history').insert({
    contact_id: contactId,
    sequence_step_id: g?.sequence_step_id ?? null,
    event: 'opened',
    channel: 'email',
    subject: g?.subject ?? null,
    video_id: g?.video_id ?? null,
    a_b_variant: g?.a_b_variant ?? null,
    resend_id: g?.resend_id ?? null,
    meta: { kaynak: 'pazarlama-ac' },
  })
  await abSayacArtir(sb, g?.sequence_step_id ?? null, g?.a_b_variant ?? null, 'opened')
  await intentUygulaOlay(sb, { contact: kisi, olay: 'opened' })
  return true
}

/** Email for /kayit prefill. HMAC already proved hedef=kayit; returns nothing for a missing contact. */
export async function kayitEpostaOku(sb: SupabaseClient, contactId: string): Promise<string | null> {
  const kisi = await kisiGetir(sb, contactId)
  if (!kisi) return null
  const e = String(kisi.email || kisi.email_norm || '').trim()
  return e.includes('@') ? e : null
}

/**
 * First-party CTA click. Only demo | kayit | dene — never an open redirect.
 * demo → Gökhan's Cal.com 1:1. Leftover dene HMAC still decodes, but lands on /kayit
 * (prod /dene 404). meta.hedef keeps the original token so leftover dene stays a
 * distinct click metric. Also writes pazarlama_funnel_events adim=click.
 */
export async function tikIsle(sb: SupabaseClient, contactId: string, hedef: TikHedef): Promise<string | null> {
  const kisi = await kisiGetir(sb, contactId)
  if (!kisi) return null
  const g = await sonGonderim(sb, contactId)
  const url = hedef === 'demo'
    ? pazarlamaUtm(demoCalUrl(), { kampanya: 'pediatri-gun0', icerik: g?.a_b_variant })
    : pazarlamaUtm(`${SITE_KOKU}${PAZARLAMA_KAYIT_YOL}`, { kampanya: 'pediatri-gun0', icerik: g?.a_b_variant })
  await sb.from('pazarlama_touch_history').insert({
    contact_id: contactId,
    sequence_step_id: g?.sequence_step_id ?? null,
    event: 'clicked',
    channel: 'email',
    subject: g?.subject ?? null,
    video_id: g?.video_id ?? null,
    a_b_variant: g?.a_b_variant ?? null,
    resend_id: g?.resend_id ?? null,
    meta: { url, kaynak: 'pazarlama-tik', hedef },
  })
  await abSayacArtir(sb, g?.sequence_step_id ?? null, g?.a_b_variant ?? null, 'clicked')
  await intentUygulaOlay(sb, { contact: kisi, olay: 'clicked' })
  await huniYaz(sb, {
    adim: 'click',
    kaynak: hedef === 'demo' ? 'demo' : 'kayit',
    contactId,
    utmKampanya: 'pediatri-gun0',
    utmIcerik: g?.a_b_variant || undefined,
  })
  return url
}

export async function unsubUygula(sb: SupabaseClient, contactId: string): Promise<boolean> {
  const kisi = await kisiGetir(sb, contactId)
  if (!kisi) return false
  const kayit = bastirmaKaydi({ neden: 'unsub' })
  await sb.from('pazarlama_contacts').update(kayit).eq('id', contactId)
  await sb.from('pazarlama_send_queue').update({ status: 'cancelled', skip_reason: 'unsub' }).eq('contact_id', contactId).eq('status', 'pending')
  await sb.from('pazarlama_touch_history').insert({ contact_id: contactId, event: 'unsubscribed', channel: 'email' })
  await ajanYaz(sb, 'compliance', `unsub ${kisi.email_norm}`, { contactId })
  return true
}

export async function optimizerCalistir(sb: SupabaseClient): Promise<{ oldurulen: number; kazanan: number }> {
  const { data } = await sb.from('pazarlama_ab_tests').select('*').eq('olduruldu', false)
  let oldurulen = 0, kazanan = 0
  const grup = new Map<string, Array<Record<string, unknown>>>()
  for (const r of data || []) {
    const k = String((r as { ad: string }).ad)
    const arr = grup.get(k) || []
    arr.push(r as Record<string, unknown>)
    grup.set(k, arr)
  }
  for (const [, varyantlar] of grup) {
    if (varyantlar.length < 2) continue
    const ornek = varyantlar.map((v) => {
      const g = Number(v.gonderilen) || 0
      const a = Number(v.acilan) || 0
      return { v, g, oran: g >= 30 ? a / g : -1 }
    })
    if (ornek.some((o) => o.oran < 0)) continue
    const enIyi = ornek.reduce((a, b) => (b.oran > a.oran ? b : a))
    for (const o of ornek) {
      if (o.v.id === enIyi.v.id) {
        await sb.from('pazarlama_ab_tests').update({ kazanan: true, updated_at: simdi() }).eq('id', o.v.id)
        kazanan++
      } else if (enIyi.oran > 0 && o.oran * 2 < enIyi.oran && o.g >= 30) {
        await sb.from('pazarlama_ab_tests').update({ olduruldu: true, kazanan: false, updated_at: simdi() }).eq('id', o.v.id)
        oldurulen++
      }
    }
  }
  await ajanYaz(sb, 'optimizer', `optimizer oldurulen=${oldurulen} kazanan=${kazanan}`)
  return { oldurulen, kazanan }
}

export async function escalationCalistir(
  sb: SupabaseClient,
  kisi: Pick<PazarlamaKisi, 'id' | 'email' | 'ad_soyad' | 'telefon' | 'intent_score'>,
  neden: 'niyet' | 'sikayet' | 'yanit',
  yanitMetni?: string,
): Promise<{ whatsapp: string; linkedin: string }> {
  const whatsapp = TOHUM_WHATSAPP_TASLAK.replace('Hocam, merhaba', `Hocam ${kisi.ad_soyad || ''}, merhaba`.replace(/\s+/g, ' '))
  const linkedin = TOHUM_LINKEDIN_TASLAK
  await sb.from('pazarlama_contacts').update({ owner_agent: 'human', updated_at: simdi() }).eq('id', kisi.id)
  await ajanYaz(sb, 'escalation', `${neden} ${kisi.email}`, {
    seviye: 'escalation',
    contactId: kisi.id,
    meta: {
      intent: kisi.intent_score,
      telefon: kisi.telefon,
      whatsapp,
      linkedin,
      kizgin: yanitMetni ? kizginMi(yanitMetni) : false,
      kanal: kisi.intent_score >= 70 && kisi.telefon ? 'whatsapp-taslak' : 'human',
    },
  })
  return { whatsapp, linkedin }
}

export async function contentOnizleme(sb: SupabaseClient, contactId: string): Promise<{ subject: string; bodyText: string } | { hata: string }> {
  const k = await kisiGetir(sb, contactId)
  if (!k?.sequence_id) return { hata: 'kisi' }
  const liste = await adimlar(sb, k.sequence_id)
  const adim = (await siraAdimi(sb, liste, k.sequence_step_index + 1, k.id)) || liste[0]
  if (!adim) return { hata: 'adim' }
  const ses = await sesOku(sb)
  const t = icerikUret({
    adim, adSoyad: k.ad_soyad, unvan: k.unvan, kurum: k.kurum, il: k.il, contactId: k.id, videoUrlMap: ses.videoMap,
    kampanya: adim.sira === 1 ? 'pediatri-gun0' : `pediatri-s${adim.sira}`,
  })
  return { subject: t.subject, bodyText: t.bodyText }
}

export async function complianceOnizleme(sb: SupabaseClient, contactId: string) {
  const k = await kisiGetir(sb, contactId)
  if (!k) return { ok: false as const, nedenler: ['kisi-yok'] }
  const c = await contentOnizleme(sb, contactId)
  if ('hata' in c) return { ok: false as const, nedenler: [c.hata] }
  const ses = await sesOku(sb)
  return uyumDenetle({
    status: k.status,
    unsubscribed_at: k.unsubscribed_at,
    subject: c.subject,
    bodyText: c.bodyText,
    unsubUrl: aboneBaglantisi(k.id),
    physicalAddress: ses.adres,
  })
}

export { videoBaglantisi, MAMUR_DEMO_VARSAYILAN, type TemizKisi }
