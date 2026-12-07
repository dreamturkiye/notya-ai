import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { kkegOraniGetir, kkegHesapla, faturadaBinekPlakaBul } from './kkeg'

describe('KKEG rate (date-ranged)', () => {
  it('is %30 from 2020-01-01', () => assert.equal(kkegOraniGetir('2026-02-01'), 3000))
  it('is 0 before 2020-01-01', () => assert.equal(kkegOraniGetir('2019-12-31'), 0))
  it('handles bad date', () => assert.equal(kkegOraniGetir('xx'), 0))
})

describe('kkegHesapla', () => {
  it('splits matrah and KDV at the rate', () => {
    const r = kkegHesapla(100000, 20000, 3000)
    assert.equal(r.kkegMatrahKurus, 30000)
    assert.equal(r.kkegKdvKurus, 6000)
    assert.equal(r.indirilebilirMatrahKurus, 70000)
    assert.equal(r.indirilebilirKdvKurus, 14000)
  })
})

describe('faturadaBinekPlakaBul', () => {
  const kayitli = ['34ABC123']
  it('finds a registered plate with spaces', () =>
    assert.deepEqual(faturadaBinekPlakaBul('Araç bakım 34 ABC 123 plakalı', kayitli), ['34ABC123']))
  it('finds with hyphens', () =>
    assert.deepEqual(faturadaBinekPlakaBul('34-ABC-123', kayitli), ['34ABC123']))
  it('does not match a random number', () =>
    assert.deepEqual(faturadaBinekPlakaBul('Fiş no 1234567', kayitli), []))
  it('does not match inside a longer token', () =>
    assert.deepEqual(faturadaBinekPlakaBul('kod 134ABC1239', kayitli), []))
  it('only searches registered plates', () =>
    assert.deepEqual(faturadaBinekPlakaBul('06 XY 99', kayitli), []))
})
