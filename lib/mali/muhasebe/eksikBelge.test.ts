import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { eksikBelgeBul } from './eksikBelge'

describe('eksikBelgeBul', () => {
  it('lists the missing documents for a kafe and writes a reminder', () => {
    const r = eksikBelgeBul('kafe', ['z_raporu', 'kagit_fatura'], 'Ahmet Kafe')
    assert.ok(r.eksikler.some((e) => e.turu === 'puantaj'))
    assert.ok(r.eksikler.some((e) => e.turu === 'kira'))
    assert.ok(r.hatirlatma)
    assert.ok(r.hatirlatma!.includes('Ahmet Kafe'))
    assert.ok(r.hatirlatma!.includes('Derya'))
  })

  it('returns no reminder when everything expected is present', () => {
    const r = eksikBelgeBul('market', ['z_raporu', 'kagit_fatura', 'banka'], 'X Market', { zRaporGun: 26 })
    assert.equal(r.eksikler.length, 0)
    assert.equal(r.hatirlatma, null)
  })

  it('flags sparse daily Z reports even if at least one arrived', () => {
    const r = eksikBelgeBul('kafe', ['z_raporu', 'kagit_fatura', 'puantaj', 'kira', 'banka'], 'Ahmet Kafe', { zRaporGun: 4, ayGunSayisi: 26 })
    assert.ok(r.eksikler.some((e) => e.turu === 'z_raporu' && e.ad.includes('4 gün')))
  })

  it('falls back to the hizmet profile for an unknown business type', () => {
    const r = eksikBelgeBul('bilinmeyen', [], 'Y')
    assert.ok(r.eksikler.length > 0)
  })
})
