import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { resmiTatiller, resmiTatilMi, RESMI_TATILLER_2026 } from './resmiTatiller'

describe('MALI-TAKVIM-01 resmî tatiller', () => {
  it('aralık içindeki tatilleri sıralı döndürür', () => {
    const t = resmiTatiller('2026-04-01', '2026-05-31')
    assert.ok(t.length >= 3)
    assert.equal(t[0].tarih <= t[t.length - 1].tarih, true)
    assert.ok(t.some((x) => x.ad.includes('Çocuk Bayramı')))
  })

  it('sabit ulusal tatiller kesin; dinî bayramlar tahmini işaretli', () => {
    assert.equal(resmiTatilMi('2026-01-01')?.ad, 'Yılbaşı')
    assert.equal(resmiTatilMi('2026-01-01')?.tahmini, undefined)
    assert.equal(RESMI_TATILLER_2026.find((t) => t.ad.includes('Ramazan Bayramı 1'))?.tahmini, true)
    assert.equal(RESMI_TATILLER_2026.find((t) => t.ad.includes('Kurban Bayramı 1'))?.tahmini, true)
  })
})
