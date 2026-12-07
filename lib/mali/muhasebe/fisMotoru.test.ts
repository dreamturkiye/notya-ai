import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { fisUret, FisDengeHatasi } from './fisMotoru'

const cari = { kod: '320.01', ad: 'Örnek Satıcı A.Ş.' }

describe('fisUret — alış', () => {
  it('balances a simple purchase', () => {
    const f = fisUret({ yon: 'alis', tarih: '2026-02-01', matrahKurus: 100000, kdvKurus: 20000, cari })
    assert.equal(f.dengeli, true)
    assert.equal(f.borcToplamKurus, 120000)
    assert.equal(f.alacakToplamKurus, 120000)
    assert.equal(f.satirlar.find((s) => s.hesapKodu === '320.01')?.alacakKurus, 120000)
  })

  it('books KKEG portion to 689 and still balances', () => {
    const f = fisUret({
      yon: 'alis',
      tarih: '2026-02-01',
      matrahKurus: 100000,
      kdvKurus: 20000,
      kkeg: { matrahKurus: 30000, kdvKurus: 6000 },
      cari,
    })
    assert.equal(f.dengeli, true)
    assert.equal(f.satirlar.find((s) => s.hesapKodu === '770')?.borcKurus, 70000)
    assert.equal(f.satirlar.find((s) => s.hesapKodu === '689')?.borcKurus, 36000)
    assert.equal(f.satirlar.find((s) => s.hesapKodu === '191')?.borcKurus, 14000)
  })

  it('splits tevkifat to 360', () => {
    const f = fisUret({ yon: 'alis', tarih: '2026-02-01', matrahKurus: 100000, kdvKurus: 20000, tevkifatKurus: 5000, cari })
    assert.equal(f.dengeli, true)
    assert.equal(f.satirlar.find((s) => s.hesapKodu === '360')?.alacakKurus, 5000)
    assert.equal(f.satirlar.find((s) => s.hesapKodu === '320.01')?.alacakKurus, 115000)
  })
})

describe('fisUret — satış', () => {
  it('balances a simple sale', () => {
    const f = fisUret({ yon: 'satis', tarih: '2026-02-01', matrahKurus: 100000, kdvKurus: 20000, cari: { kod: '120.01', ad: 'Müşteri' } })
    assert.equal(f.dengeli, true)
    assert.equal(f.satirlar.find((s) => s.hesapKodu === '600')?.alacakKurus, 100000)
    assert.equal(f.satirlar.find((s) => s.hesapKodu === '391')?.alacakKurus, 20000)
  })

  it('books stopaj withheld by the buyer to 193', () => {
    const f = fisUret({ yon: 'satis', tarih: '2026-02-01', matrahKurus: 100000, kdvKurus: 20000, stopajKurus: 15000, cari: { kod: '120.01', ad: 'Müşteri' } })
    assert.equal(f.dengeli, true)
    assert.equal(f.satirlar.find((s) => s.hesapKodu === '120.01')?.borcKurus, 105000)
    assert.equal(f.satirlar.find((s) => s.hesapKodu === '193')?.borcKurus, 15000)
  })
})

describe('fisUret — guards', () => {
  it('rejects a non-integer kuruş amount', () => {
    assert.throws(() => fisUret({ yon: 'alis', tarih: '2026-02-01', matrahKurus: 1000.5, kdvKurus: 20000, cari }), TypeError)
  })
  it('FisDengeHatasi is exported for imbalance handling', () => {
    assert.equal(typeof FisDengeHatasi, 'function')
  })
})
