import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { ekstreSatirlariCoz, mt940Coz, tutarKurusCoz, tarihCoz, EkstreTanInmadi } from './ekstre'

describe('tutarKurusCoz', () => {
  it('parses Turkish 1.234,56', () => assert.equal(tutarKurusCoz('1.234,56'), 123456))
  it('parses plain 1234.56', () => assert.equal(tutarKurusCoz('1234.56'), 123456))
  it('parses negatives and parens', () => {
    assert.equal(tutarKurusCoz('-50,00'), -5000)
    assert.equal(tutarKurusCoz('(50,00)'), -5000)
  })
})

describe('tarihCoz', () => {
  it('parses dd.mm.yyyy', () => assert.equal(tarihCoz('01.02.2026'), '2026-02-01'))
  it('parses yyyy-mm-dd', () => assert.equal(tarihCoz('2026-02-01'), '2026-02-01'))
})

describe('ekstreSatirlariCoz', () => {
  it('rejects an unrecognised file', () => {
    assert.throws(() => ekstreSatirlariCoz([{ Foo: 'a', Bar: 'b' }]), EkstreTanInmadi)
  })

  it('reads a Tutar-column statement with line keys', () => {
    const r = ekstreSatirlariCoz([
      { Tarih: '01.02.2026', 'Açıklama': 'EFT gelen', Tutar: '1.234,56', Bakiye: '10.000,00' },
      { Tarih: '02.02.2026', 'Açıklama': 'Fatura ödeme', Tutar: '-500,00', Bakiye: '9.500,00' },
    ])
    assert.equal(r.satirlar.length, 2)
    assert.equal(r.satirlar[0].tutarKurus, 123456)
    assert.equal(r.satirlar[1].tutarKurus, -50000)
    assert.ok(r.satirlar[0].lineKey.length === 32)
    assert.notEqual(r.satirlar[0].lineKey, r.satirlar[1].lineKey)
  })

  it('reads a Borç/Alacak statement', () => {
    const r = ekstreSatirlariCoz([
      { Tarih: '01.02.2026', 'Açıklama': 'Giriş', 'Alacak': '1.000,00', 'Borç': '' },
      { Tarih: '02.02.2026', 'Açıklama': 'Çıkış', 'Alacak': '', 'Borç': '250,00' },
    ])
    assert.equal(r.satirlar[0].tutarKurus, 100000)
    assert.equal(r.satirlar[1].tutarKurus, -25000)
  })

  it('flips a sign that disagrees with the running balance', () => {
    const r = ekstreSatirlariCoz([
      { Tarih: '01.02.2026', 'Açıklama': 'a', Tutar: '100,00', Bakiye: '1.000,00' },
      { Tarih: '02.02.2026', 'Açıklama': 'b', Tutar: '50,00', Bakiye: '950,00' },
    ])
    assert.equal(r.satirlar[1].tutarKurus, -5000)
    assert.ok(r.uyarilar.some((u) => /ters/.test(u)))
  })
})

describe('mt940Coz', () => {
  it('parses :61: lines with D/C and :86: narrative', () => {
    const txt = ':20:REF\n:25:TR330006100519786457841326\n:60F:C260201TRY1000,00\n:61:2602010201C1234,56NTRF\n:86:EFT GELEN ODEME\n:61:2602020202D500,00NTRF\n:86:FATURA ODEME'
    const r = mt940Coz(txt)
    assert.equal(r.satirlar.length, 2)
    assert.equal(r.satirlar[0].tarih, '2026-02-01')
    assert.equal(r.satirlar[0].tutarKurus, 123456)
    assert.equal(r.satirlar[1].tutarKurus, -50000)
  })
})
