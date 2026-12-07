import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { gorevOgeleri, hepsiniTopla, type GorevSatiri } from './motor'
import { SIRA } from './tipler'

const simdi = Date.parse('2026-12-07')

describe('MALI-GOREV-01 → Fısıltı entegrasyonu', () => {
  it('açık görev whisper üretir; yapılmış/iptal üretmez', () => {
    const rows: GorevSatiri[] = [
      { id: 'g1', musteri_id: 'c1', musteriAd: 'A', baslik: 'Ara', durum: 'bekliyor', son_tarih: '2026-12-10', created_at: '2026-12-01' },
      { id: 'g2', musteri_id: null, musteriAd: '', baslik: 'Ofis işi', durum: 'yapildi', son_tarih: null, created_at: '2026-12-01' },
    ]
    const ogeler = gorevOgeleri(rows, simdi)
    assert.equal(ogeler.length, 1)
    assert.equal(ogeler[0].kaynak, 'gorev')
    assert.equal(ogeler[0].hedefYol, '/dashboard/mali/gorevler')
  })

  it('gecikmiş görev daha yüksek aciliyet (düşük öncelik sayısı) alır ve başlıkta işaretlenir', () => {
    const [oge] = gorevOgeleri([{ id: 'g', musteri_id: 'c', musteriAd: 'A', baslik: 'Belge', durum: 'bekliyor', son_tarih: '2026-12-01', created_at: '2026-11-01' }], simdi)
    assert.equal(oge.oncelik, SIRA.gorev_gecti)
    assert.ok(oge.baslik.startsWith('Gecikmiş görev'))
  })

  it('müşterisiz görev "Ofis görevi" olarak görünür', () => {
    const [oge] = gorevOgeleri([{ id: 'g', musteri_id: null, musteriAd: '', baslik: 'Genel', durum: 'bekliyor', son_tarih: null, created_at: '2026-12-01' }], simdi)
    assert.equal(oge.musteriAd, 'Ofis görevi')
  })

  it('hepsiniTopla görev kaynağını da birleştirir', () => {
    const hepsi = hepsiniTopla({ beyan: [], belge: [], onay: [], is: [], gorev: [{ id: 'g', musteri_id: 'c', musteriAd: 'A', baslik: 'Ara', durum: 'gecikti', son_tarih: '2026-12-01', created_at: '2026-11-01' }], mevzuat: [] }, simdi)
    assert.equal(hepsi.some((x) => x.kaynak === 'gorev'), true)
  })
})
