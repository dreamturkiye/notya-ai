/**
 * PAZARLAMA ingest clean: keep every valid unique e-mail; skip empty/invalid/dups.
 * TPK workbook column aliases (kurum_satiri, telefon_kamuya_acik) must map.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { kisiListesiTemizle, kisiTemizle, satirAnahtarlariniDuzelt } from './parcala'

describe('kisiListesiTemizle — all valid unique e-mails', () => {
  it('keeps katilimci, endustri and rol_kutusu when the address is valid', () => {
    const { kisiler, hatalar } = kisiListesiTemizle([
      { email: 'a@ornek.tr', kitle: 'katilimci', ad_soyad: 'A' },
      { email: 'b@firma.com', kitle: 'endustri', ad_soyad: 'B' },
      { email: 'c@dernek.org', kitle: 'rol_kutusu', ad_soyad: 'C' },
    ])
    assert.equal(hatalar, 0)
    assert.equal(kisiler.length, 3)
    assert.deepEqual(kisiler.map((k) => k.email_norm).sort(), ['a@ornek.tr', 'b@firma.com', 'c@dernek.org'])
  })

  it('drops empty and invalid, keeps first of a duplicate, does not count dups as hatalar', () => {
    const { kisiler, hatalar } = kisiListesiTemizle([
      { email: '', ad_soyad: 'bos' },
      { email: 'not-an-email', ad_soyad: 'kotu' },
      { email: 'Ayse@Ornek.TR', ad_soyad: 'Bir' },
      { email: 'ayse@ornek.tr', ad_soyad: 'Iki' },
    ])
    assert.equal(hatalar, 2)
    assert.equal(kisiler.length, 1)
    assert.equal(kisiler[0].email_norm, 'ayse@ornek.tr')
    assert.equal(kisiler[0].ad_soyad, 'Bir')
  })

  it('maps TPK workbook columns to kurum / telefon / il', () => {
    const ham = satirAnahtarlariniDuzelt({
      email: 'hekim@ornek.tr',
      ad: 'Ayşe',
      soyad: 'Yılmaz',
      kurum_satiri: 'Ankara Şehir Hastanesi',
      telefon_kamuya_acik: '+905551112233',
      il_alandan: 'Ankara',
    })
    const t = kisiTemizle(ham)
    assert.equal('hata' in t, false)
    if ('hata' in t) return
    assert.equal(t.kurum, 'Ankara Şehir Hastanesi')
    assert.equal(t.telefon, '+905551112233')
    assert.equal(t.il, 'Ankara')
    assert.equal(t.ad_soyad, 'Ayşe Yılmaz')
  })
})
