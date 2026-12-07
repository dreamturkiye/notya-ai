import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { kdvBeyanTaslagiUret, muhtasarTaslagiUret, type BeyanKaynakIslem } from './beyanTaslak'

const bugun = new Date('2026-03-15T00:00:00Z')
const vkn = '1111111114'

describe('kdvBeyanTaslagiUret', () => {
  const islemler: BeyanKaynakIslem[] = [
    { yon: 'gelir', kdvHaric: 100000, kdvTutari: 20000, kdvOrani: 20 },
    { yon: 'gelir', kdvHaric: 50000, kdvTutari: 5000, kdvOrani: 10 },
    { yon: 'gider', kdvHaric: 40000, kdvTutari: 8000, kdvOrani: 20 },
  ]
  it('aggregates hesaplanan vs indirilecek, per rate, and validates clean', () => {
    const r = kdvBeyanTaslagiUret(vkn, '2026-02', islemler, 0, bugun)
    assert.equal(r.taslak.hesaplananKdv, 25000)
    assert.equal(r.taslak.indirilecekKdv, 8000)
    assert.equal(r.taslak.odenmesiGerekenKdv, 17000)
    assert.equal(r.hesaplananDetay.length, 2) // %10 and %20
    assert.equal(r.dogrulama.gecerli, true)
  })
  it('reflects devreden KDV', () => {
    const r = kdvBeyanTaslagiUret(vkn, '2026-02', islemler, 30000, bugun)
    assert.equal(r.taslak.odenmesiGerekenKdv, 0) // 25000 - 8000 - 30000 < 0
    assert.equal(r.dogrulama.durum, 'devreden')
  })
})

describe('muhtasarTaslagiUret', () => {
  it('groups stopaj by type', () => {
    const r = muhtasarTaslagiUret(vkn, '2026-02', [
      { yon: 'gider', kdvHaric: 20000, kdvTutari: 4000, kdvOrani: 20, stopajTuru: 'kira', stopajTutari: 4000 },
      { yon: 'gider', kdvHaric: 10000, kdvTutari: 2000, kdvOrani: 20, stopajTuru: 'serbest_meslek', stopajTutari: 2000 },
    ])
    assert.equal(r.satirlar.length, 2)
    assert.equal(r.toplamStopaj, 6000)
    assert.equal(r.sonOdemeIpucu, '2026-03-26')
  })
})
