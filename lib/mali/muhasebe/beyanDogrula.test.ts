import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { kdvBeyanDogrula, donemGecerli, kdvSonOdemeIpucu } from './beyanDogrula'

const bugun = new Date('2026-03-15T00:00:00Z')

describe('donemGecerli', () => {
  it('accepts a real past month, rejects bad/future ones', () => {
    assert.equal(donemGecerli('2026-02', bugun), true)
    assert.equal(donemGecerli('2026-13', bugun), false)
    assert.equal(donemGecerli('2026-04', bugun), false) // future
    assert.equal(donemGecerli('nope', bugun), false)
  })
})

describe('kdvSonOdemeIpucu', () => {
  it('is the 26th of the following month', () => {
    assert.equal(kdvSonOdemeIpucu('2026-02'), '2026-03-26')
    assert.equal(kdvSonOdemeIpucu('2026-12'), '2027-01-26')
  })
})

describe('kdvBeyanDogrula', () => {
  const vknGecerliOrnek = '1111111114' // valid VKN checksum

  it('passes a clean payable declaration', () => {
    const r = kdvBeyanDogrula({ vergiNo: vknGecerliOrnek, donem: '2026-02', hesaplananKdv: 10000, indirilecekKdv: 4000, odenmesiGerekenKdv: 6000 }, bugun)
    assert.equal(r.gecerli, true)
    assert.equal(r.durum, 'odenecek')
    assert.equal(r.hesaplananNet, 6000)
    assert.equal(r.sonOdemeIpucu, '2026-03-26')
  })

  it('flags an invalid VKN and a future period', () => {
    const r = kdvBeyanDogrula({ vergiNo: '123', donem: '2027-01', hesaplananKdv: 1000, indirilecekKdv: 0 }, bugun)
    assert.equal(r.gecerli, false)
    assert.ok(r.hatalar.some((h) => h.includes('VKN')))
    assert.ok(r.hatalar.some((h) => h.includes('Dönem')))
  })

  it('flags a payable figure that does not match the computation', () => {
    const r = kdvBeyanDogrula({ vergiNo: vknGecerliOrnek, donem: '2026-02', hesaplananKdv: 10000, indirilecekKdv: 4000, odenmesiGerekenKdv: 5000 }, bugun)
    assert.equal(r.gecerli, false)
    assert.ok(r.hatalar.some((h) => h.includes('Ödenmesi gereken')))
  })

  it('reports a devreden (carry-over) position', () => {
    const r = kdvBeyanDogrula({ vergiNo: vknGecerliOrnek, donem: '2026-02', hesaplananKdv: 2000, indirilecekKdv: 5000 }, bugun)
    assert.equal(r.durum, 'devreden')
    assert.ok(r.uyarilar.some((u) => u.includes('devreden')))
  })
})
