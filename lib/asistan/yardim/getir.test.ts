/**
 * NOTYA-YARDIM-01 — retrieval: doğru giriş en üstte, branş süzme çalışır.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { yardimGetir } from './getir'

const top = (soru: string, specialty?: string) =>
  yardimGetir({ mesaj: soru, meslek: 'doktor', specialty })[0]?.giris.id ?? null

describe('NOTYA-YARDIM-01 retrieval', () => {
  it('temel akış soruları doğru girişe gider', () => {
    assert.equal(top('muayeneyi nasıl başlatırım'), 'doktor:akis:muayene')
    assert.equal(top('hasta portalını nasıl veririm'), 'doktor:akis:hasta-portali')
    assert.equal(top('randevu nasıl oluştururum'), 'doktor:akis:randevu-olustur')
    assert.equal(top('yeni hasta nasıl eklerim'), 'doktor:akis:hasta-ekle')
  })

  it('boş/alakasız sorgu boş döner', () => {
    assert.deepEqual(yardimGetir({ mesaj: '   ', meslek: 'doktor' }), [])
  })

  it('branş süzme: pediatri aracı yalnız pediatri sorgusunda', () => {
    const pedi = yardimGetir({ mesaj: 'hedef boy', meslek: 'doktor', specialty: 'pediatri' })
    assert.ok(pedi.some((e) => e.giris.id === 'doktor:arac:hedef-boy'))
    const kardiyo = yardimGetir({ mesaj: 'hedef boy', meslek: 'doktor', specialty: 'kardiyoloji' })
    assert.ok(!kardiyo.some((e) => e.giris.id === 'doktor:arac:hedef-boy'))
  })

  it('meslek ayrımı: mali sorgusu doktor girişleri döndürmez', () => {
    const mali = yardimGetir({ mesaj: 'müşteri belgesi nasıl yüklerim', meslek: 'mali_musavirlik' })
    assert.ok(mali.every((e) => e.giris.meslek === 'mali_musavirlik'))
  })
})
