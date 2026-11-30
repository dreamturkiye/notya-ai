/**
 * PAZARLAMA-AJAN-01 — throttle: 10/hour, warmup daily cap, ~6 min per-message gap, never bulk.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { gazKarari } from './gaz'
import { jsonbDogruMu } from './depo'
import { isinmaGunlukTavan, MAX_ARALIK_MS, MIN_ARALIK_MS, rastgeleAralikMs, SAATLIK_TAVAN, TIK_TAVANI } from './sabitler'

const taban = {
  sonSaat: 0,
  bugun: 0,
  sonGonderimMs: null as number | null,
  simdiMs: 1_800_000_000_000,
  warmupGunu: 10,
  gonderimAcik: true,
}

describe('gazKarari', () => {
  it('jsonbDogruMu: only true/\'true\' turn sending on', () => {
    assert.equal(jsonbDogruMu(false), false)
    assert.equal(jsonbDogruMu('false'), false)
    assert.equal(jsonbDogruMu(null), false)
    assert.equal(jsonbDogruMu(true), true)
    assert.equal(jsonbDogruMu('true'), true)
  })
  it('kapalıyken göndermez', () => {
    const k = gazKarari({ ...taban, gonderimAcik: false })
    assert.equal(k.izin, false)
    if (!k.izin) assert.equal(k.neden, 'kapali')
  })
  it('saatlik tavan 10 (kod tavanı; 9. izin, 10. değil)', () => {
    assert.equal(SAATLIK_TAVAN, 10)
    assert.equal(TIK_TAVANI, 1)
    const dolu = gazKarari({ ...taban, sonSaat: SAATLIK_TAVAN })
    assert.equal(dolu.izin, false)
    if (!dolu.izin) assert.equal(dolu.neden, 'saatlik-tavan')
    const dokuz = gazKarari({ ...taban, sonSaat: SAATLIK_TAVAN - 1 })
    assert.equal(dokuz.izin, true)
  })
  it('ısınma gün 1: 20/gün', () => {
    assert.equal(isinmaGunlukTavan(1), 20)
    const k = gazKarari({ ...taban, warmupGunu: 1, bugun: 20 })
    assert.equal(k.izin, false)
    if (!k.izin) assert.equal(k.neden, 'gunluk-isinma')
  })
  it('son gönderimden 5 dk önce izin yok — gap is last message, not a batch', () => {
    const k = gazKarari({ ...taban, sonGonderimMs: taban.simdiMs - 5 * 60_000 })
    assert.equal(k.izin, false)
    if (!k.izin) assert.equal(k.neden, 'aralik')
  })
  it('~6 dk sonra izin (MIN_ARALIK_MS floor)', () => {
    assert.ok(MIN_ARALIK_MS >= 5 * 60_000)
    assert.ok(MIN_ARALIK_MS <= 6 * 60_000)
    assert.ok(MAX_ARALIK_MS >= 6 * 60_000)
    const k = gazKarari({ ...taban, sonGonderimMs: taban.simdiMs - MIN_ARALIK_MS }, () => 0)
    assert.equal(k.izin, true)
    if (k.izin) assert.equal(k.beklenenMs, MIN_ARALIK_MS)
    const araliklar = Array.from({ length: 20 }, (_, i) => rastgeleAralikMs(() => i / 19))
    assert.ok(araliklar.every((n) => n >= MIN_ARALIK_MS && n <= MAX_ARALIK_MS))
  })
})
