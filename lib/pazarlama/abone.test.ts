/**
 * PAZARLAMA-AJAN-01 — one-click unsub immediately suppresses CRM and cancels the send queue.
 */
import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { SahteVeritabani } from '../security/testing/sahteSupabase'
import { bastirmaKaydi, gonderilebilirMi, sekmeSekenleriBastir, unsubHttpDurum, unsubSonuc } from './abone'
import { sendCalistir, unsubUygula } from './ajanlar'
import { aboneJetonu, aboneJetonuCoz } from './jeton'
import { uyumDenetle } from './uyum'
import { TOHUM_GUN0_A_GOVDE, TOHUM_GUN0_A_KONU } from './tohum'

process.env.PAZARLAMA_UNSUB_SECRET = 'pazarlama-unsub-secret-32ch'
process.env.RESEND_API_KEY = 're_test'
process.env.PAZARLAMA_RESEND_FROM = 'Notya <merhaba@outreach.notya.io>'
delete process.env.PAZARLAMA_REPLY_TO

const SIR = process.env.PAZARLAMA_UNSUB_SECRET
const id = () => randomUUID()

describe('jeton + bastırma', () => {
  it('imzalı jeton doğrulanır; bozulan reddedilir', () => {
    const cid = id()
    const t = aboneJetonu(cid, SIR)
    assert.ok(t)
    assert.deepEqual(aboneJetonuCoz(t!, SIR), { contactId: cid })
    assert.equal(aboneJetonuCoz(t!.slice(0, -2) + 'aa', SIR), null)
  })
  it('unsub kaydı gönderilebilirliği kapatır', () => {
    const k = bastirmaKaydi({ neden: 'unsub', simdiIso: '2026-11-29T12:00:00.000Z' })
    assert.equal(k.status, 'unsub')
    assert.equal(k.next_action, null)
    assert.equal(gonderilebilirMi({ status: 'unsub', unsubscribed_at: k.unsubscribed_at }), false)
    assert.equal(gonderilebilirMi({ status: 'cold', unsubscribed_at: null }), true)
  })
  it('unsub HTTP sonucu is a status object, never a Response — 429/400/404/200', () => {
    const fazla = unsubSonuc({ izinli: false, contactId: null })
    assert.equal(fazla.ok, false)
    if (!fazla.ok) assert.equal(fazla.durum, 429)
    assert.equal(unsubHttpDurum(fazla), 429)

    const jeton = unsubSonuc({ izinli: true, contactId: null })
    assert.equal(jeton.ok, false)
    if (!jeton.ok) assert.equal(jeton.durum, 400)
    assert.equal(unsubHttpDurum(jeton), 400)

    const yok = unsubSonuc({ izinli: true, contactId: id(), uygulandi: false })
    assert.equal(yok.ok, false)
    if (!yok.ok) assert.equal(yok.durum, 404)
    assert.equal(unsubHttpDurum(yok), 404)

    const tamam = unsubSonuc({ izinli: true, contactId: id(), uygulandi: true })
    assert.equal(tamam.ok, true)
    assert.equal(unsubHttpDurum(tamam), 200)
    assert.equal('durum' in tamam, false)
  })
  it('uyum, unsub kişisine gönderimi bloklar', () => {
    const r = uyumDenetle({
      status: 'unsub',
      unsubscribed_at: '2026-11-29T12:00:00.000Z',
      subject: 'Ayşe Kaya',
      bodyText: 'Akıllı Meslektaşınız Muayene Notu listeden {{unsub}}',
      unsubUrl: 'https://www.notya.io/api/pazarlama/unsub?t=x',
      physicalAddress: 'Notya · İstanbul',
      jetonAnahtari: SIR,
    })
    assert.equal(r.ok, false)
    if (!r.ok) assert.ok(r.nedenler.includes('unsub'))
  })
})

describe('unsub → kuyruk iptal → send reddi', () => {
  let db: SahteVeritabani
  beforeEach(() => { db = new SahteVeritabani() })

  it('unsubUygula bekleyen kuyruğu iptal eder; sendCalistir o kişiyi göndermez', async () => {
    const cid = id()
    const qid = id()
    db.ekle('pazarlama_contacts', {
      id: cid, email: 'hekim@ornek.tr', email_norm: 'hekim@ornek.tr',
      ad_soyad: 'Test Hekim', unvan: 'Uzm. Dr.', uzmanlik: 'Çocuk sağlığı',
      yan_dal: null, kurum: null, il: 'Ankara', telefon: null, orcid: null,
      data_quality_score: 80, segment: 'yuksek', status: 'cold',
      owner_agent: null, last_touch: null, next_action: new Date().toISOString(),
      intent_score: 0, demo_requested: false, trial_started: null, paid_at: null,
      unsubscribed_at: null, sequence_id: null, sequence_step_index: 1, source: 'test',
      created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    })
    db.ekle('pazarlama_send_queue', {
      id: qid, contact_id: cid, sequence_step_id: null,
      scheduled_at: new Date(Date.now() - 1000).toISOString(), status: 'pending',
      subject: 'Ayşe Kaya — Muayene Notu',
      body_html: '<p>Akıllı Meslektaşınız</p>',
      body_text: 'Akıllı Meslektaşınız Ayşe Kaya. Listeden çıkmak: https://x/unsub',
      video_id: null, a_b_variant: 'A', resend_id: null, skip_reason: null,
      created_at: new Date().toISOString(), sent_at: null,
    })
    db.ekle('pazarlama_ayar', { anahtar: 'gonderim_acik', deger: true })
    db.ekle('pazarlama_ayar', { anahtar: 'warmup_started_at', deger: '2020-01-01T00:00:00.000Z' })
    db.ekle('pazarlama_brand_voice', {
      slug: 'tr-pediatri', gonderen_adres: 'Notya · İstanbul', kvkk_footer: 'listeden',
      video_map: {}, forbidden_words: [], preferred_phrases: [], onay_durumu: 'taslak',
    })

    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const oldu = await unsubUygula(sb, cid)
    assert.equal(oldu, true)
    const kisi = db.tablo('pazarlama_contacts')[0]
    assert.equal(kisi.status, 'unsub')
    assert.ok(kisi.unsubscribed_at)
    assert.equal(db.tablo('pazarlama_send_queue')[0].status, 'cancelled')

    let resend = 0
    const r = await sendCalistir(sb, {
      fetchFn: (async () => { resend++; return new Response(JSON.stringify({ id: 're_1' }), { status: 200 }) }) as typeof fetch,
    })
    assert.equal(resend, 0)
    assert.equal(r.gonderilen, 0)
    assert.equal(db.tablo('pazarlama_touch_history').filter((t) => t.event === 'sent').length, 0)
  })

  it('sendCalistir one tick: two pending queue rows → one Resend call (per-message, not a batch)', async () => {
    function kisi(email: string) {
      const cid = id()
      db.ekle('pazarlama_contacts', {
        id: cid, email, email_norm: email,
        ad_soyad: 'Test Hekim', unvan: 'Uzm. Dr.', uzmanlik: 'Çocuk sağlığı',
        yan_dal: null, kurum: null, il: 'Ankara', telefon: null, orcid: null,
        data_quality_score: 80, segment: 'yuksek', status: 'cold',
        owner_agent: null, last_touch: null, next_action: new Date().toISOString(),
        intent_score: 0, demo_requested: false, trial_started: null, paid_at: null,
        unsubscribed_at: null, sequence_id: null, sequence_step_index: 1, source: 'test',
        created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
      })
      return cid
    }
    function kuyruk(cid: string) {
      db.ekle('pazarlama_send_queue', {
        id: id(), contact_id: cid, sequence_step_id: null,
        scheduled_at: new Date(Date.now() - 1000).toISOString(), status: 'pending',
        subject: 'Ayşe Kaya — Muayene Notu',
        body_html: '<p>Akıllı Meslektaşınız</p>',
        body_text: 'Akıllı Meslektaşınız Ayşe Kaya. Listeden çıkmak: https://x/unsub',
        video_id: null, a_b_variant: 'A', resend_id: null, skip_reason: null,
        created_at: new Date().toISOString(), sent_at: null,
      })
    }
    kuyruk(kisi('a@ornek.tr'))
    kuyruk(kisi('b@ornek.tr'))
    db.ekle('pazarlama_ayar', { anahtar: 'gonderim_acik', deger: true })
    db.ekle('pazarlama_ayar', { anahtar: 'warmup_started_at', deger: '2020-01-01T00:00:00.000Z' })
    db.ekle('pazarlama_brand_voice', {
      slug: 'tr-pediatri', gonderen_adres: 'Notya · İstanbul', kvkk_footer: 'listeden',
      video_map: {}, forbidden_words: [], preferred_phrases: [], onay_durumu: 'taslak',
    })
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    let resend = 0
    const r = await sendCalistir(sb, {
      fetchFn: (async () => { resend++; return new Response(JSON.stringify({ id: `re_${resend}` }), { status: 200 }) }) as typeof fetch,
    })
    assert.equal(resend, 1)
    assert.equal(r.gonderilen, 1)
    assert.equal(db.tablo('pazarlama_send_queue').filter((q) => q.status === 'sent').length, 1)
    assert.equal(db.tablo('pazarlama_send_queue').filter((q) => q.status === 'pending').length, 1)
  })

  it('sendCalistir writes send-time /ac and /tik into the stored queue HTML', async () => {
    const cid = id()
    db.ekle('pazarlama_contacts', {
      id: cid, email: 'hekim@ornek.tr', email_norm: 'hekim@ornek.tr',
      ad_soyad: 'Test Hekim', unvan: 'Uzm. Dr.', uzmanlik: 'Çocuk sağlığı',
      yan_dal: null, kurum: null, il: 'Ankara', telefon: null, orcid: null,
      data_quality_score: 80, segment: 'yuksek', status: 'cold',
      owner_agent: null, last_touch: null, next_action: new Date().toISOString(),
      intent_score: 0, demo_requested: false, trial_started: null, paid_at: null,
      unsubscribed_at: null, sequence_id: null, sequence_step_index: 1, source: 'test',
      created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    })
    db.ekle('pazarlama_send_queue', {
      id: id(), contact_id: cid, sequence_step_id: null,
      scheduled_at: new Date(Date.now() - 1000).toISOString(), status: 'pending',
      subject: 'Veliler hangi pediatristi tavsiye ediyor?',
      body_html: '<div><p><a href="https://www.notya.io/demo/grup?utm_source=email&amp;utm_medium=pazarlama&amp;utm_campaign=pediatri-gun0&amp;utm_content=a">demo</a></p><p><a href="https://www.notya.io/kayit?utm_source=email&amp;utm_medium=pazarlama&amp;utm_campaign=pediatri-gun0&amp;utm_content=a">kayit</a></p><p>listeden: https://www.notya.io/api/pazarlama/unsub?t=eski</p></div>',
      body_text: 'demo https://www.notya.io/demo/grup?utm_source=email&utm_medium=pazarlama&utm_campaign=pediatri-gun0&utm_content=a\nkayit https://www.notya.io/kayit?utm_source=email&utm_medium=pazarlama&utm_campaign=pediatri-gun0&utm_content=a\nlisteden: https://www.notya.io/api/pazarlama/unsub?t=eski',
      video_id: null, a_b_variant: 'A', resend_id: null, skip_reason: null,
      created_at: new Date().toISOString(), sent_at: null,
    })
    db.ekle('pazarlama_ayar', { anahtar: 'gonderim_acik', deger: true })
    db.ekle('pazarlama_ayar', { anahtar: 'warmup_started_at', deger: '2020-01-01T00:00:00.000Z' })
    db.ekle('pazarlama_brand_voice', {
      slug: 'tr-pediatri', gonderen_adres: 'Notya · İstanbul', kvkk_footer: 'listeden',
      video_map: {}, forbidden_words: [], preferred_phrases: [], onay_durumu: 'taslak',
    })
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    let htmlGiden = ''
    let replyTo = ''
    let from = ''
    const r = await sendCalistir(sb, {
      fetchFn: (async (_u: string | URL | Request, init?: RequestInit) => {
        const g = JSON.parse(String(init?.body || '{}')) as { html?: string; reply_to?: string; from?: string }
        htmlGiden = String(g.html || '')
        replyTo = String(g.reply_to || '')
        from = String(g.from || '')
        return new Response(JSON.stringify({ id: 're_stamp' }), { status: 200 })
      }) as typeof fetch,
    })
    assert.equal(r.gonderilen, 1)
    assert.equal(replyTo, 'drhanmamur@notya.io')
    assert.match(from, /merhaba@(notya|outreach\.notya)\.io/)
    assert.match(htmlGiden, /\/api\/pazarlama\/ac\?t=/)
    assert.match(htmlGiden, /\/api\/pazarlama\/tik\?t=/)
    const kayit = db.tablo('pazarlama_send_queue').find((q) => q.status === 'sent')
    assert.ok(kayit)
    assert.match(String(kayit.body_html), /\/api\/pazarlama\/ac\?t=/)
    assert.match(String(kayit.body_html), /\/api\/pazarlama\/tik\?t=/)
    assert.match(String(kayit.body_text), /\/api\/pazarlama\/tik\?t=/)
  })

  it('sendCalistir re-renders pending HTML from the live step before stamping /ac /tik', async () => {
    const cid = id()
    const seq = id()
    const step = id()
    db.ekle('pazarlama_sequences', { id: seq, slug: 'yuksek-7gun', ad: 'y', aktif: true })
    db.ekle('pazarlama_sequence_steps', {
      id: step, sequence_id: seq, sira: 1, delay_hours: 0,
      subject_template: TOHUM_GUN0_A_KONU, body_template: TOHUM_GUN0_A_GOVDE,
      video_id: null, a_b_variant: 'A', kanal: 'email',
    })
    db.ekle('pazarlama_contacts', {
      id: cid, email: 'hekim2@ornek.tr', email_norm: 'hekim2@ornek.tr',
      ad_soyad: 'Mehmet Yılmaz', unvan: 'Uzm. Dr.', uzmanlik: 'Çocuk sağlığı',
      yan_dal: null, kurum: null, il: 'Ankara', telefon: null, orcid: null,
      data_quality_score: 80, segment: 'yuksek', status: 'cold',
      owner_agent: null, last_touch: null, next_action: new Date().toISOString(),
      intent_score: 0, demo_requested: false, trial_started: null, paid_at: null,
      unsubscribed_at: null, sequence_id: seq, sequence_step_index: 1, source: 'test',
      created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    })
    db.ekle('pazarlama_send_queue', {
      id: id(), contact_id: cid, sequence_step_id: step,
      scheduled_at: new Date(Date.now() - 1000).toISOString(), status: 'pending',
      subject: 'eski konu',
      body_html: '<div><p>eski gövde kart gerekmez kayit</p></div>',
      body_text: 'eski gövde kart gerekmez kayit',
      video_id: null, a_b_variant: 'A', resend_id: null, skip_reason: null,
      created_at: new Date().toISOString(), sent_at: null,
    })
    db.ekle('pazarlama_ayar', { anahtar: 'gonderim_acik', deger: true })
    db.ekle('pazarlama_ayar', { anahtar: 'warmup_started_at', deger: '2020-01-01T00:00:00.000Z' })
    db.ekle('pazarlama_brand_voice', {
      slug: 'tr-pediatri', gonderen_adres: 'Notya · İstanbul', kvkk_footer: 'listeden',
      video_map: {}, forbidden_words: [], preferred_phrases: [], onay_durumu: 'taslak',
    })
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    let htmlGiden = ''
    const r = await sendCalistir(sb, {
      fetchFn: (async (_u: string | URL | Request, init?: RequestInit) => {
        const g = JSON.parse(String(init?.body || '{}')) as { html?: string; subject?: string }
        htmlGiden = String(g.html || '')
        assert.equal(g.subject, TOHUM_GUN0_A_KONU)
        return new Response(JSON.stringify({ id: 're_taze' }), { status: 200 })
      }) as typeof fetch,
    })
    assert.equal(r.gonderilen, 1)
    assert.match(htmlGiden, /15 günlük ücretsiz deneme/)
    assert.match(htmlGiden, /Akıllı Meslektaşınız/)
    assert.doesNotMatch(htmlGiden, /\/api\/pazarlama\/video\?/)
    assert.match(htmlGiden, /\/api\/pazarlama\/ac\?t=/)
    assert.match(htmlGiden, /\/api\/pazarlama\/tik\?t=/)
    assert.doesNotMatch(htmlGiden, /eski gövde/)
    assert.doesNotMatch(htmlGiden, /notya\.io\/kayit/)
    assert.doesNotMatch(htmlGiden, /cal\.com\/han-mamur-sugmbo\/demo-tr/)
    const kayit = db.tablo('pazarlama_send_queue').find((q) => q.status === 'sent')
    assert.ok(kayit)
    assert.equal(kayit.subject, TOHUM_GUN0_A_KONU)
    assert.equal(kayit.video_id, null)
    assert.match(String(kayit.body_html), /\/api\/pazarlama\/ac\?t=/)
    assert.match(String(kayit.body_html), /\/api\/pazarlama\/tik\?t=/)
  })
})

describe('sekmeSekenleriBastir', () => {
  it('cancels pending for bounced contacts and sets unsubscribed_at; does not touch a cold row', async () => {
    const db = new SahteVeritabani()
    const bounce = id()
    const cold = id()
    const now = new Date().toISOString()
    for (const [cid, email, status] of [
      [bounce, 'b@ornek.tr', 'bounced'],
      [cold, 'c@ornek.tr', 'cold'],
    ] as const) {
      db.ekle('pazarlama_contacts', {
        id: cid, email, email_norm: email, ad_soyad: 'Test', unvan: null, uzmanlik: null,
        yan_dal: null, kurum: null, il: null, telefon: null, orcid: null,
        data_quality_score: 50, segment: 'standart', status,
        owner_agent: null, last_touch: null, next_action: now,
        intent_score: 0, demo_requested: false, trial_started: null, paid_at: null,
        unsubscribed_at: null, sequence_id: null, sequence_step_index: 0, source: 'test',
        created_at: now, updated_at: now,
      })
      db.ekle('pazarlama_send_queue', {
        id: id(), contact_id: cid, sequence_step_id: null,
        scheduled_at: now, status: 'pending', sent_at: null,
        subject: 'x', body_html: 'x', body_text: 'x',
        video_id: null, a_b_variant: 'A', resend_id: null, skip_reason: null,
        created_at: now,
      })
    }
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const r = await sekmeSekenleriBastir(sb)
    assert.equal(r.kisi, 1)
    assert.equal(r.kuyruk, 1)
    const b = db.tablo('pazarlama_contacts').find((k) => k.id === bounce)
    const c = db.tablo('pazarlama_contacts').find((k) => k.id === cold)
    assert.equal(b?.status, 'bounced')
    assert.ok(b?.unsubscribed_at)
    assert.equal(c?.status, 'cold')
    assert.equal(c?.unsubscribed_at, null)
    assert.equal(db.tablo('pazarlama_send_queue').find((q) => q.contact_id === bounce)?.status, 'cancelled')
    assert.equal(db.tablo('pazarlama_send_queue').find((q) => q.contact_id === cold)?.status, 'pending')
  })
})
