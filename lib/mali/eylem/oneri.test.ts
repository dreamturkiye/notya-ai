import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { maliKaynaklariCoz, maliTahminleriAyikla } from './oneri'

describe('MALI-DERYA-EYLEM-01 köken çözümü', () => {
  it('doktor_soyledi → musavir_soyledi eşlenir; geçersiz kaynak atılır', () => {
    const k = maliKaynaklariCoz({ telefon: { kaynak: 'doktor_soyledi' }, email: { kaynak: 'tahmin', alinti: 'x' }, notlar: { kaynak: 'uydurma' } })
    assert.equal(k.telefon.kaynak, 'musavir_soyledi')
    assert.equal(k.email.kaynak, 'tahmin')
    assert.equal(k.notlar, undefined)
  })

  it('tahmin değeri ASLA saklanmaz (düşer); belirsiz tutulur ve işaretlenir', () => {
    const kaynaklar = maliKaynaklariCoz({ a: { kaynak: 'musavir_soyledi' }, b: { kaynak: 'tahmin' } })
    const { veri, dusen, belirsiz } = maliTahminleriAyikla({ a: 'var', b: 'tahmini', c: 'kaynaksiz' }, kaynaklar)
    assert.equal(veri.a, 'var')
    assert.equal('b' in veri, false, 'tahmin değeri düşmeli')
    assert.ok(dusen.includes('b'))
    assert.equal(veri.c, 'kaynaksiz', 'kaynaksız değer tutulur')
    assert.ok(belirsiz.includes('c'))
    assert.equal(kaynaklar.c.kaynak, 'belirsiz')
  })

  it('dosyadan ve musavir_soyledi değerleri korunur', () => {
    const kaynaklar = maliKaynaklariCoz({ a: { kaynak: 'dosyadan', alinti: 'epikriz' }, b: { kaynak: 'musavir_soyledi' } })
    const { veri } = maliTahminleriAyikla({ a: '1', b: '2' }, kaynaklar)
    assert.equal(veri.a, '1')
    assert.equal(veri.b, '2')
  })
})
