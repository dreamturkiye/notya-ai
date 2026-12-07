import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { kontrolZamani, degisiklikBul, mevzuatUyariMetni, mevzuatHtmlCoz, MEVZUAT_KAYNAKLARI } from './mevzuatTakip'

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

describe('mevzuatHtmlCoz', () => {
  it('extracts regulation items from public-page HTML (anchor links w/ titles)', () => {
    const html = `
      <a href="/menu">Menü</a>
      <a href="/sirkuler/2026-5">2026/5 Sıralı KDV Tebliği Değişikliği 14.03.2026</a>
      <a href="https://gib.gov.tr/x">Geçici Vergi Beyannamesi Hakkında Duyuru</a>
      <a href="/short">kısa</a>`
    const items = mevzuatHtmlCoz(html, 'https://www.gib.gov.tr')
    assert.equal(items.length, 2) // menu + "kısa" filtered out
    assert.ok((items[0]!.url || '').startsWith('https://www.gib.gov.tr/sirkuler/'))
    assert.equal(items[0]!.tarih, '14.03.2026')
    assert.ok(items.every((i) => i.baslik.length >= 15))
  })
  it('dedupes by url and caps the list', () => {
    const html = '<a href="/a">Aynı başlık tekrar tekrar burada</a><a href="/a">Aynı başlık tekrar tekrar burada</a>'
    assert.equal(mevzuatHtmlCoz(html).length, 1)
  })
})
