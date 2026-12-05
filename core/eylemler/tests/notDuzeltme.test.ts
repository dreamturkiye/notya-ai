/**
 * AYSE-KAYIT-DUZENLEME-01 — Ayşe `icd_ekle` eylemi: Tanı bölümünde yazılı bir tanı için ICD kodunu
 * hekimin onayıyla ekler/düzeltir. Acceptance D–G burada doğrulanır.
 */
process.env.ENCRYPTION_MASTER_KEY = 'qa-sentetik-icd-anahtari'

import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { SahteVeritabani } from '@/lib/security/testing/sahteSupabase'
import { encrypt } from '@/lib/security/encryption'
import { uygunEylemler, aracTanimlari } from '@/core/eylemler/araclar'
import { oneriHazirla } from '@/core/eylemler/oneri'
import { eylemOnayla } from '@/core/eylemler/onayla'
import { bugunTRT, type EylemBaglami, type HastaOzeti } from '@/core/eylemler/types'
import type { SupabaseClient } from '@supabase/supabase-js'

const DOKTOR = '11111111-1111-4111-8111-111111111111'
const HASTA_ID = '22222222-2222-4222-8222-222222222222'

let db: SahteVeritabani
let sb: SupabaseClient

const hasta: HastaOzeti = { id: HASTA_ID, ad: 'Arda Güler', dogumTarihi: '2015-01-10', yasAy: 130, cinsiyet: 'male' }

function ctx(over: Partial<EylemBaglami> = {}): EylemBaglami {
  return { supabase: sb, doktorId: DOKTOR, hasta, brans: 'pediatri', oneriId: '', bugun: bugunTRT(), saatDilimi: 'Europe/Istanbul', ...over }
}

function seansNot(sessionId: string, notId: string, degerlendirme: string, icd: unknown[], opts: { approved?: boolean; created?: string } = {}) {
  db.tablo('sessions').push({ id: sessionId, doctor_id: DOKTOR, patient_id: HASTA_ID, archived_at: null })
  db.tablo('notes').push({
    id: notId, doctor_id: DOKTOR, session_id: sessionId,
    content_degerlendirme: degerlendirme, content_tani: degerlendirme, icd10_codes: icd,
    approved_at: opts.approved ? '2026-12-04T09:00:00.000Z' : null,
    created_at: opts.created || '2026-12-04T08:00:00.000Z',
  })
}

beforeEach(() => {
  db = new SahteVeritabani()
  sb = db.istemci() as unknown as SupabaseClient
  db.tablo('patients').push({
    id: HASTA_ID, doctor_id: DOKTOR,
    name_encrypted: encrypt(JSON.stringify({ ad: 'Arda Güler' })),
    dob_encrypted: encrypt('2015-01-10'),
    gender_encrypted: encrypt('male'),
  })
})

async function onerAc(girdi: Record<string, unknown>, sorular: string[] = []) {
  return oneriHazirla({
    ctx: ctx(),
    anahtar: 'icd_ekle',
    girdi: { ...girdi, alan_kaynaklari: Object.fromEntries(Object.keys(girdi).map((k) => [k, { kaynak: 'doktor_soyledi' }])) },
    yuzey: 'danis',
    suzgec: { brans: 'pediatri', hasta, yuzey: 'danis' },
    sorular,
  })
}

describe('yüzey kapsamı — icd_ekle metin/konsült + sesli yüzeyde', () => {
  it('danis / not / sohbet yüzeyinde sunulur', () => {
    assert.ok(uygunEylemler({ brans: 'pediatri', hasta, yuzey: 'danis' }).some((e) => e.anahtar === 'icd_ekle'))
    assert.ok(uygunEylemler({ brans: 'pediatri', hasta, yuzey: 'not' }).some((e) => e.anahtar === 'icd_ekle'))
    assert.ok(uygunEylemler({ brans: 'pediatri', hasta, yuzey: 'sohbet' }).some((e) => e.anahtar === 'icd_ekle'))
  })
  it('AYSE-KAYIT-DUZENLEME-SES-01: ses yüzeyinde de sunulur (sesli onaydan sonra yazar)', () => {
    assert.ok(uygunEylemler({ brans: 'pediatri', hasta, yuzey: 'ses' }).some((e) => e.anahtar === 'icd_ekle'))
    assert.ok(aracTanimlari({ brans: 'pediatri', hasta, yuzey: 'ses' }).some((a) => a.name === 'icd_ekle'))
  })
  it('yüzey verilmeyince (yazı kanalı gibi) ASLA sunulmaz', () => {
    assert.ok(!uygunEylemler({ brans: 'pediatri', hasta }).some((e) => e.anahtar === 'icd_ekle'))
    assert.ok(!aracTanimlari({ brans: 'pediatri', hasta }).map((a) => a.name).includes('icd_ekle'))
  })
  it('yüzey eklenince prompt-cap davranışı korunur (yüzeye özel araç tavanın DIŞINDA eklenir)', () => {
    const capsiz = aracTanimlari({ brans: 'pediatri', hasta }).map((a) => a.name)
    const sesli = aracTanimlari({ brans: 'pediatri', hasta, yuzey: 'ses' }).map((a) => a.name)
    // Capped general set is unchanged; icd_ekle is the only addition on the ses surface.
    assert.deepEqual(sesli.filter((n) => n !== 'icd_ekle'), capsiz)
  })
})

describe('icd_ekle — hazırlık (guardrail + disambiguation)', () => {
  it('Tanı bölümünde yazılı tanı → not çözülür, kod dolu kart hazırlanır', async () => {
    seansNot('s1', 'n1', '1. Sağ akut otitis media\n2. Pnömoni', [{ code: 'H66.0', description_tr: 'Akut süpüratif otitis media', is_primary: true }])
    const o = await onerAc({ tani: 'Pnömoni', icd_kodu: 'J18.9', icd_aciklama: 'Pnömoni, tanımlanmamış' })
    assert.ok(o, 'kart hazırlanmalı')
    assert.equal(o!.veri.not_id, 'n1')
    assert.equal(o!.veri.icd_kodu, 'J18.9')
  })

  it('GUARDRAIL: tanı Tanı bölümünde YOKSA hiçbir şey hazırlanmaz, Ayşe sorar', async () => {
    seansNot('s1', 'n1', '1. Sağ akut otitis media', [{ code: 'H66.0', description_tr: 'Akut süpüratif otitis media' }])
    const sorular: string[] = []
    const o = await onerAc({ tani: 'Pnömoni', icd_kodu: 'J18.9' }, sorular)
    assert.equal(o, null, 'kart olmamalı')
    assert.equal(sorular.length, 1)
    assert.match(sorular[0], /göremedim|yazmış/i)
    // E ile aynı ruh: not değişmedi.
    const notlar = db.tablo('notes')
    assert.deepEqual(notlar[0].icd10_codes, [{ code: 'H66.0', description_tr: 'Akut süpüratif otitis media' }])
  })

  it('TEST G: aynı tanı birden çok muayenede → disambiguate, hiçbir şey değişmez', async () => {
    seansNot('s1', 'n1', 'Pnömoni', [], { created: '2026-12-01T08:00:00.000Z' })
    seansNot('s2', 'n2', 'Pnömoni', [], { created: '2026-12-04T08:00:00.000Z' })
    const sorular: string[] = []
    const o = await onerAc({ tani: 'Pnömoni', icd_kodu: 'J18.9' }, sorular)
    assert.equal(o, null)
    assert.equal(sorular.length, 1)
    assert.match(sorular[0], /birden çok|Hangisine/i)
  })
})

describe('icd_ekle — commit (D: ekler, F: izlenebilir, onaylı not korunur)', () => {
  it('ONAYLI nota kod eklenir; approved_at korunur; önceki/sonraki izlenebilir', async () => {
    seansNot('s1', 'n1', '1. Sağ akut otitis media\n2. Pnömoni',
      [{ code: 'H66.0', description_tr: 'Akut süpüratif otitis media', is_primary: true }], { approved: true })
    const o = await onerAc({ tani: 'Pnömoni', icd_kodu: 'J18.9', icd_aciklama: 'Pnömoni, tanımlanmamış' })
    assert.ok(o)

    // E: onaylanana kadar not değişmez
    assert.equal((db.tablo('notes')[0].icd10_codes as unknown[]).length, 1)

    const s = await eylemOnayla({ supabase: sb, doktorId: DOKTOR, oneriId: o!.id, brans: 'pediatri' })
    assert.ok(s.ok, s.ok ? '' : s.hata)

    const not = db.tablo('notes')[0]
    const kodlar = not.icd10_codes as { code: string }[]
    assert.deepEqual(kodlar.map((k) => k.code).sort(), ['H66.0', 'J18.9'])
    // §4: onaylı not yeniden imzalanmaz — approved_at aynı
    assert.equal(not.approved_at, '2026-12-04T09:00:00.000Z')

    // F: eylem_kayitlari önceki/sonraki + hazırlayan Ayşe + onaylayan hekim
    const kayit = db.tablo('eylem_kayitlari')[0]
    assert.equal(kayit.hedef_tablo, 'notes')
    assert.equal(kayit.doctor_id, DOKTOR)
    assert.equal(kayit.kaynak, 'ayse_oneri')
    assert.equal((kayit.once as { icd10_codes: unknown[] }).icd10_codes.length, 1)
    assert.equal((kayit.sonra as { icd10_codes: unknown[] }).icd10_codes.length, 2)
    // F: alan bazlı önceki/sonraki logu
    const log = db.tablo('not_duzenlemeleri').find((r) => r.alan === 'icd10_codes')
    assert.ok(log, 'not_duzenlemeleri icd10_codes logu yazılmalı')
  })

  it('yanlış kodu düzeltir: aynı tanının eski kodu yerine yenisi geçer (tek kayıt)', async () => {
    // "Pnömoni"ye yanlışlıkla J18.0 (Bronkopnömoni) atanmış; hekim J18.9 olmalı diyor.
    seansNot('s1', 'n1', 'Pnömoni', [{ code: 'J18.0', description_tr: 'Bronkopnömoni', is_primary: true }])
    const o = await onerAc({ tani: 'Pnömoni', icd_kodu: 'J18.9', icd_aciklama: 'Pnömoni, tanımlanmamış' })
    assert.ok(o)
    assert.equal(o!.veri.onceki_kod, 'J18.0', 'yanlış kod düzeltme olarak işaretlenmeli')
    const s = await eylemOnayla({ supabase: sb, doktorId: DOKTOR, oneriId: o!.id, brans: 'pediatri' })
    assert.ok(s.ok)
    const kodlar = db.tablo('notes')[0].icd10_codes as { code: string }[]
    assert.deepEqual(kodlar.map((k) => k.code), ['J18.9'])
  })
})
