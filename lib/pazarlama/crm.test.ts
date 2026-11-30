/**
 * Founder CRM: contacts/sequences/events/unsub. Founder-only. ozet stays counts-only.
 */
import { describe, it, before, beforeEach, mock } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { SahteVeritabani } from '../security/testing/sahteSupabase'
import { crmIslemUygula, crmKisileriListele, crmOlaylariListele } from './crm'

process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://sahte.supabase.test'
process.env.SUPABASE_SERVICE_ROLE_KEY = 'sahte-servis-anahtari'
process.env.PAZARLAMA_UNSUB_SECRET = 'pazarlama-unsub-secret-32ch'
delete process.env.FOUNDER_EMAILS
delete process.env.CRON_SECRET

let db = new SahteVeritabani()
function sahteCreateClient(_u?: string, _k?: string, opts?: { global?: { headers?: Record<string, string> } }) {
  const c = () => db.istemci(opts)
  return {
    from: (t: string) => c().from(t),
    rpc: async () => ({ data: null, error: { message: 'unknown function' } }),
    auth: { getUser: async (jwt?: string) => c().auth.getUser(jwt) },
  }
}
{
  const pkgYolu = require.resolve('@supabase/supabase-js/package.json')
  const pkg = JSON.parse(readFileSync(pkgYolu, 'utf8')) as Record<string, any>
  const kok = dirname(pkgYolu)
  for (const g of new Set([pkg.exports?.['.']?.require?.default, pkg.exports?.['.']?.import?.default, pkg.main, pkg.module].filter(Boolean).map((x: string) => pathToFileURL(join(kok, x)).href))) {
    mock.module(g, { namedExports: { createClient: sahteCreateClient } })
  }
}

const id = () => randomUUID()
const simdi = () => new Date().toISOString()

function kisi(email: string, o: Record<string, unknown> = {}) {
  const cid = String(o.id || id())
  db.ekle('pazarlama_contacts', {
    id: cid, email, email_norm: email.toLowerCase(),
    ad_soyad: o.ad_soyad || 'Dr Test', unvan: null, uzmanlik: null, yan_dal: null,
    kurum: null, il: null, telefon: null, orcid: null, data_quality_score: 40,
    segment: o.segment || 'standart', status: o.status || 'cold', owner_agent: null,
    last_touch: null, next_action: null, intent_score: 0, demo_requested: false,
    trial_started: null, paid_at: null, unsubscribed_at: o.unsubscribed_at || null,
    sequence_id: null, sequence_step_index: 0, source: 'test',
    created_at: simdi(), updated_at: simdi(),
  })
  return cid
}

let NextRequestSinifi: typeof import('next/server').NextRequest
let CRM: Record<string, any>
let CRMID: Record<string, any>
before(async () => {
  NextRequestSinifi = (await import('next/server')).NextRequest
  CRM = await import('../../app/api/pazarlama/crm/route')
  CRMID = await import('../../app/api/pazarlama/crm/[id]/route')
})
beforeEach(() => { db = new SahteVeritabani() })

describe('crmKisileriListele', () => {
  it('returns e-mails to the founder CRM and filters by status / search', async () => {
    kisi('alpha@ornek.tr', { ad_soyad: 'Alpha' })
    kisi('beta@ornek.tr', { status: 'unsub', unsubscribed_at: simdi() })
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const hepsi = await crmKisileriListele(sb)
    assert.equal(hepsi.toplam, 2)
    assert.ok(hepsi.kisiler.some((k) => k.email === 'alpha@ornek.tr'))
    const unsub = await crmKisileriListele(sb, { status: 'unsub' })
    assert.equal(unsub.toplam, 1)
    assert.equal(unsub.kisiler[0].email, 'beta@ornek.tr')
    const arama = await crmKisileriListele(sb, { q: 'alpha' })
    assert.equal(arama.toplam, 1)
  })
})

describe('crmIslemUygula', () => {
  it('logs a reply as a replied event; unsub suppresses', async () => {
    const cid = kisi('hekim@ornek.tr')
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    assert.equal((await crmIslemUygula(sb, { id: cid, islem: 'yanit', metin: 'Demo istiyorum' })).ok, true)
    const olaylar = await crmOlaylariListele(sb)
    assert.equal(olaylar.some((o) => o.event === 'replied' && o.email === 'hekim@ornek.tr'), true)
    assert.equal((await crmIslemUygula(sb, { id: cid, islem: 'unsub' })).ok, true)
    assert.equal(db.tablo('pazarlama_contacts')[0].status, 'unsub')
  })
})

describe('GET /api/pazarlama/crm — founder only', () => {
  it('404 for everyone else; founder sees list e-mails', async () => {
    db.kullanicilar.set('qa-doktor', { id: randomUUID(), email: 'qa-doktor@ornek.test' })
    db.kullanicilar.set('qa-kurucu', { id: randomUUID(), email: 'kaan@notya.io' })
    kisi('gizli-liste@ornek.tr')
    for (const baslik of [{}, { authorization: 'Bearer yanlis' }, { authorization: 'Bearer qa-doktor' }] as Record<string, string>[]) {
      const y = await CRM.GET(new NextRequestSinifi('http://localhost/api/pazarlama/crm', { headers: baslik }))
      assert.equal(y.status, 404, JSON.stringify(baslik))
      assert.doesNotMatch(await y.text(), /gizli-liste/)
    }
    const y = await CRM.GET(new NextRequestSinifi('http://localhost/api/pazarlama/crm', { headers: { authorization: 'Bearer qa-kurucu' } }))
    assert.equal(y.status, 200)
    const veri = await y.json()
    assert.match(JSON.stringify(veri), /gizli-liste@ornek\.tr/)
  })
  it('cron secret is not enough to read list e-mails', async () => {
    process.env.CRON_SECRET = 'cron-secret'
    kisi('cron-leak@ornek.tr')
    const y = await CRM.GET(new NextRequestSinifi('http://localhost/api/pazarlama/crm', { headers: { authorization: 'Bearer cron-secret' } }))
    assert.equal(y.status, 404)
    assert.doesNotMatch(await y.text(), /cron-leak/)
    delete process.env.CRON_SECRET
  })
})

describe('PATCH /api/pazarlama/crm/[id]', () => {
  it('founder can log a reply; non-founder 404', async () => {
    db.kullanicilar.set('qa-kurucu', { id: randomUUID(), email: 'kaan@notya.io' })
    const cid = kisi('hekim@ornek.tr')
    const yok = await CRMID.PATCH(
      new NextRequestSinifi(`http://localhost/api/pazarlama/crm/${cid}`, { method: 'PATCH', body: JSON.stringify({ islem: 'yanit' }) }),
      { params: { id: cid } },
    )
    assert.equal(yok.status, 404)
    const y = await CRMID.PATCH(
      new NextRequestSinifi(`http://localhost/api/pazarlama/crm/${cid}`, {
        method: 'PATCH',
        headers: { authorization: 'Bearer qa-kurucu', 'content-type': 'application/json' },
        body: JSON.stringify({ islem: 'yanit', metin: 'Evet' }),
      }),
      { params: { id: cid } },
    )
    assert.equal(y.status, 200)
    assert.equal(db.tablo('pazarlama_touch_history').some((t) => t.event === 'replied'), true)
  })
})
