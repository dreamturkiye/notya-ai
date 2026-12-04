/**
 * Clicker / kayıt-intent lane + follow-up clock from Day 0 sent_at (not enroll).
 * 10/h is unchanged.
 */
import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { SahteVeritabani } from '../security/testing/sahteSupabase'
import { nurtureCalistir, sendCalistir, tikIsle } from './ajanlar'
import {
  KUYRUK_GUN0, KUYRUK_NIYET, KUYRUK_TAKIP,
  kuyrukAdayiSec, kuyrukOncelikPuan, niyetOncelikMi, sonrakiTakipIso, takipDueMs, takipGonderilebilirMi,
} from './kuyrukOncelik'
import { NIYET_HIZ_MS, NIYET_YUKSELT, SAATLIK_TAVAN } from './sabitler'
import { TOHUM_GUN0_A_GOVDE, TOHUM_GUN0_A_KONU, TOHUM_TAKIP_2_GOVDE, TOHUM_TAKIP_2_KONU } from './tohum'

process.env.PAZARLAMA_UNSUB_SECRET = 'pazarlama-unsub-secret-32ch'
process.env.RESEND_API_KEY = 're_test'
process.env.PAZARLAMA_RESEND_FROM = 'Notya <merhaba@notya.io>'

const id = () => randomUUID()
const GUN0 = '2026-12-01T10:00:00.000Z'
const SIMDI = '2026-12-04T15:00:00.000Z'
const SIMDI_MS = Date.parse(SIMDI)

describe('kuyrukOncelik — pure', () => {
  it('does not raise the hourly cap', () => {
    assert.equal(SAATLIK_TAVAN, 10)
    assert.equal(NIYET_HIZ_MS, 0)
  })
  it('click / intent ≥ 70 is the intent lane; follow-up beats Day 0', () => {
    assert.equal(niyetOncelikMi({ olay: 'clicked', intent: 0 }), true)
    assert.equal(niyetOncelikMi({ olay: 'opened', intent: 0 }), false)
    assert.equal(niyetOncelikMi({ olay: 'opened', intent: NIYET_YUKSELT }), true)
    assert.equal(kuyrukOncelikPuan({ sira: 1, niyet: false }), KUYRUK_GUN0)
    assert.equal(kuyrukOncelikPuan({ sira: 2, niyet: false }), KUYRUK_TAKIP)
    assert.equal(kuyrukOncelikPuan({ sira: 1, niyet: true }), KUYRUK_NIYET)
  })
  it('FU2 is due 48 h after Day 0 sent_at, not enroll; clickers skip the wait', () => {
    const gun0 = Date.parse(GUN0)
    assert.equal(takipDueMs(gun0, 48), gun0 + 48 * 3600_000)
    assert.equal(takipGonderilebilirMi({
      sira: 2, niyet: false, gun0SentMs: gun0, delayHours: 48, simdiMs: gun0 + 47 * 3600_000,
    }), false)
    assert.equal(takipGonderilebilirMi({
      sira: 2, niyet: false, gun0SentMs: gun0, delayHours: 48, simdiMs: gun0 + 48 * 3600_000,
    }), true)
    assert.equal(takipGonderilebilirMi({
      sira: 2, niyet: true, gun0SentMs: gun0, delayHours: 48, simdiMs: gun0 + 60_000,
    }), true)
    assert.equal(takipGonderilebilirMi({
      sira: 2, niyet: false, gun0SentMs: null, delayHours: 48, simdiMs: SIMDI_MS,
    }), false)
    assert.equal(sonrakiTakipIso(GUN0, 48), '2026-12-03T10:00:00.000Z')
  })
  it('picker: clicker FU2 before other FU2; due FU2 before older Day 0', () => {
    const stepGun0 = 's1'
    const stepFu = 's2'
    const siraByStep = new Map([[stepGun0, 1], [stepFu, 2]])
    const delayByStep = new Map([[stepGun0, 0], [stepFu, 48]])
    const gun0Id = 'c-gun0'
    const fuId = 'c-fu'
    const tikId = 'c-tik'
    const satirlar = [
      { id: 'q-gun0', contact_id: gun0Id, sequence_step_id: stepGun0, scheduled_at: '2026-11-30T03:34:00.000Z' },
      { id: 'q-fu', contact_id: fuId, sequence_step_id: stepFu, scheduled_at: '2026-12-02T10:00:00.000Z' },
      { id: 'q-tik', contact_id: tikId, sequence_step_id: stepFu, scheduled_at: '2026-12-04T14:00:00.000Z' },
    ]
    const gun0SentMs = new Map([
      [gun0Id, Date.parse('2026-11-30T03:34:00.000Z')],
      [fuId, Date.parse('2026-12-01T10:00:00.000Z')],
      [tikId, Date.parse('2026-12-01T10:00:00.000Z')],
    ])
    const tik = kuyrukAdayiSec(satirlar, {
      siraByStep, delayByStep, gun0SentMs, niyet: new Set([tikId]), simdiMs: SIMDI_MS,
    })
    assert.equal(tik?.id, 'q-tik')
    const fu = kuyrukAdayiSec(satirlar, {
      siraByStep, delayByStep, gun0SentMs, niyet: new Set(), simdiMs: SIMDI_MS,
    })
    assert.equal(fu?.id, 'q-fu')
  })
  it('premature FU2 (Day 0 not sent) is skipped; Day 0 sends instead', () => {
    const stepGun0 = 's1'
    const stepFu = 's2'
    const sec = kuyrukAdayiSec([
      { id: 'q-gun0', contact_id: 'c0', sequence_step_id: stepGun0, scheduled_at: '2026-11-30T03:34:00.000Z' },
      { id: 'q-fu', contact_id: 'c1', sequence_step_id: stepFu, scheduled_at: '2026-12-02T10:00:00.000Z' },
    ], {
      siraByStep: new Map([[stepGun0, 1], [stepFu, 2]]),
      delayByStep: new Map([[stepGun0, 0], [stepFu, 48]]),
      gun0SentMs: new Map(),
      niyet: new Set(),
      simdiMs: SIMDI_MS,
    })
    assert.equal(sec?.id, 'q-gun0')
  })
})

describe('send + nurture + click — Day 0 FIFO vs FU2', () => {
  let db: SahteVeritabani
  const seq = '11111111-1111-4111-8111-111111111111'
  const step1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
  const step2 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2'

  beforeEach(() => {
    db = new SahteVeritabani()
    db.ekle('pazarlama_sequences', { id: seq, slug: 'yuksek-7gun', ad: 'y', aktif: true })
    db.ekle('pazarlama_sequence_steps', {
      id: step1, sequence_id: seq, sira: 1, delay_hours: 0,
      subject_template: TOHUM_GUN0_A_KONU, body_template: TOHUM_GUN0_A_GOVDE,
      video_id: null, a_b_variant: 'A', kanal: 'email',
    })
    db.ekle('pazarlama_sequence_steps', {
      id: step2, sequence_id: seq, sira: 2, delay_hours: 48,
      subject_template: TOHUM_TAKIP_2_KONU, body_template: TOHUM_TAKIP_2_GOVDE,
      video_id: null, a_b_variant: 'A', kanal: 'email',
    })
    db.ekle('pazarlama_brand_voice', {
      slug: 'tr-pediatri', gonderen_adres: 'Notya · İstanbul', kvkk_footer: 'listeden',
      video_map: {}, forbidden_words: [], preferred_phrases: [], onay_durumu: 'taslak',
    })
    db.ekle('pazarlama_ayar', { anahtar: 'gonderim_acik', deger: true })
    db.ekle('pazarlama_ayar', { anahtar: 'warmup_started_at', deger: '2020-01-01T00:00:00.000Z' })
  })

  function kisi(opts: {
    email: string
    stepIndex: number
    nextAction: string | null
    intent?: number
    lastTouch?: string | null
  }) {
    const cid = id()
    db.ekle('pazarlama_contacts', {
      id: cid, email: opts.email, email_norm: opts.email, ad_soyad: 'Ali Yılmaz', unvan: 'Uzm. Dr.',
      uzmanlik: 'Pediatri', yan_dal: null, kurum: null, il: null, telefon: null, orcid: null,
      data_quality_score: 80, segment: 'yuksek', status: 'cold',
      owner_agent: null, last_touch: opts.lastTouch ?? null, next_action: opts.nextAction,
      intent_score: opts.intent ?? 0, demo_requested: false, trial_started: null, paid_at: null,
      unsubscribed_at: null, sequence_id: seq, sequence_step_index: opts.stepIndex, source: 'test',
      created_at: '2026-11-30T03:34:00.000Z', updated_at: '2026-11-30T03:34:00.000Z',
    })
    return cid
  }

  function kuyruk(opts: {
    cid: string
    stepId: string
    scheduledAt: string
    status?: string
    sentAt?: string | null
    subject?: string
  }) {
    const qid = id()
    db.ekle('pazarlama_send_queue', {
      id: qid, contact_id: opts.cid, sequence_step_id: opts.stepId,
      scheduled_at: opts.scheduledAt, status: opts.status || 'pending',
      subject: opts.subject || 'konu',
      body_html: '<p>Akıllı Meslektaşınız</p>',
      body_text: 'Akıllı Meslektaşınız Ayşe Kaya. Listeden çıkmak: https://x/unsub',
      video_id: null, a_b_variant: 'A', resend_id: opts.status === 'sent' ? 're_old' : null,
      skip_reason: null, created_at: opts.scheduledAt, sent_at: opts.sentAt ?? null,
    })
    return qid
  }

  function sb() {
    return db.istemci() as unknown as SupabaseClient
  }

  async function birGonder(simdiMs = SIMDI_MS) {
    let resend = 0
    const r = await sendCalistir(sb(), {
      simdiMs,
      fetchFn: (async () => {
        resend++
        return new Response(JSON.stringify({ id: `re_${resend}` }), { status: 200 })
      }) as typeof fetch,
    })
    return { r, resend }
  }

  it('pending FU2 (later scheduled_at) sends before remaining Day 0 from 30 Nov', async () => {
    const c0 = kisi({ email: 'gun0@ornek.tr', stepIndex: 1, nextAction: null })
    const c2 = kisi({
      email: 'fu@ornek.tr', stepIndex: 2, nextAction: null, lastTouch: GUN0,
    })
    const q0 = kuyruk({ cid: c0, stepId: step1, scheduledAt: '2026-11-30T03:34:00.000Z' })
    const q2 = kuyruk({
      cid: c2, stepId: step2, scheduledAt: '2026-12-02T10:00:00.000Z', subject: 'Kendiniz deneyin — 15 gün, kart yok',
    })
    kuyruk({ cid: c2, stepId: step1, scheduledAt: GUN0, status: 'sent', sentAt: GUN0 })
    const { r, resend } = await birGonder()
    assert.equal(resend, 1)
    assert.equal(r.gonderilen, 1)
    assert.equal(db.tablo('pazarlama_send_queue').find((q) => q.id === q2)?.status, 'sent')
    assert.equal(db.tablo('pazarlama_send_queue').find((q) => q.id === q0)?.status, 'pending')
  })

  it('nurture does not queue FU2 until 48 h after Day 0 sent_at', async () => {
    const sent = new Date(Date.now() - 12 * 3600_000).toISOString()
    const cid = kisi({
      email: 'erken@ornek.tr', stepIndex: 1, nextAction: new Date().toISOString(), lastTouch: sent,
    })
    kuyruk({ cid, stepId: step1, scheduledAt: sent, status: 'sent', sentAt: sent })
    const r = await nurtureCalistir(sb(), 10)
    assert.equal(r.kuyruk, 0)
    assert.equal(db.tablo('pazarlama_send_queue').filter((q) => q.sequence_step_id === step2).length, 0)
    const kisiSatir = db.tablo('pazarlama_contacts')[0]
    assert.equal(kisiSatir.next_action, sonrakiTakipIso(sent, 48))
  })

  it('nurture queues FU2 when Day 0 sent_at + 48 h has elapsed; next_action waits for send', async () => {
    const sent = '2026-12-01T10:00:00.000Z'
    const cid = kisi({
      email: 'due@ornek.tr', stepIndex: 1, nextAction: SIMDI, lastTouch: sent,
    })
    kuyruk({ cid, stepId: step1, scheduledAt: sent, status: 'sent', sentAt: sent })
    const r = await nurtureCalistir(sb(), 10)
    assert.equal(r.kuyruk, 1)
    const fu = db.tablo('pazarlama_send_queue').find((q) => q.sequence_step_id === step2)
    assert.ok(fu)
    assert.equal(fu?.status, 'pending')
    assert.equal(db.tablo('pazarlama_contacts')[0].sequence_step_index, 2)
    assert.equal(db.tablo('pazarlama_contacts')[0].next_action, null)
  })

  it('nurture does not enqueue FU2 when Day 0 is still unsent; clears stale next_action', async () => {
    kisi({ email: 'bekler@ornek.tr', stepIndex: 1, nextAction: SIMDI })
    kuyruk({
      cid: db.tablo('pazarlama_contacts')[0].id as string,
      stepId: step1,
      scheduledAt: '2026-11-30T03:34:00.000Z',
    })
    const r = await nurtureCalistir(sb(), 10)
    assert.equal(r.kuyruk, 0)
    assert.equal(db.tablo('pazarlama_send_queue').filter((q) => q.sequence_step_id === step2).length, 0)
    assert.equal(db.tablo('pazarlama_contacts')[0].next_action, null)
  })

  it('kayıt click enrolls FU2 immediately even before 48 h; next send tick prefers it', async () => {
    const sent = '2026-12-04T12:00:00.000Z'
    const cTik = kisi({ email: 'tik@ornek.tr', stepIndex: 1, nextAction: '2026-12-06T12:00:00.000Z', lastTouch: sent })
    const cGun0 = kisi({ email: 'kalan@ornek.tr', stepIndex: 1, nextAction: null })
    kuyruk({ cid: cTik, stepId: step1, scheduledAt: sent, status: 'sent', sentAt: sent })
    db.ekle('pazarlama_touch_history', {
      id: id(), contact_id: cTik, sequence_step_id: step1, event: 'sent',
      channel: 'email', subject: 'Veliler', video_id: null, a_b_variant: 'A',
      resend_id: 're_old', meta: {}, created_at: sent,
    })
    const q0 = kuyruk({ cid: cGun0, stepId: step1, scheduledAt: '2026-11-30T03:34:00.000Z' })
    const url = await tikIsle(sb(), cTik, 'kayit')
    assert.ok(url && url.includes('/kayit'))
    const fu = db.tablo('pazarlama_send_queue').find((q) => q.contact_id === cTik && q.sequence_step_id === step2)
    assert.ok(fu)
    assert.equal(fu?.status, 'pending')
    assert.equal(db.tablo('pazarlama_contacts').find((k) => k.id === cTik)?.sequence_step_index, 2)
    const { r } = await birGonder(Date.now())
    assert.equal(r.gonderilen, 1)
    assert.equal(db.tablo('pazarlama_send_queue').find((q) => q.id === fu?.id)?.status, 'sent')
    assert.equal(db.tablo('pazarlama_send_queue').find((q) => q.id === q0)?.status, 'pending')
  })

  it('after Day 0 send, next_action is sent_at + 48 h (not enroll)', async () => {
    const cid = kisi({ email: 'saat@ornek.tr', stepIndex: 1, nextAction: null })
    kuyruk({ cid, stepId: step1, scheduledAt: '2026-11-30T03:34:00.000Z' })
    const { r } = await birGonder(Date.parse('2026-12-04T15:00:00.000Z'))
    assert.equal(r.gonderilen, 1)
    const kisiSatir = db.tablo('pazarlama_contacts')[0]
    assert.equal(kisiSatir.next_action, '2026-12-06T15:00:00.000Z')
  })
})
