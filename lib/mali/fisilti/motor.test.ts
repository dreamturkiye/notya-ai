import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { beyanOgeleri, belgeOgeleri, onayOgeleri, isOgeleri, mevzuatOgeleri, sirala, hepsiniTopla, maliFisiltiAyir } from './motor'
import { SIRA } from './tipler'
import { fisiltiIcerikOzeti } from '@/lib/doktor/fisiltiGizle'

const T0 = Date.parse('2026-12-07T09:00:00Z')
const iso = (offsetGun: number) => new Date(T0 + offsetGun * 86400000).toISOString()

describe('beyan whispers', () => {
  it('flags an overdue beyan as gecti with top urgency', () => {
    const r = beyanOgeleri([{ id: 'b1', musteri_id: 'm1', musteriAd: 'ABC', beyan_turu: 'KDV', son_gun: iso(-3), tamamlandi: false }], T0)
    assert.equal(r.length, 1); assert.equal(r[0].oncelik, SIRA.beyan_gecti)
    assert.match(r[0].baslik, /gecikti/)
  })
  it('flags an upcoming beyan within the window', () => {
    const r = beyanOgeleri([{ id: 'b2', musteri_id: 'm1', musteriAd: 'ABC', beyan_turu: 'Muhtasar', son_gun: iso(5), tamamlandi: false }], T0)
    assert.equal(r[0].oncelik, SIRA.beyan_yaklasan)
  })
  it('ignores a completed beyan and a far-future one', () => {
    assert.equal(beyanOgeleri([{ id: 'b3', musteri_id: 'm1', musteriAd: 'A', beyan_turu: 'KDV', son_gun: iso(-1), tamamlandi: true }], T0).length, 0)
    assert.equal(beyanOgeleri([{ id: 'b4', musteri_id: 'm1', musteriAd: 'A', beyan_turu: 'KDV', son_gun: iso(40), tamamlandi: false }], T0).length, 0)
  })
})

describe('other sources', () => {
  it('missing docs only when there are any', () => {
    assert.equal(belgeOgeleri([{ musteri_id: 'm1', musteriAd: 'A', eksikler: [] }]).length, 0)
    assert.equal(belgeOgeleri([{ musteri_id: 'm1', musteriAd: 'A', eksikler: ['Fatura'] }]).length, 1)
  })
  it('pending approvals become onay whispers', () => {
    assert.equal(onayOgeleri([{ id: 'o1', musteri_id: 'm1', musteriAd: 'A', tur: 'taslak_fis', ozet: 'Taslak fiş', created_at: iso(-1) }])[0].oncelik, SIRA.onay)
  })
  it('only stuck jobs (hata/mudahale) surface', () => {
    const r = isOgeleri([
      { id: 'i1', musteri_id: 'm1', musteriAd: 'A', tur: 'fatura_cek', durum: 'mudahale_gerekli', created_at: iso(-1) },
      { id: 'i2', musteri_id: 'm1', musteriAd: 'A', tur: 'fatura_cek', durum: 'tamamlandi', created_at: iso(-1) },
    ])
    assert.equal(r.length, 1); assert.equal(r[0].oncelik, SIRA.is_mudahale)
  })
  it('only fresh mevzuat (müşavir-wide) surfaces', () => {
    assert.equal(mevzuatOgeleri([{ id: 'v1', baslik: 'SGK oranı', created_at: iso(-2) }], T0).length, 1)
    assert.equal(mevzuatOgeleri([{ id: 'v2', baslik: 'eski', created_at: iso(-60) }], T0).length, 0)
  })
})

describe('ordering: overdue beyan before stuck job before upcoming before approval before docs before mevzuat', () => {
  it('sorts by urgency then oldest', () => {
    const all = hepsiniTopla({
      beyan: [
        { id: 'bg', musteri_id: 'm1', musteriAd: 'A', beyan_turu: 'KDV', son_gun: iso(-2), tamamlandi: false },
        { id: 'by', musteri_id: 'm1', musteriAd: 'A', beyan_turu: 'Muhtasar', son_gun: iso(4), tamamlandi: false },
      ],
      belge: [{ musteri_id: 'm1', musteriAd: 'A', eksikler: ['Fatura'] }],
      onay: [{ id: 'o1', musteri_id: 'm1', musteriAd: 'A', tur: 'fark', ozet: 'Fark', created_at: iso(-1) }],
      is: [{ id: 'i1', musteri_id: 'm1', musteriAd: 'A', tur: 'z_raporu', durum: 'hata', created_at: iso(-1) }],
      mevzuat: [{ id: 'v1', baslik: 'SGK', created_at: iso(-1) }],
    }, T0)
    assert.deepEqual(all.map(x => x.kaynak), ['beyan', 'is', 'beyan', 'onay', 'belge', 'mevzuat'])
  })
})

describe('hide reuses the doctor fact-bound hash + window', () => {
  const item = { id: 'beyan:b1', kaynak: 'beyan' as const, musteriId: 'm1', musteriAd: 'A', baslik: 'KDV beyannamesi gecikti', detay: ['Son gün: 2026-12-04'], enErkenTarih: iso(-3), oncelik: 10, hedefYol: '/x', toplamBekleyen: 0 }
  const now = new Date(T0)
  const ozet = fisiltiIcerikOzeti({ id: item.id, baslik: item.baslik, detay: item.detay })
  it('hides when the fact hash matches and the window is open', () => {
    const { gorunen, gizli } = maliFisiltiAyir([item], [{ id: 'g1', patient_id: 'm1', tur: 'beyan:b1', icerik_ozeti: ozet, until: null, created_at: iso(-1) }], now)
    assert.equal(gorunen.length, 0); assert.equal(gizli.length, 1)
  })
  it('returns when the fact changed (hash no longer matches)', () => {
    const { gorunen } = maliFisiltiAyir([{ ...item, detay: ['Son gün: 2026-12-10'] }], [{ id: 'g1', patient_id: 'm1', tur: 'beyan:b1', icerik_ozeti: ozet, until: null, created_at: iso(-1) }], now)
    assert.equal(gorunen.length, 1)
  })
  it('returns when a 7-gün window has expired', () => {
    const { gorunen } = maliFisiltiAyir([item], [{ id: 'g1', patient_id: 'm1', tur: 'beyan:b1', icerik_ozeti: ozet, until: iso(-1), created_at: iso(-8) }], now)
    assert.equal(gorunen.length, 1)
  })
})
