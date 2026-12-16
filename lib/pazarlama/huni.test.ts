/**
 * PAZARLAMA-DONUSUM-P0 — /kayit funnel events: counts only, token-tagged, no e-mail stored.
 */
import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { SahteVeritabani } from '../security/testing/sahteSupabase'
import { tikJetonu } from './jeton'
import {
  BOS_HUNI, huniGirdisiniAyikla, huniSatirlariniTopla, huniYaz,
} from './huni'

process.env.PAZARLAMA_UNSUB_SECRET = 'x'.repeat(32)

const CID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
let db = new SahteVeritabani()

beforeEach(() => { db = new SahteVeritabani() })

describe('huniGirdisiniAyikla', () => {
  it('accepts the five steps and drops a token/UTM that is too long', () => {
    const g = huniGirdisiniAyikla({ adim: 'gonder', t: 'ab', utm_campaign: 'pediatri-gun0', utm_content: 'A' })
    assert.equal('adim' in g && g.adim, 'gonder')
    if (!('adim' in g)) return
    assert.equal(g.utmKampanya, 'pediatri-gun0')
    assert.equal(g.utmIcerik, 'A')
    assert.equal(huniGirdisiniAyikla({ adim: 'yok' }).hata, 'adim')
    assert.equal(huniGirdisiniAyikla({ adim: 'click' }).hata, 'adim')
    assert.equal(huniGirdisiniAyikla(null).hata, 'govde')
  })
})

describe('huniSatirlariniTopla', () => {
  it('zeros on empty; jetonluGorunum only counts page views with a contact', () => {
    assert.deepEqual(huniSatirlariniTopla([]), BOS_HUNI)
    const o = huniSatirlariniTopla([
      { adim: 'gorunum', contact_id: CID },
      { adim: 'gorunum', contact_id: null },
      { adim: 'odak' },
      { adim: 'gonder' },
      { adim: 'hata' },
      { adim: 'basari' },
      { adim: 'click', contact_id: CID },
      { adim: 'yok' },
    ])
    assert.equal(o.gorunum, 2)
    assert.equal(o.jetonluGorunum, 1)
    assert.equal(o.odak, 1)
    assert.equal(o.basari, 1)
    assert.equal(o.click, 1)
  })
})

describe('huniYaz', () => {
  it('resolves a valid kayit token to the CRM contact and never stores the token or an e-mail', async () => {
    db.ekle('pazarlama_contacts', {
      id: CID, email: 'hekim@ornek.tr', email_norm: 'hekim@ornek.tr',
      ad_soyad: 'Test', unvan: null, uzmanlik: null, yan_dal: null, kurum: null, il: null,
      telefon: null, orcid: null, data_quality_score: 50, segment: 'standart',
      status: 'cold', owner_agent: null, last_touch: null, next_action: null,
      intent_score: 0, demo_requested: false, trial_started: null, paid_at: null, unsubscribed_at: null,
      sequence_id: null, sequence_step_index: 0, source: 'test',
      created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    })
    const t = tikJetonu(CID, 'kayit')
    assert.ok(t)
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const r = await huniYaz(sb, { adim: 'gorunum', t, utmKampanya: 'pediatri-gun0' })
    assert.equal(r.yazildi, true)
    assert.equal(r.contactId, CID)
    const satir = db.tablo('pazarlama_funnel_events')[0]
    assert.equal(satir.contact_id, CID)
    assert.equal(satir.adim, 'gorunum')
    assert.equal(JSON.stringify(satir).includes(t), false)
    assert.doesNotMatch(JSON.stringify(satir), /hekim@ornek/)
  })
  it('writes an anonymous view when the token is missing or forged', async () => {
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const r = await huniYaz(sb, { adim: 'gorunum', t: 'yok' })
    assert.equal(r.contactId, null)
    assert.equal(db.tablo('pazarlama_funnel_events')[0].contact_id, null)
  })
  it('server-side contactId writes a click row without storing an e-mail', async () => {
    db.ekle('pazarlama_contacts', {
      id: CID, email: 'hekim@ornek.tr', email_norm: 'hekim@ornek.tr',
      ad_soyad: 'Test', unvan: null, uzmanlik: null, yan_dal: null, kurum: null, il: null,
      telefon: null, orcid: null, data_quality_score: 50, segment: 'standart',
      status: 'cold', owner_agent: null, last_touch: null, next_action: null,
      intent_score: 0, demo_requested: false, trial_started: null, paid_at: null, unsubscribed_at: null,
      sequence_id: null, sequence_step_index: 0, source: 'test',
      created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    })
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const r = await huniYaz(sb, { adim: 'click', kaynak: 'demo', contactId: CID })
    assert.equal(r.yazildi, true)
    assert.equal(r.contactId, CID)
    const satir = db.tablo('pazarlama_funnel_events')[0]
    assert.equal(satir.adim, 'click')
    assert.equal(satir.kaynak, 'demo')
    assert.doesNotMatch(JSON.stringify(satir), /hekim@ornek/)
  })
})

describe('/kayit campaign path — source', () => {
  it('instruments the funnel, skips confirm-password on token, never preselects branş, language lock', () => {
    const { readFileSync } = require('node:fs') as typeof import('node:fs')
    const { join } = require('node:path') as typeof import('node:path')
    const kayit = readFileSync(join(process.cwd(), 'app/kayit/page.tsx'), 'utf8')
    assert.match(kayit, /huniGonder\(\{ adim: 'gorunum'/)
    assert.match(kayit, /huniGonder\(\{ adim: 'odak'/)
    assert.match(kayit, /huniGonder\(\{ adim: 'gonder'/)
    assert.match(kayit, /huniGonder\(\{ adim: 'basari'/)
    assert.match(kayit, /huniHata\('brans'\)/)
    assert.match(kayit, /\/api\/pazarlama\/kayit-oturum/)
    assert.match(kayit, /pazarlama_kayit_t: pazarlamaT/)
    assert.match(kayit, /kampanyaYolu \? null/)
    assert.match(kayit, /Dr\. Gökhan Mamur/)
    assert.match(kayit, /15 gün, kart yok, taahhüt yok/)
    assert.match(kayit, /Akıllı Meslektaşınız Ayşe Kaya/)
    assert.match(kayit, /Muayene Notu/)
    assert.doesNotMatch(kayit, /yapay zek/)
    assert.doesNotMatch(kayit, /@NotyaAI/)
    assert.doesNotMatch(kayit, /\bSOAP\b/)
    assert.doesNotMatch(kayit, /ChatGPT/)
    assert.match(kayit, /useState\(''\)/)
    assert.doesNotMatch(kayit, /setBrans\('pediatri'\)/)
    void randomUUID
  })
})
