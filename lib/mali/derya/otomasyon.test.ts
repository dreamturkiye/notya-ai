import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { deryaOzet, type IslenmisBelge } from './otomasyon'
import { dakikaKazanci, toplamKazanc, dakikaEtiket } from './zamanKazanci'

describe('deryaOzet', () => {
  it('produces the colleague-style sentence, exceptions and actions', () => {
    const belgeler: IslenmisBelge[] = [
      ...Array.from({ length: 12 }, (_, i) => ({ id: `z${i}`, tur: 'z_raporu', guvenSkor: 92, otomatikOnaylandi: true, eksik: false })),
      { id: 'z12', tur: 'z_raporu', guvenSkor: 40, otomatikOnaylandi: false, eksik: true, mukellefAdi: 'Ahmet Kafe' },
      { id: 'z13', tur: 'z_raporu', guvenSkor: 30, otomatikOnaylandi: false, eksik: true, mukellefAdi: 'Ahmet Kafe' },
    ]
    const o = deryaOzet(belgeler)
    assert.ok(o.cumleler[0].includes('14 Z raporu geldi'))
    assert.ok(o.cumleler[0].includes("12'ini işledim"))
    assert.ok(o.cumleler[0].includes("2'i eksik"))
    assert.equal(o.istisnalar.filter((i) => i.istisna === 'eksik_belge').length, 2)
    assert.ok(o.aksiyonlar.some((a) => a.includes('hatırlat') && a.includes('Ahmet Kafe')))
  })

  it('separates low-confidence from awaiting-approval exceptions', () => {
    const belgeler: IslenmisBelge[] = [
      { id: 'g1', tur: 'kagit_fatura', guvenSkor: 60, otomatikOnaylandi: false, eksik: false },
      { id: 'g2', tur: 'kagit_fatura', guvenSkor: 90, otomatikOnaylandi: false, eksik: false },
    ]
    const o = deryaOzet(belgeler)
    assert.equal(o.istisnalar.find((i) => i.belgeId === 'g1')?.istisna, 'dusuk_guven')
    assert.equal(o.istisnalar.find((i) => i.belgeId === 'g2')?.istisna, 'onay_bekliyor')
  })

  it('reports time saved only for auto-processed documents', () => {
    const belgeler: IslenmisBelge[] = [
      { id: 'z1', tur: 'z_raporu', guvenSkor: 95, otomatikOnaylandi: true, eksik: false },
      { id: 'z2', tur: 'z_raporu', guvenSkor: 20, otomatikOnaylandi: false, eksik: true },
    ]
    const o = deryaOzet(belgeler)
    assert.equal(o.zaman.toplamDakika, 8) // one Z report auto-processed = 8 min
    assert.ok(o.cumleler.some((c) => c.includes('kazandırdım')))
  })
})

describe('zamanKazanci', () => {
  it('uses per-type manual-minute estimates', () => {
    assert.equal(dakikaKazanci('z_raporu', 10), 80)
    assert.equal(dakikaKazanci('kagit_fatura', 5), 20)
    assert.equal(dakikaKazanci('bilinmeyen_tur', 3), 6) // falls back to diger_belge (2 dk)
  })
  it('aggregates and labels', () => {
    const z = toplamKazanc([
      { tur: 'z_raporu', otomatik: true },
      { tur: 'z_raporu', otomatik: true },
      { tur: 'kagit_fatura', otomatik: true },
      { tur: 'kagit_fatura', otomatik: false }, // not counted
    ])
    assert.equal(z.toplamDakika, 8 + 8 + 4)
    assert.equal(dakikaEtiket(z.toplamDakika), '20 dk')
  })
  it('labels hours and minutes', () => {
    assert.equal(dakikaEtiket(135), '2 saat 15 dk')
    assert.equal(dakikaEtiket(120), '2 saat')
    assert.equal(dakikaEtiket(0), '0 dk')
  })
})
