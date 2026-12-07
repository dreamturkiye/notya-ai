import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { raporCsv, raporYazdirHtml } from './disaAktar'
import type { RaporModel } from './tipler'

function model(partial: Partial<RaporModel> = {}): RaporModel {
  return {
    donem: '2026-11', rol: 'musavir', erisim: { finansal: true, masak: true },
    portfoy: { toplam: 2, aktif: 2, pasif: 0, turDagilimi: [{ etiket: 'Limited', sayi: 2 }], faaliyetDagilimi: [{ etiket: 'Hizmet / diğer', sayi: 2 }] },
    beyan: { donem: '2026-11', toplam: 2, tamamlandi: 1, bekleyen: 1, geciken: 0, yaklasan: 1, turBazli: [{ tur: 'KDV-1', toplam: 2, tamamlandi: 1, bekleyen: 1, geciken: 0 }] },
    gorev: { acik: 1, geciken: 0, tamamlanan: 2, iptal: 0, turBazli: [{ etiket: 'Mükellefi ara', sayi: 1 }] },
    onayBekleyen: 1,
    eksikBelge: [{ musteriId: 'm1', musteriAd: 'Ahmet & Co <Ltd>', eksikAdlari: ['Kira makbuzu'] }],
    kdv: { donem: '2026-11', satisToplami: 1000, giderToplami: 500, bordroToplami: 0, kdvTahsilat: 200, kdvIndirilen: 100, netKdv: 100, stopajToplami: 0, toplamIslem: 3, incelemeGereken: 0, belgeTuruOzet: {}, uyarilar: [], tavsiye: '', bosMu: false },
    karsilastirma: [{ etiket: 'Net KDV', cari: 100, onceki: 80, delta: 20, yuzde: 25 }],
    oncekiDonem: '2026-10', masakIzleme: [{ musteriId: 'm1', musteriAd: 'Ahmet', tutar: 45000, belgeTuru: 'banka', tarih: '2026-11-03' }], masakSiniri: 30000,
    ...partial,
  }
}

describe('raporCsv', () => {
  it('ozet, finansal ve beyan bolumlerini icerir', () => {
    const csv = raporCsv(model(), { donemEtiketi: 'Kasım 2026' })
    assert.ok(csv.includes('Notya Mali'))
    assert.ok(csv.includes('FİNANSAL ÖZET'))
    assert.ok(csv.includes('Net KDV'))
    assert.ok(csv.includes('BEYAN DURUMU'))
    assert.ok(csv.includes('MASAK İZLEME'))
  })
  it('finansal erisim yoksa finansal/MASAK bolumleri yazilmaz', () => {
    const csv = raporCsv(model({ erisim: { finansal: false, masak: false } }), { donemEtiketi: 'Kasım 2026' })
    assert.ok(!csv.includes('FİNANSAL ÖZET'))
    assert.ok(!csv.includes('MASAK İZLEME'))
    assert.ok(csv.includes('BEYAN DURUMU')) // operasyonel yine var
  })
})

describe('raporYazdirHtml', () => {
  it('HTML belgesi uretir ve mukellef adini escape eder', () => {
    const html = raporYazdirHtml(model(), { donemEtiketi: 'Kasım 2026', musteriAd: 'Büro geneli' })
    assert.ok(html.startsWith('<!doctype html>'))
    assert.ok(html.includes('Finansal Özet'))
    assert.ok(html.includes('Ahmet &amp; Co &lt;Ltd&gt;')) // escape
    assert.ok(!html.includes('<Ltd>'))
  })
  it('finansal erisim yoksa finansal/MASAK bolumleri cizilmez', () => {
    const html = raporYazdirHtml(model({ erisim: { finansal: false, masak: false } }), { donemEtiketi: 'Kasım 2026' })
    assert.ok(!html.includes('Finansal Özet'))
    assert.ok(!html.includes('MASAK İzleme'))
  })
})
