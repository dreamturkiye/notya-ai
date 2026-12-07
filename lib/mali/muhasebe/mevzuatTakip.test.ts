import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { kontrolZamani, degisiklikBul, mevzuatUyariMetni, MEVZUAT_KAYNAKLARI } from './mevzuatTakip'

const simdi = Date.parse('2026-03-15T00:00:00Z')

describe('kontrolZamani', () => {
  it('flags never-checked and overdue sources', () => {
    const due = kontrolZamani({ rg: null, gib_sirkuler: '2026-03-14', sgk_genelge: '2026-02-01' }, simdi)
    assert.ok(due.some((k) => k.kod === 'rg')) // never checked
    assert.ok(due.some((k) => k.kod === 'sgk_genelge')) // weekly, >7 days
    assert.ok(!due.some((k) => k.kod === 'gib_sirkuler')) // checked yesterday, weekly → not due
  })
  it('has the official sources a Turkish müşavir follows', () => {
    assert.ok(MEVZUAT_KAYNAKLARI.some((k) => k.kod === 'rg'))
    assert.ok(MEVZUAT_KAYNAKLARI.some((k) => k.kategori === 'gib'))
    assert.ok(MEVZUAT_KAYNAKLARI.some((k) => k.kategori === 'sgk'))
  })
})

describe('degisiklikBul + mevzuatUyariMetni', () => {
  it('returns only new items and writes an alert', () => {
    const onceki = [{ id: 'a', baslik: 'Eski', tarih: '2026-03-01' }]
    const yeni = [{ id: 'a', baslik: 'Eski', tarih: '2026-03-01' }, { id: 'b', baslik: 'Yeni KDV tebliği', tarih: '2026-03-14' }]
    const d = degisiklikBul('gib_sirkuler', onceki, yeni)
    assert.equal(d.yeni.length, 1)
    assert.equal(d.yeni[0].id, 'b')
    const metin = mevzuatUyariMetni([d])
    assert.ok(metin && metin.includes('Yeni KDV tebliği'))
  })
  it('no alert when nothing changed', () => {
    assert.equal(mevzuatUyariMetni([{ kaynakKod: 'rg', yeni: [] }]), null)
  })
})
