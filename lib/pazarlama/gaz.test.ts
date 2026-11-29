/**
 * PAZARLAMA-AJAN-01 — throttle: hourly cap, warmup daily cap, 30–90 s gap, never bulk.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { gazKarari } from './gaz'
import { jsonbDogruMu } from './depo'
import { isinmaGunlukTavan, MIN_ARALIK_MS, rastgeleAralikMs, SAATLIK_TAVAN } from './sabitler'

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
  it('saatlik tavan 60', () => {
    const k = gazKarari({ ...taban, sonSaat: SAATLIK_TAVAN })
    assert.equal(k.izin, false)
    if (!k.izin) assert.equal(k.neden, 'saatlik-tavan')
  })
  it('ısınma gün 1: 20/gün', () => {
    assert.equal(isinmaGunlukTavan(1), 20)
    const k = gazKarari({ ...taban, warmupGunu: 1, bugun: 20 })
    assert.equal(k.izin, false)
    if (!k.izin) assert.equal(k.neden, 'gunluk-isinma')
  })
  it('son gönderimden 30 sn önce izin yok', () => {
    const k = gazKarari({ ...taban, sonGonderimMs: taban.simdiMs - 5_000 })
    assert.equal(k.izin, false)
    if (!k.izin) assert.equal(k.neden, 'aralik')
  })
  it('boş pencerede izin + 30–90 sn aralık', () => {
    const k = gazKarari({ ...taban, sonGonderimMs: taban.simdiMs - MIN_ARALIK_MS }, () => 0)
    assert.equal(k.izin, true)
    if (k.izin) assert.equal(k.beklenenMs, MIN_ARALIK_MS)
    const araliklar = Array.from({ length: 20 }, (_, i) => rastgeleAralikMs(() => i / 19))
    assert.ok(araliklar.every((n) => n >= 30_000 && n <= 90_000))
  })
})
