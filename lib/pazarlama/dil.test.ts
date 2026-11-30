/**
 * PAZARLAMA-AJAN-01 — language lock: outreach copy never uses AI / yapay zeka / artificial intelligence / SOAP.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { dilTemizMi, metinleriTara, yasakliEslesmeler } from './dil'
import { icerikUret } from './icerik'
import { PAZARLAMA_DEMO_YOL, PAZARLAMA_KAYIT_YOL, SITE_KOKU } from './sabitler'
import { TOHUM_ADIMLAR, TOHUM_KVKK, TOHUM_LINKEDIN_TASLAK, TOHUM_WHATSAPP_TASLAK } from './tohum'

process.env.PAZARLAMA_UNSUB_SECRET = 'x'.repeat(32)

describe('yasakliEslesmeler', () => {
  it('yakalar: AI (kelime), yapay zeka, artificial intelligence, SOAP', () => {
    assert.deepEqual(yasakliEslesmeler('Our AI tool'), ['AI'])
    assert.ok(yasakliEslesmeler('yapay zeka asistanı').includes('yapay zeka'))
    assert.ok(yasakliEslesmeler('Artificial Intelligence').includes('artificial intelligence'))
    assert.ok(yasakliEslesmeler('SOAP notu').includes('SOAP'))
  })
  it('email / Ayşe / Muayene Notu temiz', () => {
    assert.equal(dilTemizMi('e-posta ile Muayene Notu — Akıllı Meslektaşınız Ayşe Kaya'), true)
    assert.equal(yasakliEslesmeler('wait for the mail').length, 0)
  })
})

describe('tohum kopyası', () => {
  it('bütün taslak adımlar ve kanallar dil kilidine uyar', () => {
    const metinler = [
      ...TOHUM_ADIMLAR.flatMap((a) => [a.subject, a.body]),
      TOHUM_KVKK,
      TOHUM_WHATSAPP_TASLAK,
      TOHUM_LINKEDIN_TASLAK,
    ]
    const t = metinleriTara(metinler)
    assert.deepEqual(t.kirli, [])
    for (const a of TOHUM_ADIMLAR) {
      assert.match(a.body, /Ayşe Kaya|Akıllı Meslektaşınız|Muayene Notu/)
      assert.match(a.body, /\{\{unsub\}\}/)
    }
  })
  it('kişiselleştirilmiş çıktı da temiz', () => {
    const a = TOHUM_ADIMLAR.find((x) => x.dizi === 'yuksek-7gun' && x.sira === 1 && x.a_b_variant === 'A')
    assert.ok(a)
    const t = icerikUret({
      adim: {
        id: 's1', sequence_id: 'q1', sira: a.sira, delay_hours: a.delay_hours,
        subject_template: a.subject, body_template: a.body, video_id: a.video_id, a_b_variant: 'A', kanal: 'email',
      },
      adSoyad: 'Ayşe Yılmaz',
      unvan: 'Uzm. Dr.',
      kurum: 'Özel Muayenehane',
      il: 'İzmir',
      contactId: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
    })
    assert.equal(dilTemizMi(t.subject + '\n' + t.bodyText), true)
    assert.equal(t.subject, 'Veliler hangi pediatristi tavsiye ediyor?')
    assert.match(t.bodyText, /Sayın Dr\. Yılmaz/)
    assert.match(t.bodyText, /Akıllı Meslektaşınız/)
    assert.match(t.bodyText, /Muayene Notu/)
    assert.doesNotMatch(t.bodyText, /\bSOAP\b/i)
  })
  it('Day 0 A ve B her iki dizide de tohumda durur', () => {
    const gun0 = TOHUM_ADIMLAR.filter((a) => a.sira === 1)
    assert.equal(gun0.length, 4)
    assert.deepEqual(
      gun0.map((a) => `${a.dizi}:${a.a_b_variant}`).sort(),
      ['standart-15gun:A', 'standart-15gun:B', 'yuksek-7gun:A', 'yuksek-7gun:B'],
    )
  })
  it('{{demo}} is the group class page and {{kayit}} is the trial; inline https links become anchors', () => {
    const t = icerikUret({
      adim: {
        id: 's1', sequence_id: 'q1', sira: 1, delay_hours: 0,
        subject_template: 'Bakış', body_template: 'Haftalık sayım sınırlı: {{demo}}\n\nKart gerekmez: {{kayit}}',
        video_id: null, a_b_variant: 'A', kanal: 'email',
      },
      adSoyad: 'Ayşe Yılmaz',
      unvan: 'Uzm. Dr.',
      kurum: null,
      il: null,
      contactId: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
    })
    assert.ok(t.bodyText.includes(`${SITE_KOKU}${PAZARLAMA_DEMO_YOL}?utm_source=email`))
    assert.ok(t.bodyText.includes(`${SITE_KOKU}${PAZARLAMA_KAYIT_YOL}?utm_source=email`))
    assert.match(t.bodyHtml, /<a href="https:\/\/www\.notya\.io\/demo\/grup\?[^"]+">https:\/\/www\.notya\.io\/demo\/grup\?/)
    assert.match(t.bodyHtml, /<a href="https:\/\/www\.notya\.io\/kayit\?[^"]+">https:\/\/www\.notya\.io\/kayit\?/)
    assert.doesNotMatch(t.bodyText, /han-mamur-sugmbo\/demo-tr[^-]/)
  })
})

describe('migration 218 tohum gövdesi', () => {
  it('SQL tohum metinleri (brand_voice yasak listesi hariç) dil kilidine uyar', () => {
    const sql = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../db/migrations/218_pazarlama_crm.sql'), 'utf8')
    const govde = sql
      .replace(/forbidden_words jsonb[\s\S]*?preferred_phrases/g, 'preferred_phrases')
      .replace(/\['yapay zeka'[\s\S]*?chatgpt'\]/g, '[]')
      .replace(/"yapay zeka","yapay zekâ","artificial intelligence","soap","chatbot","chatgpt"/g, '')
    const t = metinleriTara([govde])
    assert.deepEqual(t.kirli, [])
    assert.match(sql, /Akıllı Meslektaşınız/)
    assert.match(sql, /Ayşe Kaya/)
    assert.match(sql, /Muayene Notu/)
  })
})

describe('migration 219 Day 0 A/B', () => {
  const sql = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../db/migrations/219_pazarlama_gun0_ab.sql'), 'utf8')
  it('Kaan konuları, jetonlar, dil kilidi; gönderim açılmaz', () => {
    assert.match(sql, /Veliler hangi pediatristi tavsiye ediyor\?/)
    assert.match(sql, /Muayene biter, not hazırdır/)
    assert.match(sql, /\{\{soyad\}\}/)
    assert.match(sql, /\{\{demo\}\}/)
    assert.match(sql, /\{\{kayit\}\}/)
    assert.match(sql, /\{\{unsub\}\}/)
    assert.match(sql, /\{\{selamlama\}\}/)
    assert.doesNotMatch(sql, /pazarlama_ayar[\s\S]{0,200}gonderim_acik/)
    assert.doesNotMatch(sql, /gonderim_acik['"]?\s*,\s*'?true/)
    const t = metinleriTara([sql])
    assert.deepEqual(t.kirli, [])
  })
})
