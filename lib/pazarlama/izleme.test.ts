/**
 * PAZARLAMA-AJAN-01 — first-party open/click stamps, webhook mapping, sent dedupe.
 */
import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { SahteVeritabani } from '../security/testing/sahteSupabase'
import { acIsle, kayitEpostaOku, tikIsle, trackingIsle } from './ajanlar'
import { icerikUret } from './icerik'
import {
  acJetonu, acJetonuCoz, izlemeMetniniDamgala, kayitTikYonlendir, tikJetonu, tikJetonuCoz, tikHedefMi,
} from './jeton'
import { izlemeOlayiCoz } from './izleme'
import { TOHUM_GUN0_A_GOVDE, TOHUM_GUN0_A_KONU, TOHUM_GUN0_VIDEO_ID } from './tohum'
import type { AdimSablonu } from './tipler'

process.env.PAZARLAMA_UNSUB_SECRET = 'pazarlama-unsub-secret-32ch'
const SIR = process.env.PAZARLAMA_UNSUB_SECRET
const CID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

describe('izlemeOlayiCoz', () => {
  it('maps opened/clicked and keeps Resend type; delivered is still sent', () => {
    const ac = izlemeOlayiCoz(JSON.stringify({ type: 'email.opened', data: { email_id: 're_1', to: 'a@ornek.tr' } }))
    assert.equal('olay' in ac && ac.olay, 'opened')
    if ('resendTip' in ac) assert.equal(ac.resendTip, 'email.opened')
    const teslim = izlemeOlayiCoz(JSON.stringify({ type: 'email.delivered', data: { email_id: 're_1', to: 'a@ornek.tr' } }))
    assert.equal('olay' in teslim && teslim.olay, 'sent')
    if ('resendTip' in teslim) assert.equal(teslim.resendTip, 'email.delivered')
  })
  it('ignores unknown types', () => {
    const r = izlemeOlayiCoz(JSON.stringify({ type: 'email.delayed', data: {} }))
    assert.equal('tur' in r && r.tur, 'yoksay')
  })
})

describe('HMAC open/click tokens', () => {
  it('round-trips; a flipped byte fails; unsub token is not an open token', () => {
    const ac = acJetonu(CID, SIR)
    const tik = tikJetonu(CID, 'demo', SIR)
    assert.ok(ac && tik)
    assert.deepEqual(acJetonuCoz(ac, SIR), { contactId: CID })
    assert.deepEqual(tikJetonuCoz(tik, SIR), { contactId: CID, hedef: 'demo' })
    const dene = tikJetonu(CID, 'dene', SIR)
    assert.ok(dene)
    assert.deepEqual(tikJetonuCoz(dene, SIR), { contactId: CID, hedef: 'dene' })
    assert.equal(acJetonuCoz(ac.slice(0, -2) + 'aa', SIR), null)
    assert.equal(tikJetonuCoz(tik, SIR + 'x'), null)
    assert.equal(tikHedefMi('demo'), true)
    assert.equal(tikHedefMi('dene'), true)
    assert.equal(tikHedefMi('https://evil.example'), false)
    const unsub = `${CID}.AAAA`
    assert.equal(acJetonuCoz(unsub, SIR), null)
  })
})

describe('izlemeMetniniDamgala', () => {
  it('wraps Day 0 demo/kayıt CTAs and appends a pixel; text has no img', () => {
    const t = icerikUret({
      adim: {
        id: 's1', sequence_id: 'q1', sira: 1, delay_hours: 0, video_id: TOHUM_GUN0_VIDEO_ID,
        a_b_variant: 'A', kanal: 'email',
        subject_template: TOHUM_GUN0_A_KONU, body_template: TOHUM_GUN0_A_GOVDE,
      } as AdimSablonu,
      adSoyad: 'Mehmet Yılmaz', unvan: 'Uzm. Dr.', kurum: null, il: null, contactId: CID,
    })
    assert.match(t.bodyHtml, /href="https:\/\/www\.notya\.io\/kayit\?[^"]*&amp;utm_medium=pazarlama/)
    const html = izlemeMetniniDamgala(t.bodyHtml, { contactId: CID, html: true, anahtar: SIR, kok: 'https://www.notya.io' })
    const text = izlemeMetniniDamgala(t.bodyText, { contactId: CID, html: false, anahtar: SIR, kok: 'https://www.notya.io' })
    assert.match(html, /\/api\/pazarlama\/tik\?t=/)
    assert.match(html, /\/api\/pazarlama\/ac\?t=/)
    assert.doesNotMatch(html, /href="https:\/\/www\.notya\.io\/demo\/grup/)
    assert.doesNotMatch(html, /href="https:\/\/www\.notya\.io\/kayit\?/)
    assert.doesNotMatch(html, /href="https:\/\/cal\.com\/han-mamur-sugmbo\/demo-tr/)
    assert.doesNotMatch(html, /href="https:\/\/www\.notya\.io\/dene\?/)
    assert.match(text, /\/api\/pazarlama\/tik\?t=/)
    assert.doesNotMatch(text, /<img/)
    const html2 = izlemeMetniniDamgala(html, { contactId: CID, html: true, anahtar: SIR, kok: 'https://www.notya.io' })
    assert.equal((html2.match(/\/api\/pazarlama\/ac\?t=/g) || []).length, 1)
  })

  it('wraps live queued HTML that already escaped & as &amp; in hrefs', () => {
    const live = '<div style="font-family:Georgia,serif"><p><a href="https://www.notya.io/demo/grup?utm_source=email&amp;utm_medium=pazarlama&amp;utm_campaign=pediatri-gun0&amp;utm_content=b">https://www.notya.io/demo/grup?utm_source=email&amp;utm_medium=pazarlama&amp;utm_campaign=pediatri-gun0&amp;utm_content=b</a></p>\n<p><a href="https://www.notya.io/kayit?utm_source=email&amp;utm_medium=pazarlama&amp;utm_campaign=pediatri-gun0&amp;utm_content=b">kayit</a></p></div>'
    const html = izlemeMetniniDamgala(live, { contactId: CID, html: true, anahtar: SIR, kok: 'https://www.notya.io' })
    assert.match(html, /\/api\/pazarlama\/tik\?t=/)
    assert.match(html, /\/api\/pazarlama\/ac\?t=/)
    assert.doesNotMatch(html, /href="https:\/\/www\.notya\.io\/demo\/grup/)
    assert.doesNotMatch(html, /href="https:\/\/www\.notya\.io\/kayit\?/)
  })

  it('wraps leftover /dene as kayit HMAC and Cal.com 1:1 as demo HMAC', () => {
    const live = '<div><a href="https://www.notya.io/dene?utm_source=email">dene</a><a href="https://cal.com/han-mamur-sugmbo/demo-tr?utm_source=email">demo</a></div>'
    const html = izlemeMetniniDamgala(live, { contactId: CID, html: true, anahtar: SIR, kok: 'https://www.notya.io' })
    assert.match(html, /\/api\/pazarlama\/tik\?t=/)
    assert.doesNotMatch(html, /href="https:\/\/www\.notya\.io\/dene/)
    assert.doesNotMatch(html, /href="https:\/\/cal\.com\/han-mamur-sugmbo\/demo-tr/)
    const kayit = tikJetonu(CID, 'kayit', SIR)
    const demo = tikJetonu(CID, 'demo', SIR)
    assert.ok(kayit && html.includes(kayit))
    assert.ok(demo && html.includes(demo))
  })
})

describe('trackingIsle sent dedupe + first-party open/click', () => {
  let db: SahteVeritabani
  beforeEach(() => { db = new SahteVeritabani() })

  function kisi(email = 'hekim@ornek.tr') {
    const cid = randomUUID()
    db.ekle('pazarlama_contacts', {
      id: cid, email, email_norm: email,
      ad_soyad: 'Test Hekim', unvan: null, uzmanlik: null, yan_dal: null, kurum: null, il: null,
      telefon: null, orcid: null, data_quality_score: 50, segment: 'standart', status: 'cold',
      owner_agent: null, last_touch: null, next_action: null, intent_score: 0,
      demo_requested: false, trial_started: null, paid_at: null, unsubscribed_at: null,
      sequence_id: null, sequence_step_index: 1, source: 'test',
      created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    })
    return cid
  }

  it('second email.sent / email.delivered for the same resend_id is yoksay sent-var', async () => {
    const cid = kisi()
    const step = randomUUID()
    db.ekle('pazarlama_send_queue', {
      id: randomUUID(), contact_id: cid, sequence_step_id: step,
      scheduled_at: new Date().toISOString(), status: 'sent',
      subject: 'Veliler', body_html: '<p>x</p>', body_text: 'x', video_id: null,
      a_b_variant: 'A', resend_id: 're_live', skip_reason: null,
      created_at: new Date().toISOString(), sent_at: new Date().toISOString(),
    })
    db.ekle('pazarlama_touch_history', {
      id: randomUUID(), contact_id: cid, sequence_step_id: step, event: 'sent',
      channel: 'email', subject: 'Veliler', video_id: null, a_b_variant: 'A',
      resend_id: 're_live', meta: {}, created_at: new Date().toISOString(),
    })
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const tekrar = await trackingIsle(sb, JSON.stringify({
      type: 'email.delivered', data: { email_id: 're_live', to: 'hekim@ornek.tr' },
    }))
    assert.equal(tekrar.islenen, 0)
    assert.equal(tekrar.yoksay, 'sent-var')
    assert.equal(db.tablo('pazarlama_touch_history').filter((t) => t.event === 'sent').length, 1)
    const ac = await trackingIsle(sb, JSON.stringify({
      type: 'email.opened', data: { email_id: 're_live', to: 'hekim@ornek.tr' },
    }))
    assert.equal(ac.islenen, 1)
    assert.equal(db.tablo('pazarlama_touch_history').filter((t) => t.event === 'opened').length, 1)
  })

  it('acIsle / tikIsle write opened and clicked and copy A/B from the send', async () => {
    const cid = kisi()
    const step = randomUUID()
    db.ekle('pazarlama_ab_tests', {
      id: randomUUID(), ad: 'gun0', step_id: step, varyant: 'B',
      gonderilen: 1, acilan: 0, tiklanan: 0, kazanan: null, olduruldu: false,
    })
    db.ekle('pazarlama_touch_history', {
      id: randomUUID(), contact_id: cid, sequence_step_id: step, event: 'sent',
      channel: 'email', subject: 'Muayene biter', video_id: null, a_b_variant: 'B',
      resend_id: 're_b', meta: {}, created_at: new Date().toISOString(),
    })
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    assert.equal(await acIsle(sb, cid), true)
    const url = await tikIsle(sb, cid, 'demo')
    assert.ok(url && url.includes('cal.com/han-mamur-sugmbo/demo-tr'))
    assert.ok(!url.includes('/demo/grup'))
    assert.ok(url.includes('utm_content=b'))
    const huni = db.tablo('pazarlama_funnel_events')
    assert.equal(huni.length, 1)
    assert.equal(huni[0].adim, 'click')
    assert.equal(huni[0].contact_id, cid)
    assert.equal(huni[0].kaynak, 'demo')
    const acilan = db.tablo('pazarlama_touch_history').filter((t) => t.event === 'opened')
    const tik = db.tablo('pazarlama_touch_history').filter((t) => t.event === 'clicked')
    assert.equal(acilan[0].a_b_variant, 'B')
    assert.equal(tik[0].a_b_variant, 'B')
    assert.equal(db.tablo('pazarlama_ab_tests')[0].acilan, 1)
    assert.equal(db.tablo('pazarlama_ab_tests')[0].tiklanan, 1)
  })

  it('tikIsle leftover dene lands on /kayit — meta.hedef stays dene, never /demo/grup', async () => {
    const cid = kisi('hekim@ornek.tr')
    db.ekle('pazarlama_touch_history', {
      id: randomUUID(), contact_id: cid, sequence_step_id: null, event: 'sent',
      channel: 'email', subject: "Doktor doktora: Notya'yı 15 dakikada birlikte görelim mi?", video_id: null, a_b_variant: 'A',
      resend_id: 're_dene', meta: {}, created_at: new Date().toISOString(),
    })
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const deneUrl = await tikIsle(sb, cid, 'dene')
    assert.ok(deneUrl && deneUrl.includes('/kayit'))
    assert.ok(!deneUrl.includes('/demo/grup') && !deneUrl.includes('/dene'))
    const tik = db.tablo('pazarlama_touch_history').filter((t) => t.event === 'clicked')
    assert.equal(tik.length, 1)
    assert.equal((tik[0].meta as { hedef?: string }).hedef, 'dene')
    assert.equal(db.tablo('pazarlama_funnel_events')[0].adim, 'click')
    assert.equal(db.tablo('pazarlama_funnel_events')[0].kaynak, 'kayit')
  })

  it('kayit click redirect keeps HMAC t; kayitEpostaOku returns that contact only', async () => {
    const cid = kisi('hekim@ornek.tr')
    const tik = tikJetonu(cid, 'kayit', SIR)
    assert.ok(tik)
    const ham = 'https://www.notya.io/kayit?utm_source=email&utm_medium=pazarlama&utm_campaign=pediatri-gun0'
    const yon = kayitTikYonlendir(ham, tik, 'kayit')
    assert.match(yon, /[?&]t=/)
    const demoHam = 'https://cal.com/han-mamur-sugmbo/demo-tr?utm_source=email'
    const demoYon = kayitTikYonlendir(demoHam, tik, 'demo')
    assert.doesNotMatch(demoYon, /[?&]t=/)
    const deneHam = 'https://www.notya.io/kayit?utm_source=email'
    const deneYon = kayitTikYonlendir(deneHam, tik, 'dene')
    assert.match(deneYon, /[?&]t=/)
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    assert.equal(await kayitEpostaOku(sb, cid), 'hekim@ornek.tr')
    assert.equal(await kayitEpostaOku(sb, randomUUID()), null)
  })
})
