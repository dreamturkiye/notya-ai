/**
 * Campaign conversions: Cal.com / kayıt / paid match existing CRM rows only.
 * Site-visit sums are additive page views, never invented.
 */
import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { SahteVeritabani } from '../security/testing/sahteSupabase'
import {
  demoRezervasyonuIsle, donusumYaz, hekimEslesmesiniSay, kayitDonusumIsle,
  ucretliDonusumIsle, yanitEmailIsle, ziyaretSatirlariniTopla,
} from './donusum'
import { tikJetonu } from './jeton'

process.env.PAZARLAMA_UNSUB_SECRET = process.env.PAZARLAMA_UNSUB_SECRET || 'x'.repeat(32)

const id = () => randomUUID()
const simdi = () => new Date().toISOString()
let db = new SahteVeritabani()

function kisi(email: string, o: Record<string, unknown> = {}) {
  const cid = String(o.id || id())
  db.ekle('pazarlama_contacts', {
    id: cid, email, email_norm: email.toLowerCase(),
    ad_soyad: 'Test Hekim', unvan: null, uzmanlik: null, yan_dal: null, kurum: null, il: null,
    telefon: null, orcid: null, data_quality_score: 50, segment: 'standart',
    status: o.status || 'cold', owner_agent: null, last_touch: null, next_action: null,
    intent_score: 0, demo_requested: false, trial_started: null, paid_at: null, unsubscribed_at: null,
    sequence_id: null, sequence_step_index: 0, source: 'test', created_at: simdi(), updated_at: simdi(),
  })
  return cid
}

beforeEach(() => { db = new SahteVeritabani() })

describe('ziyaretSatirlariniTopla', () => {
  it('sums only CTA paths; empty input is zeros, not estimates', () => {
    const bos = ziyaretSatirlariniTopla([])
    assert.equal(bos.goruntuleme, 0)
    assert.equal(bos.ziyaretciGun, 0)
    assert.deepEqual(bos.yollar.map((y) => y.yol), ['/kayit', '/demo', '/demo/grup'])
    const dolu = ziyaretSatirlariniTopla([
      { path: '/kayit', views: 3, unique_visitors: 2 },
      { path: '/doktor', views: 99, unique_visitors: 50 },
      { path: '/demo/grup', views: 1, unique_visitors: 1 },
    ])
    assert.equal(dolu.goruntuleme, 4)
    assert.equal(dolu.ziyaretciGun, 3)
  })
})

describe('hekimEslesmesiniSay', () => {
  it('paid wins over trial; unknown e-mails are not counted', () => {
    const r = hekimEslesmesiniSay(
      [
        { email_norm: 'a@ornek.tr', status: 'cold' },
        { email_norm: 'b@ornek.tr', status: 'trial' },
        { email_norm: 'c@ornek.tr', status: 'paid' },
        { email_norm: 'yok@ornek.tr', status: 'cold' },
      ],
      [
        { email: 'A@ornek.tr', stripe_subscription_id: null, subscription_status: null },
        { email: 'c@ornek.tr', stripe_subscription_id: 'sub', subscription_status: 'active' },
      ],
    )
    assert.equal(r.trial, 2) // a matched as trial (user exists, not paid) + b CRM trial
    assert.equal(r.paid, 1)
  })
  it('QA / dummy doctor logins never count as campaign trial prospects', () => {
    const r = hekimEslesmesiniSay(
      [
        { email_norm: 'qa.goz@notya.ai', status: 'trial' },
        { email_norm: 'testdoktor1782414541656@gmail.com', status: 'trial' },
        { email_norm: 'gercek@klinik.tr', status: 'trial' },
      ],
      [
        { email: 'qa.goz@notya.ai', stripe_subscription_id: null },
        { email: 'gercek@klinik.tr', stripe_subscription_id: null },
      ],
    )
    assert.equal(r.trial, 1)
    assert.equal(r.paid, 0)
  })
})

describe('demoRezervasyonuIsle', () => {
  it('writes demo conversion only for a matching CRM contact on Mamur TR events', async () => {
    const cid = kisi('ada@example.com')
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const r = await demoRezervasyonuIsle(sb, {
      olay: 'olustu',
      etkinlik: 'demo-tr-grup',
      uid: 'abcDEF123456ghi',
      katilimcilar: [{ ad: 'Ada', eposta: 'ada@example.com', saatDilimi: 'Europe/Istanbul' }],
    })
    assert.equal(r.eslesen, 1)
    assert.equal(r.yazilan, 1)
    assert.equal(db.tablo('pazarlama_conversions').length, 1)
    assert.equal(db.tablo('pazarlama_contacts').find((k) => k.id === cid)?.demo_requested, true)
    const tekrar = await demoRezervasyonuIsle(sb, {
      olay: 'olustu', etkinlik: 'demo-tr-grup', uid: 'abcDEF123456ghi',
      katilimcilar: [{ ad: 'Ada', eposta: 'ada@example.com', saatDilimi: null }],
    })
    assert.equal(tekrar.yazilan, 0)
    assert.equal(db.tablo('pazarlama_conversions').length, 1)
  })
  it('does not create a contact for an unknown attendee, and ignores AU events', async () => {
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const r = await demoRezervasyonuIsle(sb, {
      olay: 'olustu',
      etkinlik: 'demo-tr',
      uid: 'uiduiduid1',
      katilimcilar: [{ ad: 'Yabancı', eposta: 'yabanci@ornek.tr', saatDilimi: null }],
    })
    assert.equal(r.eslesen, 0)
    assert.equal(db.tablo('pazarlama_contacts').length, 0)
    const au = await demoRezervasyonuIsle(sb, {
      olay: 'olustu',
      etkinlik: 'demo-au',
      uid: 'uiduiduid2',
      katilimcilar: [{ ad: 'Ada', eposta: 'ada@example.com', saatDilimi: null }],
    })
    assert.equal(au.eslesen, 0)
    assert.equal(au.yoksay, 'etkinlik:demo-au')
  })
})

describe('kayit / paid', () => {
  it('trial and paid update matching contacts; unsub stays unsub', async () => {
    const trialId = kisi('deneme@ornek.tr')
    const unsubId = kisi('cikti@ornek.tr', { status: 'unsub' })
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    assert.equal((await kayitDonusumIsle(sb, 'deneme@ornek.tr')).eslesti, true)
    assert.equal(db.tablo('pazarlama_contacts').find((k) => k.id === trialId)?.status, 'trial')
    assert.equal((await ucretliDonusumIsle(sb, 'deneme@ornek.tr')).eslesti, true)
    assert.equal(db.tablo('pazarlama_contacts').find((k) => k.id === trialId)?.status, 'paid')
    await kayitDonusumIsle(sb, 'cikti@ornek.tr')
    assert.equal(db.tablo('pazarlama_contacts').find((k) => k.id === unsubId)?.status, 'unsub')
    assert.equal((await kayitDonusumIsle(sb, 'yok@ornek.tr')).eslesti, false)
    kisi('qa.goz@notya.ai')
    assert.equal((await kayitDonusumIsle(sb, 'qa.goz@notya.ai')).eslesti, false)
    assert.equal(db.tablo('pazarlama_contacts').find((k) => k.email === 'qa.goz@notya.ai')?.status, 'cold')
  })
  it('donusumYaz is idempotent per tur', async () => {
    const cid = kisi('x@ornek.tr')
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const { data } = await sb.from('pazarlama_contacts').select('*').eq('id', cid).maybeSingle()
    const k = data as import('./tipler').PazarlamaKisi
    assert.equal((await donusumYaz(sb, { kisi: k, tur: 'demo', kaynak: 't' })).yazildi, true)
    assert.equal((await donusumYaz(sb, { kisi: k, tur: 'demo', kaynak: 't' })).yazildi, false)
    assert.equal(db.tablo('pazarlama_conversions').length, 1)
  })
  it('HMAC kayit token attributes a trial even when the typed inbox is not the listed one', async () => {
    const cid = kisi('listede@ornek.tr')
    const t = tikJetonu(cid, 'kayit')
    assert.ok(t)
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const r = await kayitDonusumIsle(sb, 'baska@klinik.tr', t)
    assert.equal(r.eslesti, true)
    assert.equal(r.contactId, cid)
    assert.equal(db.tablo('pazarlama_contacts').find((k) => k.id === cid)?.status, 'trial')
    assert.equal(db.tablo('pazarlama_conversions')[0].tur, 'trial')
  })
  it('HMAC demo token attributes a booking when the attendee inbox mismatches the list', async () => {
    const cid = kisi('listede@ornek.tr')
    const t = tikJetonu(cid, 'demo')
    assert.ok(t)
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const r = await demoRezervasyonuIsle(sb, {
      olay: 'olustu',
      etkinlik: 'demo-tr',
      uid: 'jetonuid1234',
      pazarlamaT: t,
      katilimcilar: [{ ad: 'Ada', eposta: 'ozel@klinik.tr', saatDilimi: 'Europe/Istanbul' }],
    })
    assert.equal(r.eslesen, 1)
    assert.equal(r.yazilan, 1)
    assert.equal(db.tablo('pazarlama_contacts').find((k) => k.id === cid)?.demo_requested, true)
  })
})

describe('yanitEmailIsle', () => {
  it('logs replied on the listed contact; unknown inbox is not invented', async () => {
    const cid = kisi('hekim@ornek.tr')
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    assert.equal((await yanitEmailIsle(sb, { email: 'Hekim@ornek.tr', metin: 'Demo istiyorum' })).ok, true)
    assert.equal(db.tablo('pazarlama_touch_history').filter((t) => t.event === 'replied').length, 1)
    assert.equal(db.tablo('pazarlama_contacts').find((k) => k.id === cid)?.owner_agent, 'human')
    assert.equal((await yanitEmailIsle(sb, { email: 'yok@ornek.tr' })).ok, false)
    assert.equal(db.tablo('pazarlama_contacts').length, 1)
  })
})
