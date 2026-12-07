import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { mukerrerFaturaBul, gecersizKdvOraniBul, kdvOraniYasal, tevkifatTutarsizligiBul, analizEt } from './analizRobotu'

describe('mukerrerFaturaBul', () => {
  it('flags same ETTN', () => {
    const b = mukerrerFaturaBul([
      { id: 'a', ettn: 'E-1' },
      { id: 'b', ettn: 'E-1' },
      { id: 'c', ettn: 'E-2' },
    ])
    assert.equal(b.length, 1)
    assert.deepEqual(b[0].kayitlar.sort(), ['a', 'b'])
  })
  it('flags same firma + tutar + gün', () => {
    const b = mukerrerFaturaBul([
      { id: 'a', firmaAdi: 'X Ltd', tutar: 1000, tarih: '2026-02-01' },
      { id: 'b', firmaAdi: 'X Ltd', tutar: 1000, tarih: '2026-02-01' },
    ])
    assert.equal(b.length, 1)
  })
})

describe('gecersizKdvOrani (tolerant)', () => {
  it('treats %20.02 rounding noise as valid', () => assert.equal(kdvOraniYasal(20.02), true))
  it('flags a real invalid rate', () => {
    const b = gecersizKdvOraniBul([{ id: 'a', kdvOrani: 18 }, { id: 'b', kdvOrani: 20 }])
    assert.equal(b.length, 1)
    assert.equal(b[0].kayitlar[0], 'a')
    assert.equal(b[0].ciddiyet, 'kritik')
  })
})

describe('tevkifatTutarsizligi', () => {
  it('flags flagged-but-zero and unflagged-but-nonzero', () => {
    const b = tevkifatTutarsizligiBul([
      { id: 'a', tevkifatli: true, tevkifatTutari: 0 },
      { id: 'b', tevkifatli: false, tevkifatTutari: 100 },
      { id: 'c', tevkifatli: true, tevkifatTutari: 50 },
    ])
    assert.equal(b.length, 2)
    assert.deepEqual(b.map((x) => x.kayitlar[0]).sort(), ['a', 'b'])
  })
})

describe('analizEt', () => {
  it('runs every detector', () => {
    const b = analizEt([
      { id: 'a', ettn: 'E-1', kdvOrani: 20 },
      { id: 'b', ettn: 'E-1', kdvOrani: 18 },
    ])
    assert.ok(b.some((x) => x.tip === 'mukerrer_fatura'))
    assert.ok(b.some((x) => x.tip === 'gecersiz_kdv_orani'))
  })
})
