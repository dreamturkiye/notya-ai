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
import { PAZARLAMA_KAYIT_YOL, SITE_KOKU } from './sabitler'
import {
  TOHUM_ADIMLAR, TOHUM_GUN0_A_GOVDE, TOHUM_GUN0_VIDEO_ID, TOHUM_KVKK, TOHUM_LINKEDIN_TASLAK,
  TOHUM_TAKIP_2_GOVDE, TOHUM_TAKIP_2_KONU, TOHUM_TAKIP_3_GOVDE, TOHUM_TAKIP_3_KONU,
  TOHUM_TAKIP_GECIKME, TOHUM_WHATSAPP_TASLAK, tohumKelimeSayisi,
} from './tohum'
import { TANITIM_VIDEOSU } from './videolar'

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
    assert.equal(t.subject, "Doktor doktora: Notya'yı 15 dakikada birlikte görelim mi?")
    assert.match(t.bodyText, /Merhaba Dr\. Ayşe/)
    assert.match(t.bodyText, /Akıllı Meslektaşınız/)
    assert.match(t.bodyText, /Muayene Notu/)
    assert.match(t.bodyText, /Ayşe Kaya/)
    assert.match(t.bodyText, /cal\.com\/han-mamur-sugmbo\/demo-tr/)
    assert.match(t.bodyText, /notya\.io\/kayit/)
    assert.doesNotMatch(t.bodyText, /notya\.io\/demo\/grup/)
    assert.doesNotMatch(t.bodyText, /notya\.io\/dene/)
    assert.doesNotMatch(t.bodyText, /\/api\/pazarlama\/video\?/)
    assert.doesNotMatch(t.bodyText, /\bSOAP\b/i)
    assert.doesNotMatch(t.bodyText, /yapay zek/)
    assert.doesNotMatch(t.bodyText, /@NotyaAI/)
    assert.doesNotMatch(t.bodyText, /14 gün/)
  })
  it('Day 0 A ve B her iki dizide de tohumda durur', () => {
    const gun0 = TOHUM_ADIMLAR.filter((a) => a.sira === 1)
    assert.equal(gun0.length, 4)
    assert.deepEqual(
      gun0.map((a) => `${a.dizi}:${a.a_b_variant}`).sort(),
      ['standart-15gun:A', 'standart-15gun:B', 'yuksek-7gun:A', 'yuksek-7gun:B'],
    )
    assert.equal(TOHUM_GUN0_VIDEO_ID, TANITIM_VIDEOSU.id)
    for (const a of gun0) {
      assert.equal(a.video_id, null)
      assert.doesNotMatch(a.body, /\{\{video\}\}/)
      assert.doesNotMatch(a.body, /\{\{dene\}\}/)
      assert.match(a.body, /\{\{unsub\}\}/)
      assert.match(a.body, /\{\{demo\}\}/)
      assert.match(a.body, /\{\{kayit\}\}/)
      const n = tohumKelimeSayisi(a.body)
      assert.ok(n >= 70 && n <= 160, `${a.dizi}:${a.a_b_variant} ${n} words`)
    }
  })
  it('{{demo}} is Gökhan\'s Cal.com 1:1 and {{kayit}} is the trial; leftover {{dene}} expands to /kayit', () => {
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
    assert.ok(t.bodyText.includes('https://cal.com/han-mamur-sugmbo/demo-tr?utm_source=email'))
    assert.ok(t.bodyText.includes(`${SITE_KOKU}${PAZARLAMA_KAYIT_YOL}?utm_source=email`))
    assert.match(t.bodyHtml, /<a href="https:\/\/cal\.com\/han-mamur-sugmbo\/demo-tr\?[^"]+">https:\/\/cal\.com\/han-mamur-sugmbo\/demo-tr\?/)
    assert.match(t.bodyHtml, /<a href="https:\/\/www\.notya\.io\/kayit\?[^"]+">https:\/\/www\.notya\.io\/kayit\?/)
    assert.doesNotMatch(t.bodyText, /notya\.io\/demo\/grup/)
    const dene = icerikUret({
      adim: {
        id: 's1', sequence_id: 'q1', sira: 1, delay_hours: 0,
        subject_template: 'x', body_template: '{{dene}}',
        video_id: null, a_b_variant: 'A', kanal: 'email',
      },
      adSoyad: null, unvan: null, kurum: null, il: null,
      contactId: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
    })
    assert.ok(dene.bodyText.includes(`${SITE_KOKU}${PAZARLAMA_KAYIT_YOL}?`))
    assert.doesNotMatch(dene.bodyText, /notya\.io\/dene/)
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

describe('takip e-posta 2 ve 3', () => {
  it('her dizide yalnız sira 1–3; 7 gün D2/D5, 15 gün D5/D12', () => {
    assert.equal(TOHUM_ADIMLAR.length, 8)
    assert.equal(TOHUM_ADIMLAR.filter((a) => a.sira >= 4).length, 0)
    assert.equal(TOHUM_TAKIP_GECIKME['yuksek-7gun'][2], 48)
    assert.equal(TOHUM_TAKIP_GECIKME['yuksek-7gun'][3], 120)
    assert.equal(TOHUM_TAKIP_GECIKME['standart-15gun'][2], 120)
    assert.equal(TOHUM_TAKIP_GECIKME['standart-15gun'][3], 288)
    for (const dizi of ['yuksek-7gun', 'standart-15gun'] as const) {
      const iki = TOHUM_ADIMLAR.find((a) => a.dizi === dizi && a.sira === 2)
      const uc = TOHUM_ADIMLAR.find((a) => a.dizi === dizi && a.sira === 3)
      assert.equal(iki?.delay_hours, TOHUM_TAKIP_GECIKME[dizi][2])
      assert.equal(uc?.delay_hours, TOHUM_TAKIP_GECIKME[dizi][3])
      assert.equal(iki?.video_id, null)
      assert.equal(uc?.video_id, null)
      assert.equal(iki?.subject, TOHUM_TAKIP_2_KONU)
      assert.equal(uc?.subject, TOHUM_TAKIP_3_KONU)
      assert.equal(iki?.body, TOHUM_TAKIP_2_GOVDE)
      assert.equal(uc?.body, TOHUM_TAKIP_3_GOVDE)
    }
  })
  it('Day 0 gövdesini tekrar etmez; demo/kayıt/unsub ve ad jetonları durur', () => {
    for (const govde of [TOHUM_TAKIP_2_GOVDE, TOHUM_TAKIP_3_GOVDE]) {
      assert.match(govde, /Merhaba Dr\. \{\{ad\}\}/)
      assert.match(govde, /\{\{demo\}\}/)
      assert.match(govde, /\{\{kayit\}\}/)
      assert.match(govde, /\{\{unsub\}\}/)
      assert.doesNotMatch(govde, /\{\{video\}\}/)
      assert.doesNotMatch(govde, /\{\{dene\}\}/)
      assert.doesNotMatch(govde, /Veliler bir pediatristi/)
      assert.doesNotMatch(govde, /Şişli Memorial/)
      assert.doesNotMatch(govde, /Yenidoğan Yoğun Bakım/)
      assert.doesNotMatch(govde, /90 saniyede görün/)
      assert.doesNotMatch(govde, /Sizi Notya'yı 15 gün boyunca/)
    }
    assert.match(TOHUM_GUN0_A_GOVDE, /15 günlük ücretsiz deneme/)
    assert.ok(tohumKelimeSayisi(TOHUM_TAKIP_2_GOVDE) >= 40)
    assert.match(TOHUM_TAKIP_2_KONU, /Notları Ayşe yazsın/)
    assert.match(TOHUM_TAKIP_3_KONU, /Son bir not, Dr\. \{\{ad\}\}/)
    assert.doesNotMatch(TOHUM_TAKIP_3_GOVDE, /3–10 meslektaş/)
    assert.doesNotMatch(TOHUM_TAKIP_3_GOVDE, /grup bakış/)
    assert.notEqual(TOHUM_TAKIP_2_GOVDE, TOHUM_GUN0_A_GOVDE)
  })
})

describe('migration 225 Day 0 conversion copy', () => {
  const sql = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../db/migrations/225_pazarlama_gun0_donusum.sql'), 'utf8')
  it('one CTA, video id, dil kilidi; gönderim ve 10/h dokunulmaz', () => {
    assert.match(sql, /Veliler hangi pediatristi tavsiye ediyor\?/)
    assert.match(sql, /Muayene biter, not hazırdır/)
    assert.match(sql, /7q7HCNkEot0/)
    assert.match(sql, /\{\{video\}\}/)
    assert.match(sql, /\{\{demo\}\}/)
    assert.match(sql, /\{\{unsub\}\}/)
    assert.doesNotMatch(sql, /\{\{kayit\}\}/)
    assert.doesNotMatch(sql, /update[\s\S]{0,80}saatlik_tavan/)
    assert.doesNotMatch(sql, /pazarlama_ayar[\s\S]{0,200}gonderim_acik/)
    assert.doesNotMatch(sql, /gonderim_acik['"]?\s*,\s*'?true/)
    const t = metinleriTara([sql])
    assert.deepEqual(t.kirli, [])
  })
})

describe('migration 243 conversion P0 + Day 0 A trim', () => {
  const sql = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../db/migrations/243_pazarlama_donusum_p0.sql'), 'utf8')
  it('funnel table + A benefit subject + FU2 video-first; gönderim ve 10/h dokunulmaz', () => {
    assert.match(sql, /pazarlama_funnel_events/)
    assert.match(sql, /Muayeneden sonra not sizi beklemesin/)
    assert.match(sql, /90 saniyede görün/)
    assert.match(sql, /7q7HCNkEot0/)
    assert.match(sql, /a_b_variant = 'A'/)
    assert.doesNotMatch(sql, /a_b_variant = 'B'/)
    assert.doesNotMatch(sql, /update[\s\S]{0,80}saatlik_tavan/)
    assert.doesNotMatch(sql, /pazarlama_ayar[\s\S]{0,200}gonderim_acik/)
    assert.doesNotMatch(sql, /gonderim_acik['"]?\s*,\s*'?true/)
    assert.doesNotMatch(sql, /yapay zek/)
    assert.doesNotMatch(sql, /@NotyaAI/)
    const t = metinleriTara([sql])
    assert.deepEqual(t.kirli, [])
  })
})

describe('migration 246 FU2/FU3 Gökhan letters', () => {
  const sql = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../db/migrations/246_pazarlama_fu23_gokhan.sql'), 'utf8')
  it('FU2/FU3 Cal.com letters; video retired; gönderim ve 10/h dokunulmaz', () => {
    assert.match(sql, /Notları Ayşe yazsın — 15 dakikada göstereyim/)
    assert.match(sql, /Son bir not, Dr\. \{\{ad\}\}/)
    assert.match(sql, /Merhaba Dr\. \{\{ad\}\}/)
    assert.match(sql, /\{\{demo\}\}/)
    assert.match(sql, /\{\{kayit\}\}/)
    assert.match(sql, /\{\{unsub\}\}/)
    assert.match(sql, /video_id = null/)
    assert.doesNotMatch(sql, /\{\{video\}\}/)
    assert.doesNotMatch(sql, /\{\{dene\}\}/)
    assert.doesNotMatch(sql, /sira = 1/)
    assert.doesNotMatch(sql, /update[\s\S]{0,80}saatlik_tavan/)
    assert.doesNotMatch(sql, /pazarlama_ayar[\s\S]{0,200}gonderim_acik/)
    assert.doesNotMatch(sql, /gonderim_acik['"]?\s*,\s*'?true/)
    assert.doesNotMatch(sql, /yapay zek/)
    assert.doesNotMatch(sql, /@NotyaAI/)
    const t = metinleriTara([sql])
    assert.deepEqual(t.kirli, [])
  })
})

describe('migration 245 post-click', () => {
  const sql = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../db/migrations/245_pazarlama_post_click.sql'), 'utf8')
  it('Day 0 A/B Cal.com letter + {{dene}} retired + click funnel; gönderim ve 10/h dokunulmaz', () => {
    assert.match(sql, /Doktor doktora: Notya'yı 15 dakikada birlikte görelim mi\?/)
    assert.match(sql, /Muayene notlarını bu akşam siz yazmayın/)
    assert.match(sql, /Merhaba Dr\. \{\{ad\}\}/)
    assert.match(sql, /\{\{demo\}\}/)
    assert.match(sql, /\{\{kayit\}\}/)
    assert.match(sql, /\{\{unsub\}\}/)
    assert.match(sql, /adim in \('gorunum', 'odak', 'gonder', 'hata', 'basari', 'click'\)/)
    assert.match(sql, /status = 'bounced'/)
    assert.doesNotMatch(sql, /\{\{dene\}\}/)
    assert.doesNotMatch(sql, /update[\s\S]{0,80}saatlik_tavan/)
    assert.doesNotMatch(sql, /pazarlama_ayar[\s\S]{0,200}gonderim_acik/)
    assert.doesNotMatch(sql, /gonderim_acik['"]?\s*,\s*'?true/)
    assert.doesNotMatch(sql, /yapay zek/)
    assert.doesNotMatch(sql, /@NotyaAI/)
    const t = metinleriTara([sql])
    assert.deepEqual(t.kirli, [])
  })
})

describe('migration 240 Gökhan Day 0 A', () => {
  const sql = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../db/migrations/240_pazarlama_gokhan_davet.sql'), 'utf8')
  it('A trial letter + FU3 1:1; B untouched; dil kilidi; gönderim ve 10/h dokunulmaz', () => {
    assert.match(sql, /Sizi Notya'yı denemeye davet ediyorum/)
    assert.match(sql, /\{\{kayit\}\}/)
    assert.match(sql, /\{\{video\}\}/)
    assert.match(sql, /\{\{selamlama\}\}/)
    assert.match(sql, /15 gün boyunca/)
    assert.match(sql, /e-postayı yanıtlayarak/)
    assert.match(sql, /30 dakikalık bakış yerleri sınırlı/)
    assert.doesNotMatch(sql, /Veliler hangi pediatristi/)
    assert.doesNotMatch(sql, /yapay zek/)
    assert.doesNotMatch(sql, /@NotyaAI/)
    assert.doesNotMatch(sql, /14 gün/)
    assert.doesNotMatch(sql, /3–10 meslektaş/)
    assert.doesNotMatch(sql, /a_b_variant = 'B'/)
    assert.doesNotMatch(sql, /update[\s\S]{0,80}saatlik_tavan/)
    assert.doesNotMatch(sql, /pazarlama_ayar[\s\S]{0,200}gonderim_acik/)
    assert.doesNotMatch(sql, /gonderim_acik['"]?\s*,\s*'?true/)
    const t = metinleriTara([sql])
    assert.deepEqual(t.kirli, [])
  })
})

describe('migration 221 takip 2–3', () => {
  const sql = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../db/migrations/221_pazarlama_takip_2_3.sql'), 'utf8')
  it('konu, gecikme, jetonlar, dil kilidi; gönderim açılmaz', () => {
    assert.match(sql, /Kendiniz deneyin — 15 gün, kart yok/)
    assert.match(sql, /Bu dizinin son notu — yerler sınırlı/)
    assert.match(sql, /then 48 else 120/)
    assert.match(sql, /then 120 else 288/)
    assert.match(sql, /s\.sira >= 4/)
    assert.match(sql, /\{\{selamlama\}\}/)
    assert.match(sql, /\{\{demo\}\}/)
    assert.match(sql, /\{\{kayit\}\}/)
    assert.match(sql, /\{\{unsub\}\}/)
    assert.doesNotMatch(sql, /pazarlama_ayar[\s\S]{0,200}gonderim_acik/)
    assert.doesNotMatch(sql, /gonderim_acik['"]?\s*,\s*'?true/)
    const t = metinleriTara([sql])
    assert.deepEqual(t.kirli, [])
  })
})
