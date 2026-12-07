import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { serbestMeslekFisTaslagi, kdvTevkifatHesapla } from './serbestMeslek'
import { FisDengeHatasi } from './fisMotoru'

describe('kdvTevkifatHesapla', () => {
  it('computes withheld KDV at pay/payda', () => {
    assert.equal(kdvTevkifatHesapla(20000, 5, 10), 10000)
    assert.equal(kdvTevkifatHesapla(20000, 0, 10), 0)
  })
})

describe('serbestMeslekFisTaslagi', () => {
  it('builds a balanced e-SMM voucher with GV stopaj to 360 and net to 320', () => {
    // matrah 100000 kuruş, KDV 20000 → stopaj %20 = 20000, net = 100000+20000-20000 = 100000
    const t = serbestMeslekFisTaslagi({ tarih: '2026-02-01', firmaAdi: 'Av. X', belgeNo: 'SMM-1', matrahKurus: 100000, kdvKurus: 20000 })
    assert.equal(t.fis.dengeli, true)
    assert.equal(t.stopajKurus, 20000)
    assert.equal(t.kdvTevkifatKurus, 0)
    assert.equal(t.netOdemeKurus, 100000)
    assert.equal(t.fis.satirlar.find((s) => s.hesapKodu === '770')?.borcKurus, 100000)
    assert.equal(t.fis.satirlar.find((s) => s.hesapKodu === '191')?.borcKurus, 20000)
    assert.equal(t.fis.satirlar.find((s) => s.hesapKodu === '360')?.alacakKurus, 20000)
    assert.equal(t.fis.satirlar.find((s) => s.hesapKodu === '320')?.alacakKurus, 100000)
  })

  it('adds KDV tevkifat to 360 when a tevkifat type is given', () => {
    const t = serbestMeslekFisTaslagi({ tarih: '2026-02-01', firmaAdi: 'X', belgeNo: 'SMM-2', matrahKurus: 100000, kdvKurus: 20000, kdvTevkifatTuru: 'serbest_meslek' })
    assert.equal(t.kdvTevkifatKurus, 10000) // 5/10 of 20000
    // 360 = stopaj 20000 + tevkifat 10000 = 30000
    assert.equal(t.fis.satirlar.find((s) => s.hesapKodu === '360')?.alacakKurus, 30000)
    assert.equal(t.fis.dengeli, true)
  })

  it('rejects a non-integer kuruş input', () => {
    assert.throws(() => serbestMeslekFisTaslagi({ tarih: '2026-02-01', firmaAdi: 'X', belgeNo: 'N', matrahKurus: 100.5, kdvKurus: 20000 }), TypeError)
  })

  it('FisDengeHatasi is exported', () => assert.equal(typeof FisDengeHatasi, 'function'))
})
