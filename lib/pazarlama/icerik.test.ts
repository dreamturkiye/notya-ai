/**
 * PAZARLAMA-GUN0-AB — interpolator tokens, greeting fallback, production URLs, 50/50 Day 0.
 */
import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { SahteVeritabani } from '../security/testing/sahteSupabase'
import { nurtureCalistir } from './ajanlar'
import {
  adimSec, adParca, bosSelamlamaOnar, icerikUret, selamlamaYap, SELAMLAMA_YEDEK, soyadParca,
} from './icerik'
import { DEMO_CAL_URL, PAZARLAMA_KAYIT_YOL, pazarlamaUtm, SITE_KOKU } from './sabitler'
import {
  TOHUM_GUN0_A_GOVDE, TOHUM_GUN0_A_KONU, TOHUM_GUN0_B_GOVDE, TOHUM_GUN0_B_KONU,
  TOHUM_GUN0_VIDEO_ID, TOHUM_TAKIP_2_GOVDE, TOHUM_TAKIP_2_KONU, TOHUM_TAKIP_3_GOVDE, TOHUM_TAKIP_3_KONU,
} from './tohum'
import type { AdimSablonu } from './tipler'

process.env.PAZARLAMA_UNSUB_SECRET = 'x'.repeat(32)
delete process.env.NEXT_PUBLIC_DEMO_BOOKING_URL

const CID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

function adim(over: Partial<AdimSablonu> & { subject_template: string; body_template: string }): AdimSablonu {
  return {
    id: over.id || 's1',
    sequence_id: 'q1',
    sira: over.sira ?? 1,
    delay_hours: over.delay_hours ?? 0,
    video_id: over.video_id === undefined ? TOHUM_GUN0_VIDEO_ID : over.video_id,
    a_b_variant: over.a_b_variant ?? 'A',
    kanal: 'email',
    subject_template: over.subject_template,
    body_template: over.body_template,
  }
}

function uret(opts: {
  subject?: string
  body: string
  adSoyad?: string | null
  unvan?: string | null
  variant?: string | null
  sira?: number
}) {
  return icerikUret({
    adim: adim({
      sira: opts.sira ?? 1,
      a_b_variant: opts.variant ?? 'A',
      subject_template: opts.subject ?? TOHUM_GUN0_A_KONU,
      body_template: opts.body,
    }),
    adSoyad: opts.adSoyad === undefined ? 'Mehmet Yılmaz' : opts.adSoyad,
    unvan: opts.unvan === undefined ? 'Uzm. Dr.' : opts.unvan,
    kurum: null,
    il: null,
    contactId: CID,
  })
}

describe('jeton türevi — DB kolonları', () => {
  it('soyad ad_soyad son parçasıdır; tek parça soyad sayılmaz', () => {
    assert.equal(soyadParca('Ayşe Yılmaz'), 'Yılmaz')
    assert.equal(soyadParca('Mehmet Ali Kaya'), 'Kaya')
    assert.equal(soyadParca('Yılmaz'), '')
    assert.equal(soyadParca(null), '')
    assert.equal(soyadParca('  '), '')
    assert.equal(adParca('Ayşe Yılmaz'), 'Ayşe')
    assert.equal(adParca(null), '')
  })
  it('selamlama: soyad varsa Sayın Dr. {soyad}; yoksa Değerli Meslektaşım', () => {
    assert.equal(selamlamaYap('Ayşe Yılmaz'), 'Sayın Dr. Yılmaz')
    assert.equal(selamlamaYap(null), SELAMLAMA_YEDEK)
    assert.equal(selamlamaYap('Ayşe'), SELAMLAMA_YEDEK)
    assert.equal(SELAMLAMA_YEDEK, 'Değerli Meslektaşım')
    assert.match(SELAMLAMA_YEDEK, /ş/)
    assert.match(SELAMLAMA_YEDEK, /ı/)
  })
  it('bosSelamlamaOnar boş Dr. satırını yedekler', () => {
    assert.equal(bosSelamlamaOnar('Sayın Dr. ,\n\nMerhaba'), `${SELAMLAMA_YEDEK},\n\nMerhaba`)
    assert.equal(bosSelamlamaOnar('Sayın Dr. Yılmaz,'), 'Sayın Dr. Yılmaz,')
    assert.equal(bosSelamlamaOnar('Merhaba Dr. ,\n\nNot'), 'Merhaba Hocam,\n\nNot')
    assert.equal(bosSelamlamaOnar('Merhaba Dr. Ayşe,'), 'Merhaba Dr. Ayşe,')
  })
})

describe('Day 0 interpolasyon', () => {
  it('A: ad + Cal.com 1:1 + kayıt; /dene ve /demo/grup yok; boş Dr. yok', () => {
    const t = uret({ body: TOHUM_GUN0_A_GOVDE, variant: 'A' })
    assert.equal(t.subject, TOHUM_GUN0_A_KONU)
    assert.match(t.bodyText, /^Merhaba Dr\. Mehmet,/)
    assert.doesNotMatch(t.bodyText, /Merhaba Dr\.\s*,/)
    assert.doesNotMatch(t.bodyText, /\{\{/)
    const kayit = pazarlamaUtm(`${SITE_KOKU}${PAZARLAMA_KAYIT_YOL}`, { kampanya: 'pediatri-gun0', icerik: 'A' })
    const demo = pazarlamaUtm(DEMO_CAL_URL, { kampanya: 'pediatri-gun0', icerik: 'A' })
    assert.ok(t.bodyText.includes(kayit), t.bodyText)
    assert.ok(t.bodyText.includes(demo), t.bodyText)
    assert.doesNotMatch(t.bodyText, /\/api\/pazarlama\/video\?/)
    assert.doesNotMatch(t.bodyText, /notya\.io\/demo\/grup/)
    assert.doesNotMatch(t.bodyText, /notya\.io\/dene/)
    assert.ok(t.bodyText.includes(`${SITE_KOKU}/api/pazarlama/unsub?t=`))
    assert.match(t.bodyHtml, /<a href="https:\/\/www\.notya\.io\/kayit\?/)
    assert.match(t.bodyHtml, /<a href="https:\/\/cal\.com\/han-mamur-sugmbo\/demo-tr\?/)
    assert.doesNotMatch(t.bodyHtml, /<a href="https:\/\/www\.notya\.io\/demo\/grup\?/)
    assert.doesNotMatch(t.bodyHtml, /<a href="https:\/\/www\.notya\.io\/dene\?/)
    assert.match(t.bodyHtml, /<a href="https:\/\/www\.notya\.io\/api\/pazarlama\/unsub\?/)
    assert.match(t.bodyText, /15 dakikalık kısa bir demo/)
    assert.equal(t.variant, 'A')
  })
  it('B: konu ve açılış farklı; aynı üretim linkleri', () => {
    const t = uret({ subject: TOHUM_GUN0_B_KONU, body: TOHUM_GUN0_B_GOVDE, variant: 'B' })
    assert.equal(t.subject, TOHUM_GUN0_B_KONU)
    assert.match(t.bodyText, /Günün sonunda sizi bekleyen notlar/)
    assert.ok(t.bodyText.includes('utm_content=b'))
    assert.ok(t.bodyText.includes('utm_campaign=pediatri-gun0'))
    assert.match(t.bodyText, /cal\.com\/han-mamur-sugmbo\/demo-tr/)
    assert.match(t.bodyText, /notya\.io\/kayit/)
  })
  it('ad yok → Merhaba Hocam; tek ad → Merhaba Dr. {ad}; boş Dr. kalmaz', () => {
    for (const adSoyad of [null, '', '  ']) {
      const t = uret({ body: TOHUM_GUN0_A_GOVDE, adSoyad, unvan: null })
      assert.match(t.bodyText, /^Merhaba Hocam,/)
      assert.doesNotMatch(t.bodyText, /Merhaba Dr\.\s*,/)
    }
    const tek = uret({ body: TOHUM_GUN0_A_GOVDE, adSoyad: 'Ayşe', unvan: null })
    assert.match(tek.bodyText, /^Merhaba Dr\. Ayşe,/)
  })
  it('{{unvan}} {{ad_soyad}} {{soyad}} boşken uydurma unvan basılmaz', () => {
    const t = icerikUret({
      adim: adim({
        subject_template: '{{unvan}} {{ad}} {{soyad}}',
        body_template: 'x {{unvan}} / {{ad_soyad}} / {{soyad}} / {{selamlama}}',
      }),
      adSoyad: null,
      unvan: null,
      kurum: null,
      il: null,
      contactId: CID,
    })
    assert.equal(t.subject, '')
    assert.equal(t.bodyText, `x  /  /  / ${SELAMLAMA_YEDEK}`)
  })
  it('{{demo}} Gökhan\'ın Cal.com 1:1\'idir (grup sayfası değil)', () => {
    const t = uret({ body: '{{demo}}' })
    assert.ok(t.bodyText.startsWith(`${DEMO_CAL_URL}?`))
    assert.doesNotMatch(t.bodyText, /notya\.io\/demo\/grup/)
  })
})

describe('50/50 Day 0 adimSec', () => {
  const A = adim({ id: 'aa', a_b_variant: 'A', subject_template: 'A', body_template: 'A' })
  const B = adim({ id: 'bb', a_b_variant: 'B', subject_template: 'B', body_template: 'B' })
  it('son 8 hex çift → A, tek → B (sıralı A sonra B)', () => {
    const cift = '00000000-0000-4000-8000-000000000000'
    const tek = '00000000-0000-4000-8000-000000000001'
    assert.equal(adimSec([B, A], 1, cift)?.a_b_variant, 'A')
    assert.equal(adimSec([B, A], 1, tek)?.a_b_variant, 'B')
  })
  it('öldürülen varyantı atlar', () => {
    const tek = '00000000-0000-4000-8000-000000000001'
    assert.equal(adimSec([A, B], 1, tek, new Set(['bb']))?.a_b_variant, 'A')
  })
})

describe('nurture Day 0 50/50 kuyruğa yazar; gönderim kapalı kalır', () => {
  let db: SahteVeritabani
  beforeEach(() => { db = new SahteVeritabani() })

  it('iki kişi A ve B alır; gonderim_acik dokunulmaz', async () => {
    const seq = '11111111-1111-4111-8111-111111111111'
    const stepA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
    const stepB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
    db.ekle('pazarlama_sequences', { id: seq, slug: 'yuksek-7gun', ad: 'y', aktif: true })
    db.ekle('pazarlama_sequence_steps', {
      id: stepA, sequence_id: seq, sira: 1, delay_hours: 0,
      subject_template: TOHUM_GUN0_A_KONU, body_template: TOHUM_GUN0_A_GOVDE,
      video_id: TOHUM_GUN0_VIDEO_ID, a_b_variant: 'A', kanal: 'email',
    })
    db.ekle('pazarlama_sequence_steps', {
      id: stepB, sequence_id: seq, sira: 1, delay_hours: 0,
      subject_template: TOHUM_GUN0_B_KONU, body_template: TOHUM_GUN0_B_GOVDE,
      video_id: TOHUM_GUN0_VIDEO_ID, a_b_variant: 'B', kanal: 'email',
    })
    db.ekle('pazarlama_brand_voice', {
      slug: 'tr-pediatri', gonderen_adres: 'Notya · İstanbul', kvkk_footer: 'listeden',
      video_map: {}, forbidden_words: [], preferred_phrases: [], onay_durumu: 'taslak',
    })
    db.ekle('pazarlama_ayar', { anahtar: 'gonderim_acik', deger: false })
    const cA = '00000000-0000-4000-8000-000000000000'
    const cB = '00000000-0000-4000-8000-000000000001'
    const now = new Date().toISOString()
    for (const [id, email, ad] of [
      [cA, 'a@ornek.tr', 'Ali Yılmaz'],
      [cB, 'b@ornek.tr', 'Ayşe Kaya'],
    ] as const) {
      db.ekle('pazarlama_contacts', {
        id, email, email_norm: email, ad_soyad: ad, unvan: 'Uzm. Dr.',
        uzmanlik: 'Pediatri', yan_dal: null, kurum: null, il: null, telefon: null, orcid: null,
        data_quality_score: 80, segment: 'yuksek', status: 'cold',
        owner_agent: null, last_touch: null, next_action: now,
        intent_score: 0, demo_requested: false, trial_started: null, paid_at: null,
        unsubscribed_at: null, sequence_id: seq, sequence_step_index: 0, source: 'test',
        created_at: now, updated_at: now,
      })
    }
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const r = await nurtureCalistir(sb, 10)
    assert.equal(r.kuyruk, 2)
    const kuyruk = db.tablo('pazarlama_send_queue')
    const varyantlar = kuyruk.map((k) => k.a_b_variant).sort()
    assert.deepEqual(varyantlar, ['A', 'B'])
    assert.equal(db.tablo('pazarlama_ayar').find((a) => a.anahtar === 'gonderim_acik')?.deger, false)
    for (const k of kuyruk) {
      assert.doesNotMatch(String(k.body_text), /\/api\/pazarlama\/video\?/)
      assert.match(String(k.body_text), /\/api\/pazarlama\/unsub\?/)
      assert.match(String(k.body_text), /cal\.com\/han-mamur-sugmbo\/demo-tr/)
      assert.match(String(k.body_text), /notya\.io\/kayit/)
      assert.doesNotMatch(String(k.body_text), /notya\.io\/demo\/grup/)
      assert.doesNotMatch(String(k.body_text), /notya\.io\/dene/)
      assert.doesNotMatch(String(k.body_text), /Merhaba Dr\.\s*,/)
    }
  })
})

describe('takip 2–3 interpolasyon', () => {
  it('sira 2: Merhaba Dr. {ad} + Cal.com birincil + kayıt; boş adda Hocam', () => {
    const t = uret({ subject: TOHUM_TAKIP_2_KONU, body: TOHUM_TAKIP_2_GOVDE, sira: 2, variant: 'A' })
    assert.equal(t.subject, TOHUM_TAKIP_2_KONU)
    assert.match(t.bodyText, /^Merhaba Dr\. Mehmet,/)
    const kayit = pazarlamaUtm(`${SITE_KOKU}${PAZARLAMA_KAYIT_YOL}`, { kampanya: 'pediatri-s2', icerik: 'A' })
    const demo = pazarlamaUtm(DEMO_CAL_URL, { kampanya: 'pediatri-s2', icerik: 'A' })
    assert.ok(t.bodyText.includes(kayit), t.bodyText)
    assert.ok(t.bodyText.includes(demo), t.bodyText)
    assert.doesNotMatch(t.bodyText, /\/api\/pazarlama\/video\?/)
    assert.doesNotMatch(t.bodyText, /90 saniyede görün/)
    assert.ok(t.bodyText.includes(`${SITE_KOKU}/api/pazarlama/unsub?t=`))
    assert.doesNotMatch(t.bodyText, /\{\{/)
    const bos = uret({ subject: TOHUM_TAKIP_2_KONU, body: TOHUM_TAKIP_2_GOVDE, sira: 2, adSoyad: null, unvan: null })
    assert.match(bos.bodyText, /^Merhaba Hocam,/)
    assert.doesNotMatch(bos.bodyText, /Merhaba Dr\.\s*,/)
  })
  it('sira 3: son hatırlatma; demo birincil, kayıt durur; boş adda konu Dr. düşer', () => {
    const t = uret({ subject: TOHUM_TAKIP_3_KONU, body: TOHUM_TAKIP_3_GOVDE, sira: 3, variant: 'A' })
    assert.equal(t.subject, 'Son bir not, Dr. Mehmet')
    assert.match(t.bodyText, /bu son hatırlatmam olsun/)
    assert.ok(t.bodyText.includes('utm_campaign=pediatri-s3'))
    assert.match(t.bodyHtml, /<a href="https:\/\/cal\.com\/han-mamur-sugmbo\/demo-tr\?/)
    assert.match(t.bodyHtml, /<a href="https:\/\/www\.notya\.io\/kayit\?/)
    assert.doesNotMatch(t.bodyText, /3–10 meslektaş/)
    assert.doesNotMatch(t.bodyText, /grup bakış/)
    const bos = uret({ subject: TOHUM_TAKIP_3_KONU, body: TOHUM_TAKIP_3_GOVDE, sira: 3, adSoyad: null, unvan: null })
    assert.equal(bos.subject, 'Son bir not')
    assert.match(bos.bodyText, /^Merhaba Hocam,/)
  })
})

describe('nurture sira 2 ilgi beklemez; sira 3 son adımdır', () => {
  let db: SahteVeritabani
  beforeEach(() => { db = new SahteVeritabani() })

  it('Day 0 sonrası herkese sira 2 yazar; sira 3 sonrası next_action kapanır; gönderim kapalı', async () => {
    const seq = '11111111-1111-4111-8111-111111111111'
    const step1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
    const step2 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2'
    const step3 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3'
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
    db.ekle('pazarlama_sequence_steps', {
      id: step3, sequence_id: seq, sira: 3, delay_hours: 120,
      subject_template: TOHUM_TAKIP_3_KONU, body_template: TOHUM_TAKIP_3_GOVDE,
      video_id: null, a_b_variant: 'A', kanal: 'email',
    })
    db.ekle('pazarlama_brand_voice', {
      slug: 'tr-pediatri', gonderen_adres: 'Notya · İstanbul', kvkk_footer: 'listeden',
      video_map: {}, forbidden_words: [], preferred_phrases: [], onay_durumu: 'taslak',
    })
    db.ekle('pazarlama_ayar', { anahtar: 'gonderim_acik', deger: false })
    const cid = '00000000-0000-4000-8000-000000000000'
    const now = new Date().toISOString()
    const gun0Sent = '2026-11-20T10:00:00.000Z'
    db.ekle('pazarlama_contacts', {
      id: cid, email: 'a@ornek.tr', email_norm: 'a@ornek.tr', ad_soyad: 'Ali Yılmaz', unvan: 'Uzm. Dr.',
      uzmanlik: 'Pediatri', yan_dal: null, kurum: null, il: null, telefon: null, orcid: null,
      data_quality_score: 80, segment: 'yuksek', status: 'cold',
      owner_agent: null, last_touch: gun0Sent, next_action: now,
      intent_score: 0, demo_requested: false, trial_started: null, paid_at: null,
      unsubscribed_at: null, sequence_id: seq, sequence_step_index: 1, source: 'test',
      created_at: now, updated_at: now,
    })
    db.ekle('pazarlama_send_queue', {
      id: 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
      contact_id: cid, sequence_step_id: step1,
      scheduled_at: gun0Sent, status: 'sent', sent_at: gun0Sent,
      subject: TOHUM_GUN0_A_KONU, body_html: '<p>x</p>', body_text: 'x',
      video_id: null, a_b_variant: 'A', resend_id: 're_gun0', skip_reason: null,
      created_at: gun0Sent,
    })
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const r2 = await nurtureCalistir(sb, 10)
    assert.equal(r2.kuyruk, 1)
    const k2 = db.tablo('pazarlama_send_queue').find((k) => k.sequence_step_id === step2)
    assert.ok(k2)
    assert.equal(k2.sequence_step_id, step2)
    assert.match(String(k2.subject), /Notları Ayşe yazsın/)
    assert.match(String(k2.body_text), /notya\.io\/kayit/)
    const kisi2 = db.tablo('pazarlama_contacts')[0]
    assert.equal(kisi2.sequence_step_index, 2)
    assert.equal(kisi2.next_action, null)

    db.tablo('pazarlama_contacts')[0].next_action = new Date().toISOString()
    const r3 = await nurtureCalistir(sb, 10)
    assert.equal(r3.kuyruk, 1)
    const k3 = db.tablo('pazarlama_send_queue').find((k) => k.sequence_step_id === step3)
    assert.ok(k3)
    assert.match(String(k3?.subject), /Son bir not, Dr\. Ali/)
    const kisi3 = db.tablo('pazarlama_contacts')[0]
    assert.equal(kisi3.sequence_step_index, 3)
    assert.equal(kisi3.next_action, null)
    assert.equal(db.tablo('pazarlama_ayar').find((a) => a.anahtar === 'gonderim_acik')?.deger, false)
  })
})
