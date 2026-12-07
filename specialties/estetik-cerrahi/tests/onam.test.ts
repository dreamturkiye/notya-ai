import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { ONAM_ISLEMLERI, onamUret, planlamaNotu } from '../engines/onam'
import { ESTETIK_CERRAHI_KAYNAKLARI, kaynaklar } from '../engines/kaynaklar'

describe('estetik-cerrahi onam + plan', () => {
  it('her işlem için onam ortak + işleme özel madde içerir', () => {
    for (const i of ONAM_ISLEMLERI) {
      const s = onamUret(i.kod)
      assert.ok(!('hata' in s), i.kod)
      if (!('hata' in s)) {
        assert.ok(s.maddeler.length >= 15, `${i.kod} madde sayısı ${s.maddeler.length}`)
        assert.ok(s.maddeler.some((m) => /iki nüsha/.test(m)), `${i.kod} iki nüsha`)
        assert.ok(s.maddeler.some((m) => /KVKK/.test(m)), `${i.kod} foto KVKK`)
        assert.match(s.dipnot, /TPRECD/)
      }
    }
  })

  it('rinoplasti işleme özel maddeyi taşır', () => {
    const s = onamUret('rinoplasti')
    assert.ok(!('hata' in s) && s.maddeler.some((m) => /burun|nefes|ödem/i.test(m)))
  })

  it('onam ve plan notuna doz / tanı yazılamaz', () => {
    assert.ok('hata' in onamUret('rinoplasti', 'tanı: deviasyon 5 mg'))
    assert.ok('hata' in planlamaNotu({ islem: 'rinoplasti', hedef: '2 cc dolgu' }))
    const ok = planlamaNotu({ islem: 'rinoplasti', taraf: 'bilateral', hedef: 'dorsum düzeltme' })
    assert.ok(!('hata' in ok) && /AMELİYAT PLANI/.test(ok.not))
  })

  it('kaynak sırası Türk mevzuatı + TPRECD ile başlar, uluslararası derinlik taşır', () => {
    assert.ok(kaynaklar('mevzuat').length >= 3)
    assert.ok(ESTETIK_CERRAHI_KAYNAKLARI.some((k) => /TPRECD/.test(k.ad)))
    assert.ok(ESTETIK_CERRAHI_KAYNAKLARI.some((k) => k.halka === 'uluslararasi'))
    // Uydurma baskı yılı yok (yalnız "en güncel baskı" ifadesi).
    assert.ok(!ESTETIK_CERRAHI_KAYNAKLARI.some((k) => /\b20\d{2}\b/.test(k.ad)))
  })
})
