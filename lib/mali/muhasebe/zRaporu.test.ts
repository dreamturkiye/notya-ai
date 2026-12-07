import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { zRaporuDogrula, zRaporuFisTaslagi, zRaporuGirdiHazirla, zOraniYasal, type ZRaporuGirdi } from './zRaporu'
import { FisDengeHatasi } from './fisMotoru'

const gecerliGirdi: ZRaporuGirdi = {
  tarih: '2026-02-01',
  belgeNo: 'Z-0042',
  kdvDetay: [
    { oranBp: 1000, matrahKurus: 100000, kdvKurus: 10000 }, // %10
    { oranBp: 2000, matrahKurus: 50000, kdvKurus: 10000 }, // %20
  ],
  toplamKurus: 170000,
  nakitKurus: 70000,
  kartKurus: 100000,
}

describe('zRaporuDogrula — dip toplam', () => {
  it('passes a consistent Z report', () => {
    const r = zRaporuDogrula(gecerliGirdi)
    assert.equal(r.gecerli, true)
    assert.equal(r.hatalar.length, 0)
    assert.equal(r.hesaplananToplamKurus, 170000)
    assert.equal(r.matrahToplamKurus, 150000)
    assert.equal(r.kdvToplamKurus, 20000)
  })

  it('flags a foot that does not add up to the reported total', () => {
    const r = zRaporuDogrula({ ...gecerliGirdi, toplamKurus: 180000 })
    assert.equal(r.gecerli, false)
    assert.ok(r.hatalar.some((h) => h.includes('Dip toplam')))
  })

  it('flags cash+card not equal to the day total', () => {
    const r = zRaporuDogrula({ ...gecerliGirdi, nakitKurus: 70000, kartKurus: 90000 })
    assert.equal(r.gecerli, false)
    assert.ok(r.hatalar.some((h) => h.includes('Nakit+kart')))
  })

  it('flags an illegal KDV rate', () => {
    const r = zRaporuDogrula({ ...gecerliGirdi, kdvDetay: [{ oranBp: 800, matrahKurus: 100000, kdvKurus: 8000 }], toplamKurus: 108000, nakitKurus: null, kartKurus: null })
    assert.equal(r.gecerli, false)
    assert.ok(r.hatalar.some((h) => h.includes('Geçersiz KDV oranı')))
  })

  it('flags a per-rate KDV arithmetic mismatch', () => {
    const r = zRaporuDogrula({ ...gecerliGirdi, kdvDetay: [{ oranBp: 1000, matrahKurus: 100000, kdvKurus: 9000 }], toplamKurus: 109000, nakitKurus: null, kartKurus: null })
    assert.equal(r.gecerli, false)
    assert.ok(r.hatalar.some((h) => h.includes('KDV tutarsız')))
  })

  it('warns (not errors) on a missing Z number', () => {
    const r = zRaporuDogrula({ ...gecerliGirdi, belgeNo: null })
    assert.equal(r.gecerli, true)
    assert.ok(r.uyarilar.some((u) => u.includes('Z rapor numarası')))
  })

  it('zOraniYasal knows the legal rates', () => {
    assert.equal(zOraniYasal(100), true)
    assert.equal(zOraniYasal(1000), true)
    assert.equal(zOraniYasal(2000), true)
    assert.equal(zOraniYasal(800), false)
  })
})

describe('zRaporuFisTaslagi — voucher', () => {
  it('builds a balanced sales voucher with cash + POS debit and per-rate credit', () => {
    const f = zRaporuFisTaslagi(gecerliGirdi)
    assert.equal(f.dengeli, true)
    assert.equal(f.borcToplamKurus, 170000)
    assert.equal(f.alacakToplamKurus, 170000)
    assert.equal(f.satirlar.find((s) => s.hesapKodu === '100')?.borcKurus, 70000)
    assert.equal(f.satirlar.find((s) => s.hesapKodu === '108')?.borcKurus, 100000)
    // two 600 lines (one per rate) and two 391 lines
    assert.equal(f.satirlar.filter((s) => s.hesapKodu === '600').length, 2)
    assert.equal(f.satirlar.filter((s) => s.hesapKodu === '391').length, 2)
  })

  it('debits the whole take to Kasa when no cash/card split exists', () => {
    const f = zRaporuFisTaslagi({ ...gecerliGirdi, nakitKurus: null, kartKurus: null })
    assert.equal(f.dengeli, true)
    assert.equal(f.satirlar.find((s) => s.hesapKodu === '100')?.borcKurus, 170000)
    assert.equal(f.satirlar.some((s) => s.hesapKodu === '108'), false)
  })

  it('throws FisDengeHatasi when the input is internally inconsistent (card-only overstated)', () => {
    assert.throws(
      () => zRaporuFisTaslagi({ ...gecerliGirdi, nakitKurus: 70000, kartKurus: 120000 }),
      FisDengeHatasi,
    )
  })
})

describe('zRaporuGirdiHazirla — pipeline JSON mapping', () => {
  it('maps kdvDetay (TRY) into kuruş/bp rows', () => {
    const g = zRaporuGirdiHazirla({
      tarih: '2026-02-01',
      belgeNo: 'Z-0042',
      toplamTutar: 1700,
      nakit: 700,
      krediKarti: 1000,
      kdvDetay: [{ oran: 10, matrah: 1000, kdv: 100 }, { oran: 20, matrah: 500, kdv: 100 }],
    })
    assert.equal(g.kdvDetay.length, 2)
    assert.equal(g.kdvDetay[0].oranBp, 1000)
    assert.equal(g.kdvDetay[0].matrahKurus, 100000)
    assert.equal(g.toplamKurus, 170000)
    assert.equal(g.nakitKurus, 70000)
    const r = zRaporuDogrula(g)
    assert.equal(r.gecerli, true)
  })

  it('falls back to the single top-level rate triple when kdvDetay is absent', () => {
    const g = zRaporuGirdiHazirla({ tarih: '2026-02-01', belgeNo: 'Z-1', toplamTutar: 110, kdvHaricTutar: 100, kdvTutari: 10, kdvOrani: 10 })
    assert.equal(g.kdvDetay.length, 1)
    assert.equal(g.kdvDetay[0].oranBp, 1000)
  })
})
