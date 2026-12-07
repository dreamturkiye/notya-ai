import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { bordroParametreleri, dogrulanmamisParametreler, kidemTavani } from './bordroParametreleri'
import { hesaplaBordro } from '@/lib/mali/bordroEngine'

describe('bordroParametreleri — verified 2026 values', () => {
  it('has the cited 2026 asgari ücret, SPEK taban/tavan and ücret tax brackets', () => {
    const p = bordroParametreleri('2026-06-01')
    assert.equal(p.asgariUcretBrut, 33030)
    assert.equal(p.sgkTaban, 33030)
    assert.equal(p.sgkTavan, 297270) // corrected from the stale 247.725
    assert.deepEqual(p.gelirVergisiDilimleri.map((d) => d.ust).slice(0, 4), [190000, 400000, 1500000, 5300000])
  })

  it('has every 2026 value verified + cited (no unverified figures left)', () => {
    assert.deepEqual(dogrulanmamisParametreler(), [])
    const p = bordroParametreleri('2026-06-01')
    assert.deepEqual(p.engellilikIndirimi, { 1: 12000, 2: 7000, 3: 3000 })
  })

  it('uses the correct 6-month severance ceiling by date', () => {
    assert.equal(kidemTavani('2026-03-01'), 64948.77) // 1. dönem
    assert.equal(kidemTavani('2026-09-01'), 73729.87) // 2. dönem
  })
})

describe('hesaplaBordro uses the dated registry', () => {
  it('caps SGK contributions at the 2026 tavan', () => {
    const r = hesaplaBordro({ brutMaas: 400000, tarih: '2026-06-01' }) // above tavan
    // SGK işçi = tavan * 0.14
    assert.equal(Math.round(r.sgkIsciBrut), Math.round(297270 * 0.14))
  })

  it('employer cost exceeds gross', () => {
    const r = hesaplaBordro({ brutMaas: 50000, tarih: '2026-06-01' })
    assert.ok(r.isverenToplamMaliyet > r.brutMaas)
  })
})
