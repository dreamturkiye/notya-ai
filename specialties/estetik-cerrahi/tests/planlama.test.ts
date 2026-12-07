import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  BOS_KATMAN,
  katmanDogrula,
  katmandanOku,
  katmanaYaz,
  katmanOzet,
  olcekKalibreEt,
  olcumHesapla,
  sekilEkle,
  sonSekliGeriAl,
  type CizimSekli,
  type PlanlamaKatmani,
} from '../engines/planlama'
import { ORNEK_PLAN } from '../demo/ornek'

const cizgi = (metin?: string): CizimSekli => ({ id: 'x', tur: 'cizgi', renk: '#000', kalinlik: 3, noktalar: [{ x: 0.1, y: 0.1 }, { x: 0.2, y: 0.2 }], metin })

describe('estetik-cerrahi planlama katmanı', () => {
  it('şekil ekler ve geri alır', () => {
    let k: PlanlamaKatmani = { ...BOS_KATMAN, sekiller: [] }
    k = sekilEkle(k, cizgi())
    assert.equal(k.sekiller.length, 1)
    k = sonSekliGeriAl(k)
    assert.equal(k.sekiller.length, 0)
  })

  it('ölçüm göreli % verir; kalibrasyon mm ölçek üretir', () => {
    const yuzde = olcumHesapla({ x: 0, y: 0 }, { x: 0.5, y: 0 }, null, 1)
    assert.equal(yuzde.birim, '%')
    const olcek = olcekKalibreEt({ x: 0, y: 0 }, { x: 0.5, y: 0 }, 50, 1)
    assert.ok(!('hata' in olcek))
    if (!('hata' in olcek)) {
      const mm = olcumHesapla({ x: 0, y: 0 }, { x: 0.5, y: 0 }, olcek, 1)
      assert.equal(mm.birim, 'mm')
      assert.equal(mm.deger, 50)
    }
  })

  it('kalibrasyon pozitif mm ister', () => {
    const r = olcekKalibreEt({ x: 0, y: 0 }, { x: 0.5, y: 0 }, 0, 1)
    assert.ok('hata' in r)
  })

  it('tanı / doz / başka branş kelimesi reddedilir', () => {
    const k: PlanlamaKatmani = { ...BOS_KATMAN, sekiller: [cizgi('PASI 12 doz')] }
    assert.equal(katmanDogrula(k).gecerli, false)
    const k2: PlanlamaKatmani = { ...BOS_KATMAN, islem: 'Rinoplasti', sekiller: [cizgi('kesi planı')] }
    assert.equal(katmanDogrula(k2).gecerli, true)
  })

  it('koordinat 0–1 dışı reddedilir', () => {
    const k: PlanlamaKatmani = { ...BOS_KATMAN, sekiller: [{ id: 'y', tur: 'cizgi', renk: '#000', kalinlik: 3, noktalar: [{ x: 1.4, y: 0.1 }] }] }
    assert.equal(katmanDogrula(k).gecerli, false)
  })

  it('serileştirme gidip gelir; geçersiz ham null döner', () => {
    const yazi = katmanaYaz(ORNEK_PLAN)
    const okunan = katmandanOku(yazi)
    assert.ok(okunan)
    assert.equal(katmandanOku('bozuk'), null)
  })

  it('özet şekil sayısını ve kilit cümlesini verir', () => {
    assert.match(katmanOzet(ORNEK_PLAN), /işaret/)
    assert.match(katmanOzet(ORNEK_PLAN), /hekim/i)
    assert.match(katmanOzet({ ...BOS_KATMAN, sekiller: [] }), /Çizim yok/)
  })
})
