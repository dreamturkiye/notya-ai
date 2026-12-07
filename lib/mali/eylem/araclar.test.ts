import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { maliUygunEylemler, maliAracTanimlari, maliEylemUygunMu } from './araclar'
import { maliEylemBul } from './kayit'

describe('MALI-DERYA-EYLEM-01 araç süzgeci', () => {
  it('mükellef yokken yalnız mükellef gerektirmeyen eylemler (musteri_olustur) sunulur', () => {
    const liste = maliUygunEylemler({ mukellefVar: false })
    const anahtarlar = liste.map((e) => e.anahtar)
    assert.ok(anahtarlar.includes('musteri_olustur'), 'musteri_olustur mükellefsiz sunulmalı')
    assert.ok(!anahtarlar.includes('musteri_bilgi_guncelle'), 'güncelleme mükellef gerektirir')
    assert.ok(!anahtarlar.includes('is_kuyruguna_al'), 'iş kuyruğu mükellef gerektirir')
  })

  it('mükellef varken tüm temel eylemler sunulur', () => {
    const anahtarlar = maliUygunEylemler({ mukellefVar: true }).map((e) => e.anahtar)
    for (const a of ['musteri_olustur', 'musteri_bilgi_guncelle', 'beyan_hatirlatmasi_olustur', 'is_kuyruguna_al']) {
      assert.ok(anahtarlar.includes(a), `eksik: ${a}`)
    }
  })

  it('mukellefGerekli kuralı doğru', () => {
    assert.equal(maliEylemUygunMu(maliEylemBul('is_kuyruguna_al')!, { mukellefVar: false }), false)
    assert.equal(maliEylemUygunMu(maliEylemBul('is_kuyruguna_al')!, { mukellefVar: true }), true)
    assert.equal(maliEylemUygunMu(maliEylemBul('musteri_olustur')!, { mukellefVar: false }), true)
  })

  it('araç tanımları ad + açıklama + input_schema taşır', () => {
    const t = maliAracTanimlari({ mukellefVar: true })
    assert.ok(t.length >= 4)
    for (const a of t) {
      assert.ok(a.name && a.description)
      assert.equal((a.input_schema as { type?: string }).type, 'object')
      assert.ok((a.input_schema as { properties?: object }).properties)
    }
  })
})
