/**
 * PAZARLAMA-AJAN-01 — founder campaign aggregates: real CRM + webhook rows, never list e-mails,
 * A/B from pazarlama_ab_tests + touch_history, unique-people funnel vs event counts.
 */
import { describe, it, before, beforeEach, mock } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import React from 'react'
import { SahteVeritabani } from '../security/testing/sahteSupabase'
import { kampanyaTrafikVarMi, ozetKimlikTasiyorMu, ozetTopla } from './ozet'
import { trackingIsle } from './ajanlar'
import { KampanyaOzeti } from '../../components/pazarlama/KampanyaOzeti'

process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://sahte.supabase.test'
process.env.SUPABASE_SERVICE_ROLE_KEY = 'sahte-servis-anahtari'
delete process.env.FOUNDER_EMAILS
delete process.env.CRON_SECRET
delete process.env.RESEND_WEBHOOK_SECRET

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

function kisi(o: Record<string, unknown> = {}) {
  const cid = String(o.id || id())
  const email = String(o.email || `hekim-${cid.slice(0, 8)}@ornek.tr`)
  db.ekle('pazarlama_contacts', {
    id: cid, email, email_norm: email.toLowerCase(),
    ad_soyad: 'Test Hekim', unvan: 'Uzm. Dr.', uzmanlik: 'Çocuk sağlığı',
    yan_dal: null, kurum: 'Test', il: 'Ankara', telefon: '+905550000000', orcid: null,
    data_quality_score: 80, segment: o.segment || 'yuksek', status: o.status || 'cold',
    owner_agent: null, last_touch: null, next_action: null,
    intent_score: o.intent_score ?? 0, demo_requested: o.demo_requested ?? false,
    trial_started: null, paid_at: null, unsubscribed_at: null,
    sequence_id: o.sequence_id || null, sequence_step_index: 1, source: 'test',
    created_at: simdi(), updated_at: simdi(),
  })
  return cid
}

function dokunus(o: Record<string, unknown>) {
  db.ekle('pazarlama_touch_history', {
    id: id(), channel: 'email', subject: o.subject ?? 'Ayşe Kaya', video_id: o.video_id ?? null,
    sequence_step_id: o.sequence_step_id ?? null, a_b_variant: o.a_b_variant ?? null,
    resend_id: o.resend_id ?? null, meta: {}, created_at: simdi(), ...o,
  })
}

let NextRequestSinifi: typeof import('next/server').NextRequest
let OZET: Record<string, any>
before(async () => {
  NextRequestSinifi = (await import('next/server')).NextRequest
  OZET = await import('../../app/api/pazarlama/ozet/route')
})
beforeEach(() => { db = new SahteVeritabani() })

describe('ozetTopla — empty CRM', () => {
  it('zeros, sending off, no identity fields, no invented A/B B-row', async () => {
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const o = await ozetTopla(sb)
    assert.equal(o.kisi.toplam, 0)
    assert.equal(o.kisi.sent, 0)
    assert.equal(o.olay.sent, 0)
    assert.equal(o.hun.demo, 0)
    assert.equal(o.unsub, 0)
    assert.equal(o.gonderimAcik, false)
    assert.equal(o.ab.length, 0)
    assert.equal(o.etki.ziyaret.goruntuleme, 0)
    assert.equal(o.etki.yanit, 0)
    assert.equal(o.etki.mamurDemo, 0)
    assert.equal(o.etki.deneme15, 0)
    assert.equal(o.etki.abonelik, 0)
    assert.equal(kampanyaTrafikVarMi(o), false)
    assert.equal(ozetKimlikTasiyorMu(o), false)
  })
})

describe('ozetTopla — live webhook rows', () => {
  it('unique people vs sent+delivered events; A vs B from touches; no list e-mails in the payload', async () => {
    const stepA = id()
    const stepB = id()
    db.ekle('pazarlama_sequence_steps', { id: stepA, sequence_id: id(), sira: 1, delay_hours: 0, subject_template: 'A', body_template: 'A', video_id: null, a_b_variant: 'A', kanal: 'email' })
    db.ekle('pazarlama_sequence_steps', { id: stepB, sequence_id: id(), sira: 1, delay_hours: 0, subject_template: 'B', body_template: 'B', video_id: null, a_b_variant: 'B', kanal: 'email' })
    db.ekle('pazarlama_ab_tests', { id: id(), ad: 'yuksek-gun0-konu', step_id: stepA, varyant: 'A', gonderilen: 0, acilan: 0, tiklanan: 0, kazanan: null, olduruldu: false })
    db.ekle('pazarlama_ab_tests', { id: id(), ad: 'yuksek-gun0-konu', step_id: stepB, varyant: 'B', gonderilen: 0, acilan: 0, tiklanan: 0, kazanan: null, olduruldu: false })

    const a = kisi({ email: 'alpha@ornek.tr', segment: 'yuksek' })
    const b = kisi({ email: 'beta@ornek.tr', segment: 'standart' })
    const c = kisi({ email: 'gamma@ornek.tr', status: 'unsub' })
    kisi({ email: 'delta@ornek.tr', status: 'trial' })
    kisi({ email: 'epsilon@ornek.tr', status: 'paid' })
    db.ekle('pazarlama_conversions', { id: id(), contact_id: a, tur: 'demo', kaynak: 'yanit', created_at: simdi() })
    db.ekle('users', { id: id(), email: 'delta@ornek.tr', stripe_subscription_id: null, subscription_status: null })
    db.ekle('users', { id: id(), email: 'epsilon@ornek.tr', stripe_subscription_id: 'sub_live', subscription_status: 'active' })
    db.ekle('site_visits_daily', { ulke: 'tr', day: '2026-11-29', path: '/kayit', referrer_host: '', device: 'desktop', views: 5, unique_visitors: 3 })
    db.ekle('site_visits_daily', { ulke: 'tr', day: '2026-11-29', path: '/demo/grup', referrer_host: '', device: 'desktop', views: 2, unique_visitors: 1 })

    dokunus({ contact_id: a, event: 'sent', a_b_variant: 'A', sequence_step_id: stepA, resend_id: 're_a', subject: 'Ayşe Kaya A' })
    dokunus({ contact_id: a, event: 'sent', a_b_variant: 'A', sequence_step_id: stepA, resend_id: 're_a', subject: 'Ayşe Kaya A' }) // delivered mapped as sent
    dokunus({ contact_id: a, event: 'opened', sequence_step_id: stepA, resend_id: 're_a' }) // variant inherited via resend_id
    dokunus({ contact_id: a, event: 'clicked', a_b_variant: 'A', sequence_step_id: stepA, resend_id: 're_a' })
    dokunus({ contact_id: b, event: 'sent', a_b_variant: 'B', sequence_step_id: stepB, resend_id: 're_b', subject: 'Ayşe Kaya B' })
    dokunus({ contact_id: b, event: 'opened', a_b_variant: 'B', sequence_step_id: stepB, resend_id: 're_b' })
    dokunus({ contact_id: c, event: 'unsubscribed' })
    dokunus({ contact_id: a, event: 'replied' })

    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const o = await ozetTopla(sb)
    assert.equal(o.kisi.toplam, 5)
    assert.equal(o.kisi.sent, 2, 'two people sent, even though A has two sent events')
    assert.equal(o.olay.sent, 3)
    assert.equal(o.kisi.opened, 2)
    assert.equal(o.kisi.clicked, 1)
    assert.equal(o.hun.demo, 1)
    assert.equal(o.unsub, 1)
    assert.equal(o.hun.trial, 1)
    assert.equal(o.etki.yanit, 1)
    assert.equal(o.etki.mamurDemo, 1)
    assert.equal(o.etki.deneme15, 1)
    assert.equal(o.etki.abonelik, 1)
    assert.equal(o.etki.ziyaret.goruntuleme, 7)
    assert.equal(o.etki.ziyaret.ziyaretciGun, 4)
    assert.equal(kampanyaTrafikVarMi(o), true)
    assert.equal(ozetKimlikTasiyorMu(o), false)
    assert.doesNotMatch(JSON.stringify(o), /alpha@|beta@|gamma@|delta@|epsilon@|ornek\.tr|\+90555/)

    const abA = o.ab.find((x) => x.varyant === 'A')
    const abB = o.ab.find((x) => x.varyant === 'B')
    assert.ok(abA && abB)
    assert.equal(abA.gonderilen, 1)
    assert.equal(abA.acilan, 1)
    assert.equal(abA.tiklanan, 1)
    assert.equal(abB.gonderilen, 1)
    assert.equal(abB.acilan, 1)
    assert.equal(abB.tiklanan, 0)
    assert.equal(abA.ad, 'yuksek-gun0-konu')
  })

  it('does not invent a B row when only variant A is stored', async () => {
    const step = id()
    db.ekle('pazarlama_ab_tests', { id: id(), ad: 'yuksek-gun0-konu', step_id: step, varyant: 'A', gonderilen: 0, acilan: 0, tiklanan: 0, kazanan: null, olduruldu: false })
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const o = await ozetTopla(sb)
    assert.deepEqual(o.ab.map((x) => x.varyant), ['A'])
    assert.equal(o.ab[0].gonderilen, 0)
  })
})

describe('trackingIsle — open inherits A/B from the send', () => {
  it('copies a_b_variant onto the opened row and increments pazarlama_ab_tests.acilan', async () => {
    const cid = kisi({ email: 'hekim@ornek.tr' })
    const step = id()
    db.ekle('pazarlama_ab_tests', { id: id(), ad: 'gun0', step_id: step, varyant: 'A', gonderilen: 1, acilan: 0, tiklanan: 0, kazanan: null, olduruldu: false })
    db.ekle('pazarlama_send_queue', {
      id: id(), contact_id: cid, sequence_step_id: step, scheduled_at: simdi(), status: 'sent',
      subject: 'Ayşe Kaya', body_html: '<p>x</p>', body_text: 'x', video_id: null,
      a_b_variant: 'A', resend_id: 're_live', skip_reason: null, created_at: simdi(), sent_at: simdi(),
    })
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const r = await trackingIsle(sb, JSON.stringify({
      type: 'email.opened',
      data: { email_id: 're_live', to: 'hekim@ornek.tr' },
    }))
    assert.equal(r.islenen, 1)
    const acilan = db.tablo('pazarlama_touch_history').filter((t) => t.event === 'opened')
    assert.equal(acilan.length, 1)
    assert.equal(acilan[0].a_b_variant, 'A')
    assert.equal(acilan[0].sequence_step_id, step)
    assert.equal(db.tablo('pazarlama_ab_tests')[0].acilan, 1)
  })
})

describe('GET /api/pazarlama/ozet — founder only', () => {
  it('404 for no token, bad token and a non-founder; founder gets counts with no e-mails', async () => {
    db.kullanicilar.set('qa-doktor', { id: randomUUID(), email: 'qa-doktor@ornek.test' })
    db.kullanicilar.set('qa-kurucu', { id: randomUUID(), email: 'kaan@notya.io' })
    kisi({ email: 'gizli-liste@ornek.tr' })
    for (const baslik of [{}, { authorization: 'Bearer yanlis' }, { authorization: 'Bearer qa-doktor' }] as Record<string, string>[]) {
      const y = await OZET.GET(new NextRequestSinifi('http://localhost/api/pazarlama/ozet', { headers: baslik }))
      assert.equal(y.status, 404, JSON.stringify(baslik))
      assert.doesNotMatch(await y.text(), /gizli-liste/)
    }
    const y = await OZET.GET(new NextRequestSinifi('http://localhost/api/pazarlama/ozet', { headers: { authorization: 'Bearer qa-kurucu' } }))
    assert.equal(y.status, 200)
    const veri = await y.json()
    assert.equal(veri.kisi.toplam, 1)
    assert.equal(ozetKimlikTasiyorMu(veri), false)
    assert.doesNotMatch(JSON.stringify(veri), /gizli-liste@ornek\.tr/)
  })
})

describe('KampanyaOzeti — founder chrome, no list e-mails', () => {
  it('renders zeros and the empty-state sentence; never an @ address', () => {
    const bos = {
      hun: { cold: 0, opened: 0, clicked: 0, video: 0, demo: 0, trial: 0, paid: 0 },
      olay: { sent: 0, opened: 0, clicked: 0, video_watched: 0, bounced: 0, unsubscribed: 0, complained: 0 },
      kisi: { toplam: 0, sent: 0, opened: 0, clicked: 0, video: 0, demoIstenen: 0, replied: 0 },
      kesitler: { segment: {}, video: {}, konu: [], adim: [] },
      ab: [],
      niyet: { kova: { '0-19': 0, '20-39': 0, '40-59': 0, '60-79': 0, '80-100': 0 }, ortalama: 0 },
      unsub: 0, bounce: 0, mamurKalan: 12, mamurToplam: 12, kuyrukBekleyen: 0, gonderimAcik: false,
      etki: { ziyaret: { goruntuleme: 0, ziyaretciGun: 0, yollar: [] }, yanit: 0, mamurDemo: 0, deneme15: 0, abonelik: 0 },
    }
    const html = renderToStaticMarkup(React.createElement(KampanyaOzeti, { o: bos, tamSayfaBag: true }))
    assert.match(html, /Contacts/)
    assert.match(html, /Effectiveness/)
    assert.match(html, /Site visits/)
    assert.match(html, /Email replies/)
    assert.match(html, /Mamur demos/)
    assert.match(html, /15-day trials/)
    assert.match(html, /Paid subscriptions/)
    assert.match(html, /Demo bookings/)
    assert.match(html, /A vs B/)
    assert.match(html, /Unsubscribed/)
    assert.match(html, /Outreach CRM/)
    assert.match(html, /No campaign traffic yet/)
    assert.match(html, /Sending is <strong>off<\/strong>/)
    assert.doesNotMatch(html, /@[A-Z0-9.-]+\./i)
    assert.match(html, /href="\/pazarlama"/)
  })

  it('shows A vs B people counts from the payload, still no e-mail', () => {
    const o = {
      hun: { cold: 2, opened: 2, clicked: 1, video: 0, demo: 1, trial: 0, paid: 0 },
      olay: { sent: 3, opened: 2, clicked: 1, video_watched: 0, bounced: 0, unsubscribed: 0, complained: 0 },
      kisi: { toplam: 4, sent: 2, opened: 2, clicked: 1, video: 0, demoIstenen: 0, replied: 1 },
      kesitler: { segment: {}, video: {}, konu: [], adim: [] },
      ab: [
        { ad: 'yuksek-gun0-konu', varyant: 'A', gonderilen: 1, acilan: 1, tiklanan: 1, oranAc: 100, oranTik: 100, kazanan: null, olduruldu: false },
        { ad: 'yuksek-gun0-konu', varyant: 'B', gonderilen: 1, acilan: 1, tiklanan: 0, oranAc: 100, oranTik: 0, kazanan: null, olduruldu: false },
      ],
      niyet: { kova: { '0-19': 4, '20-39': 0, '40-59': 0, '60-79': 0, '80-100': 0 }, ortalama: 0 },
      unsub: 1, bounce: 0, mamurKalan: 11, mamurToplam: 12, kuyrukBekleyen: 0, gonderimAcik: false,
      etki: { ziyaret: { goruntuleme: 7, ziyaretciGun: 4, yollar: [] }, yanit: 1, mamurDemo: 1, deneme15: 1, abonelik: 1 },
    }
    const html = renderToStaticMarkup(React.createElement(KampanyaOzeti, { o }))
    assert.match(html, />A</)
    assert.match(html, />B</)
    assert.match(html, /Demo bookings/)
    assert.doesNotMatch(html, /No campaign traffic yet/)
    assert.doesNotMatch(html, /@[A-Z0-9.-]+\./i)
  })
})

describe('kurucu page wiring', () => {
  it('loads the campaign block only after founder auth, via dynamic import (not in a public bundle)', () => {
    const src = readFileSync(join(process.cwd(), 'components/kurucu/KurucuKonsolu.tsx'), 'utf8')
    assert.match(src, /dynamic\(\(\) => import\('\.\/KampanyaBolumu'\)/)
    assert.match(src, /<KonsolGorunumu veri=\{d\.veri\} kampanya=\{<KampanyaBolumu/)
    assert.match(src, /if \(d\.tur === 'yok'\) notFound\(\)/)
    assert.doesNotMatch(src, /\/api\/pazarlama\/crm/)
  })
  it('outreach page mounts the CRM panel; kurucu campaign fetch is ozet only', () => {
    const pazarlama = readFileSync(join(process.cwd(), 'components/pazarlama/PazarlamaKonsolu.tsx'), 'utf8')
    const kampanya = readFileSync(join(process.cwd(), 'components/kurucu/KampanyaBolumu.tsx'), 'utf8')
    assert.match(pazarlama, /CrmPaneli/)
    assert.match(kampanya, /\/api\/pazarlama\/ozet/)
    assert.doesNotMatch(kampanya, /\/api\/pazarlama\/crm/)
  })
  it('client campaign UI never value-imports ozet/donusum (node:crypto webpack break)', () => {
    const ozetUi = readFileSync(join(process.cwd(), 'lib/pazarlama/ozetGorunum.ts'), 'utf8')
    const kart = readFileSync(join(process.cwd(), 'components/pazarlama/KampanyaOzeti.tsx'), 'utf8')
    const konsol = readFileSync(join(process.cwd(), 'components/pazarlama/PazarlamaKonsolu.tsx'), 'utf8')
    const bolum = readFileSync(join(process.cwd(), 'components/kurucu/KampanyaBolumu.tsx'), 'utf8')
    const crm = readFileSync(join(process.cwd(), 'components/pazarlama/CrmPaneli.tsx'), 'utf8')
    assert.doesNotMatch(ozetUi, /node:crypto|donusum|ajanlar|izleme/)
    assert.match(kart, /from '@\/lib\/pazarlama\/ozetGorunum'/)
    for (const src of [kart, konsol, bolum]) {
      assert.doesNotMatch(src, /^import \{[^}]*\} from '@\/lib\/pazarlama\/ozet'/m)
      assert.doesNotMatch(src, /from '@\/lib\/pazarlama\/(donusum|ajanlar|izleme)'/)
    }
    assert.doesNotMatch(crm, /^import \{[^}]*\} from '@\/lib\/pazarlama\/crm'/m)
  })
})
