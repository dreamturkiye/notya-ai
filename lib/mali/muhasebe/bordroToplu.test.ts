import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { topluBordro } from './bordroToplu'

describe('topluBordro', () => {
  it('rolls per-employee payroll up to APHB-level totals', () => {
    const r = topluBordro([
      { ad: 'Ali', brutMaas: 50000, gun: 30 },
      { ad: 'Ayşe', brutMaas: 60000, gun: 30 },
    ])
    assert.equal(r.personelSayisi, 2)
    assert.equal(r.toplamGun, 60)
    assert.ok(r.toplamBrut >= 110000)
    assert.ok(r.toplamNet < r.toplamBrut)
    assert.ok(r.toplamIsverenMaliyet > r.toplamBrut) // employer cost exceeds gross
    assert.equal(r.eksikGunluCalisan, 0)
  })

  it('flags missing-day employees without guessing a code', () => {
    const r = topluBordro([{ ad: 'Veli', brutMaas: 40000, gun: 18 }])
    assert.equal(r.eksikGunluCalisan, 1)
    assert.equal(r.calisanlar[0].eksikGun, true)
    assert.ok(r.uyarilar.some((u) => u.includes('eksik gün')))
  })

  it('skips invalid rows', () => {
    const r = topluBordro([{ ad: '', brutMaas: 50000 }, { ad: 'X', brutMaas: 0 }])
    assert.equal(r.personelSayisi, 0)
  })
})
