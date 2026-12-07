import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { maliEylemler, maliEylemBul } from './kayit'
import { t3Mi, T3_ANAHTARLAR } from './yasakli'

describe('MALI-DERYA-EYLEM-01 kayıt defteri', () => {
  it('eylemler yüklenir, yinelenen anahtar yok', () => {
    const liste = maliEylemler()
    assert.ok(liste.length >= 4, 'en az 4 temel eylem bekleniyor')
    const anahtarlar = liste.map((e) => e.anahtar)
    assert.equal(new Set(anahtarlar).size, anahtarlar.length, 'yinelenen anahtar var')
  })

  it('temel eylemler kayıtlıdır', () => {
    for (const a of ['musteri_olustur', 'musteri_bilgi_guncelle', 'beyan_hatirlatmasi_olustur', 'is_kuyruguna_al']) {
      assert.ok(maliEylemBul(a), `eylem bulunamadı: ${a}`)
    }
  })

  it('T3 (gönderim/imza/silme) anahtarı kayıt defterinde YOK', () => {
    for (const e of maliEylemler()) assert.equal(t3Mi(e.anahtar), false, `T3 anahtarı kayıtta: ${e.anahtar}`)
    // yasakli örnekleri gerçekten T3 sayılıyor
    for (const a of T3_ANAHTARLAR) assert.equal(t3Mi(a), true)
    assert.equal(maliEylemBul('beyan_gonder'), null, 'beyan_gonder asla kayıtlı olamaz')
  })

  it('her eylemin türetilmiş bir zod şeması var', () => {
    for (const e of maliEylemler()) assert.ok(typeof e.sema?.safeParse === 'function', `${e.anahtar} şeması yok`)
  })
})
