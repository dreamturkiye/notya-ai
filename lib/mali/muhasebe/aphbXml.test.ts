import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { aphbXmlUret, topluBordrodanAphb } from './aphbXml'
import { topluBordro } from './bordroToplu'

describe('aphbXmlUret', () => {
  it('serialises a well-formed APHB XML with işyeri header + sigortalı rows', () => {
    const xml = aphbXmlUret(
      { sicilNo: '1234567890123456789012345', donem: '2026-02' },
      [{ tckn: '11111111110', adSoyad: 'Ali Veli', primGun: 30, primeEsasKazanc: 50000, eksikGun: 0, eksikGunNedeni: '' }],
    )
    assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'))
    assert.ok(xml.includes('<Donem>202602</Donem>'))
    assert.ok(xml.includes('<TCKimlikNo>11111111110</TCKimlikNo>'))
    assert.ok(xml.includes('<PrimGunSayisi>30</PrimGunSayisi>'))
    assert.ok(xml.includes('<PrimeEsasKazanc>50000.00</PrimeEsasKazanc>'))
    assert.ok(xml.includes('<ToplamSigortali>1</ToplamSigortali>'))
  })

  it('escapes XML-special characters in names', () => {
    const xml = aphbXmlUret({ sicilNo: 'S', donem: '2026-02' }, [{ tckn: '1', adSoyad: 'A & B <Ltd>', primGun: 30, primeEsasKazanc: 100, eksikGun: 0, eksikGunNedeni: '' }])
    assert.ok(xml.includes('A &amp; B &lt;Ltd&gt;'))
  })
})

describe('topluBordrodanAphb', () => {
  it('caps prime esas kazanç at the 2026 SPEK tavan and carries eksik gün', () => {
    const toplam = topluBordro([
      { ad: 'Yüksek Maaş', brutMaas: 400000, gun: 30 }, // above tavan 297.270
      { ad: 'Eksik Günlü', brutMaas: 40000, gun: 18 },
    ])
    const sig = topluBordrodanAphb(toplam, { 'Eksik Günlü': '22222222220' }, '2026-06-01')
    const yuksek = sig.find((s) => s.adSoyad === 'Yüksek Maaş')!
    assert.equal(yuksek.primeEsasKazanc, 297270) // capped
    const eksik = sig.find((s) => s.adSoyad === 'Eksik Günlü')!
    assert.equal(eksik.eksikGun, 12)
    assert.equal(eksik.tckn, '22222222220')
    assert.equal(eksik.eksikGunNedeni, '') // never guessed
  })
})
