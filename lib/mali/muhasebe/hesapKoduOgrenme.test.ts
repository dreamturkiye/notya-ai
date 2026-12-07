import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { hesapKoduOner, firmaAnahtari, type OgrenmeKaydi } from './hesapKoduOgrenme'

describe('firmaAnahtari', () => {
  it('folds Turkish and drops company-form suffixes', () => {
    assert.equal(firmaAnahtari('MİGROS TİCARET A.Ş.'), 'migros')
    assert.equal(firmaAnahtari('Migros Tic. Ltd. Şti.'), 'migros')
  })
  it('is order-independent on tokens', () => {
    assert.equal(firmaAnahtari('Opet Petrol'), firmaAnahtari('Petrol Opet'))
  })
})

describe('hesapKoduOner', () => {
  const gecmis: OgrenmeKaydi[] = [
    { firmaAdi: 'Migros Ticaret A.Ş.', hesapKodu: '153', onayTarihi: '2026-01-10' },
    { firmaAdi: 'MİGROS TİC.', hesapKodu: '153', onayTarihi: '2026-01-20' },
    { firmaAdi: 'Opet Petrol', hesapKodu: '770.01', onayTarihi: '2026-01-15' },
  ]

  it('suggests the code the office consistently used for a supplier', () => {
    const o = hesapKoduOner('Migros Market', gecmis)
    assert.ok(o)
    assert.equal(o!.hesapKodu, '153')
    assert.equal(o!.ornekSayisi, 2)
    assert.ok(o!.guven >= 0.6)
  })

  it('returns null when there is no precedent', () => {
    assert.equal(hesapKoduOner('Hiç Görülmemiş Firma', gecmis), null)
  })

  it('returns null for an empty supplier name', () => {
    assert.equal(hesapKoduOner('', gecmis), null)
    assert.equal(hesapKoduOner(null, gecmis), null)
  })

  it('a newer corrected code outweighs an older one on a tie-ish history', () => {
    const h: OgrenmeKaydi[] = [
      { firmaAdi: 'Beta A.Ş.', hesapKodu: '770', onayTarihi: '2025-01-01' },
      { firmaAdi: 'Beta A.Ş.', hesapKodu: '740', onayTarihi: '2026-02-01' },
    ]
    const o = hesapKoduOner('Beta', h, 0)
    assert.ok(o)
    assert.equal(o!.hesapKodu, '740')
  })
})
