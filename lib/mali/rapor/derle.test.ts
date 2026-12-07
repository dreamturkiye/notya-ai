import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  portfoyOzetiDerle, beyanDurumDerle, gorevOzetiDerle, karsilastirmaDerle, masakIzlemeDerle,
} from './derle'
import { kdvOzetHesapla } from '@/lib/mali/muhasebe/kdvOzet'

describe('portfoyOzetiDerle', () => {
  it('aktif/pasif sayar ve tur/faaliyet dagilimi cikarir', () => {
    const o = portfoyOzetiDerle([
      { id: '1', sirket_turu: 'limited', faaliyet_alani: 'Kafe & restoran', is_active: true },
      { id: '2', sirket_turu: 'sahis', faaliyet_alani: 'Kuaför', is_active: true },
      { id: '3', sirket_turu: 'limited', faaliyet_alani: 'Danışmanlık', is_active: false },
    ])
    assert.equal(o.toplam, 3)
    assert.equal(o.aktif, 2)
    assert.equal(o.pasif, 1)
    assert.equal(o.turDagilimi.find((d) => d.etiket === 'Limited')?.sayi, 2)
    assert.ok(o.faaliyetDagilimi.some((d) => d.etiket.includes('Kafe')))
  })
})

describe('beyanDurumDerle', () => {
  it('donem icinde tamamlandi/bekleyen/geciken ayirir ve yaklasani sayar', () => {
    const b = beyanDurumDerle([
      { musteri_id: 'a', beyan_turu: 'KDV-1', son_gun: '2026-11-26', tamamlandi: true },
      { musteri_id: 'b', beyan_turu: 'KDV-1', son_gun: '2026-11-26', tamamlandi: false },
      { musteri_id: 'c', beyan_turu: 'Muhtasar', son_gun: '2026-11-10', tamamlandi: false }, // bugunden once -> geciken
      { musteri_id: 'd', beyan_turu: 'Geçici', son_gun: '2026-12-17', tamamlandi: false },   // yaklasan
    ], '2026-11', '2026-11-20')
    assert.equal(b.toplam, 3) // yalniz 2026-11 donemi
    assert.equal(b.tamamlandi, 1)
    assert.equal(b.geciken, 1)
    assert.equal(b.bekleyen, 1)
    assert.ok(b.yaklasan >= 1)
    assert.ok(b.turBazli.find((t) => t.tur === 'KDV-1')?.toplam === 2)
  })
})

describe('gorevOzetiDerle', () => {
  it('durum sayar ve acik gorevleri ture gore gruplar', () => {
    const g = gorevOzetiDerle([
      { durum: 'bekliyor', tur: 'ara' },
      { durum: 'gecikti', tur: 'belge_topla' },
      { durum: 'yapildi', tur: 'fis' },
      { durum: 'iptal', tur: 'genel' },
    ])
    assert.equal(g.acik, 1)
    assert.equal(g.geciken, 1)
    assert.equal(g.tamamlanan, 1)
    assert.equal(g.iptal, 1)
    assert.equal(g.turBazli.length, 2) // yalniz acik/gecikti
  })
})

describe('karsilastirmaDerle', () => {
  it('cari-onceki fark ve yuzde hesaplar, onceki 0 ise yuzde null', () => {
    const cari = kdvOzetHesapla([{ islem_turu: 'satis', tutar: 2000, kdv_tutari: 400 }], '2026-11')
    const onceki = kdvOzetHesapla([{ islem_turu: 'satis', tutar: 1000, kdv_tutari: 200 }], '2026-10')
    const k = karsilastirmaDerle(cari, onceki)
    const satis = k.find((x) => x.etiket === 'Toplam satış')!
    assert.equal(satis.cari, 2000)
    assert.equal(satis.onceki, 1000)
    assert.equal(satis.delta, 1000)
    assert.equal(satis.yuzde, 100)

    const bos = kdvOzetHesapla([], '2026-10')
    const k2 = karsilastirmaDerle(cari, bos)
    assert.equal(k2.find((x) => x.etiket === 'Toplam satış')!.yuzde, null)
  })
})

describe('masakIzlemeDerle', () => {
  it('yalniz esik ustu islemleri isaretler, tutara gore siralar', () => {
    const ad = new Map([['m1', 'Ahmet Ltd'], ['m2', 'Zeynep AŞ']])
    const r = masakIzlemeDerle([
      { musteri_id: 'm1', tutar: 45000, belge_turu: 'banka', tarih: '2026-11-03' },
      { musteri_id: 'm2', tutar: 10000, belge_turu: 'banka', tarih: '2026-11-04' }, // esik alti
      { musteri_id: 'm2', tutar: 90000, belge_turu: 'efatura', tarih: '2026-11-05' },
    ], ad)
    assert.equal(r.length, 2)
    assert.equal(r[0].tutar, 90000) // en buyuk once
    assert.equal(r[0].musteriAd, 'Zeynep AŞ')
  })
})
