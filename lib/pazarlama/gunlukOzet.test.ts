/**
 * PAZARLAMA-POST-CLICK — daily effectiveness memo (counts only, 7:37am ET cron).
 */
import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { SahteVeritabani } from '../security/testing/sahteSupabase'
import { gunlukOzetTopla } from './gunlukOzet'

const id = () => randomUUID()
const now = new Date('2026-12-16T12:37:00.000Z')

describe('gunlukOzetTopla', () => {
  let db: SahteVeritabani
  beforeEach(() => { db = new SahteVeritabani() })

  it('counts unique sent/open/click, per-destination, trials, funnel click — no e-mail in the memo', async () => {
    const a = id()
    const b = id()
    db.ekle('pazarlama_contacts', {
      id: a, email: 'a@ornek.tr', email_norm: 'a@ornek.tr', status: 'trial',
      ad_soyad: 'Gizli', unvan: null, uzmanlik: null, yan_dal: null, kurum: null, il: null,
      telefon: null, orcid: null, data_quality_score: 50, segment: 'yuksek',
      owner_agent: null, last_touch: null, next_action: null, intent_score: 0,
      demo_requested: false, trial_started: now.toISOString(), paid_at: null, unsubscribed_at: null,
      sequence_id: null, sequence_step_index: 1, source: 'test',
      created_at: now.toISOString(), updated_at: now.toISOString(),
    })
    db.ekle('pazarlama_contacts', {
      id: b, email: 'b@ornek.tr', email_norm: 'b@ornek.tr', status: 'paid',
      ad_soyad: 'Gizli', unvan: null, uzmanlik: null, yan_dal: null, kurum: null, il: null,
      telefon: null, orcid: null, data_quality_score: 50, segment: 'standart',
      owner_agent: null, last_touch: null, next_action: null, intent_score: 0,
      demo_requested: false, trial_started: null, paid_at: now.toISOString(), unsubscribed_at: null,
      sequence_id: null, sequence_step_index: 1, source: 'test',
      created_at: now.toISOString(), updated_at: now.toISOString(),
    })
    const t = now.toISOString()
    db.ekle('pazarlama_touch_history', {
      id: id(), contact_id: a, event: 'sent', channel: 'email', subject: 'A',
      video_id: null, a_b_variant: 'A', resend_id: 're_a', meta: {}, created_at: t,
    })
    db.ekle('pazarlama_touch_history', {
      id: id(), contact_id: a, event: 'opened', channel: 'email', subject: 'A',
      video_id: null, a_b_variant: 'A', resend_id: 're_a', meta: {}, created_at: t,
    })
    db.ekle('pazarlama_touch_history', {
      id: id(), contact_id: a, event: 'clicked', channel: 'email', subject: 'A',
      video_id: null, a_b_variant: 'A', resend_id: 're_a', meta: { hedef: 'demo' }, created_at: t,
    })
    db.ekle('pazarlama_touch_history', {
      id: id(), contact_id: b, event: 'sent', channel: 'email', subject: 'B',
      video_id: null, a_b_variant: 'B', resend_id: 're_b', meta: {}, created_at: t,
    })
    db.ekle('pazarlama_funnel_events', {
      id: id(), contact_id: a, adim: 'click', kaynak: 'demo', created_at: t,
    })
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const o = await gunlukOzetTopla(sb, { now })
    assert.equal(o.omur.sent, 2)
    assert.equal(o.omur.uniqueSent, 2)
    assert.equal(o.omur.uniqueOpened, 1)
    assert.equal(o.omur.uniqueClicked, 1)
    assert.equal(o.omur.openPct, 50)
    assert.equal(o.omur.clickPct, 50)
    assert.equal(o.omur.hedefler.demo.tik, 1)
    assert.equal(o.omur.hedefler.demo.unique, 1)
    assert.equal(o.omur.trials, 1)
    assert.equal(o.omur.paid, 1)
    assert.equal(o.omur.funnel.click, 1)
    const json = JSON.stringify(o)
    assert.doesNotMatch(json, /@ornek\.tr/)
    assert.doesNotMatch(json, /Gizli/)
  })
})

describe('vercel cron 7:37am ET', () => {
  it('schedules /api/pazarlama/gunluk-ozet at 37 12 * * * (winter ET = UTC−5)', () => {
    const v = JSON.parse(readFileSync('vercel.json', 'utf8')) as { crons: Array<{ path: string; schedule: string }> }
    const c = v.crons.find((x) => x.path === '/api/pazarlama/gunluk-ozet')
    assert.ok(c)
    assert.equal(c?.schedule, '37 12 * * *')
    assert.ok(v.crons.some((x) => x.path === '/api/pazarlama/send' && x.schedule === '*/6 * * * *'))
  })
})
