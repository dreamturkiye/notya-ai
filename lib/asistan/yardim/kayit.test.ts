/**
 * NOTYA-YARDIM-01 — KVKK: öğrenme kaydı YALNIZ kontrollü uygulama sözlüğünden desen tutar; hasta adı,
 * sayı, serbest metin ve her tanımlayıcı DÜŞÜRÜLÜR. Ham metin asla saklanmaz.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { kvkkDesen, yardimKaydet } from './kayit'

describe('NOTYA-YARDIM-01 KVKK öğrenme kaydı', () => {
  it('uygulama sözlüğü token\'larını tutar, hasta verisini düşürür', () => {
    const d = kvkkDesen('Muayeneyi nasıl başlatırım Ahmet Yılmaz için 42 yaşında diyabet')
    assert.ok(d.includes('muayene'), 'uygulama sözü kalmalı')
    assert.ok(d.includes('nasil'), 'yardım fiili kalmalı')
    assert.ok(!/ahmet|yilmaz|42|diyabet/.test(d), `hasta verisi sızdı: ${d}`)
  })

  it('tamamen sözlük-dışı mesaj → boş desen (hiç serbest metin saklanmaz)', () => {
    const d = kvkkDesen('Ahmet Yılmaz 11223344556 Beşiktaş İstanbul')
    assert.equal(d, '', `beklenen boş, gelen: ${d}`)
  })

  it('desen sıralı, benzersiz ve en fazla 12 token', () => {
    const d = kvkkDesen('randevu randevu mesaj ayarlar araclar portal nabiz epikriz recete rapor hasta ekran sayfa menu buton nasil nerede')
    const tok = d.split(' ').filter(Boolean)
    assert.ok(tok.length <= 12, `12\'den fazla: ${tok.length}`)
    assert.deepEqual(tok, [...tok].sort(), 'sıralı olmalı')
    assert.equal(new Set(tok).size, tok.length, 'benzersiz olmalı')
  })

  it('yardimKaydet hata yutar (en iyi çaba — cevabı asla bloklamaz)', async () => {
    const sahteSupabase = { from: () => ({ insert: async () => { throw new Error('db down') } }) } as never
    await assert.doesNotReject(yardimKaydet(sahteSupabase, {
      doktorId: 'd1', meslek: 'doktor', specialty: 'pediatri', mesaj: 'muayene nasıl', eslesmeler: [],
    }))
  })
})
