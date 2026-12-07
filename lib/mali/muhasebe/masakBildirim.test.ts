import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { masakBildirimUret } from './masakBildirim'
import type { MasakIslem } from '@/lib/mali/masakEngine'

describe('masakBildirimUret', () => {
  it('drafts a nakit işlem bildirimi for a cash transaction at/over 30.000', () => {
    const r = masakBildirimUret([{ musteriId: 'm1', müşteriAdi: 'Ahmet Ltd', islemTipi: 'nakit_tahsilat', tutar: 35000, tarih: '2026-02-02' }])
    assert.ok(r.taslaklar.some((t) => t.tur === 'nakit_islem'))
    assert.ok(r.taslaklar[0].durum === 'taslak_bildirilecek')
    assert.ok(r.ozet.includes('MASAK portalından bildirilecek'))
  })

  it('drafts a şüpheli işlem bildirimi from a structuring pattern', () => {
    const r = masakBildirimUret([
      { musteriId: 'm2', müşteriAdi: 'Beta', islemTipi: 'nakit_tahsilat', tutar: 16000, tarih: '2026-02-03' },
      { musteriId: 'm2', müşteriAdi: 'Beta', islemTipi: 'nakit_tahsilat', tutar: 17000, tarih: '2026-02-03' },
    ])
    assert.ok(r.taslaklar.some((t) => t.tur === 'supheli_islem'))
    assert.ok(r.desenler.some((d) => d.tip === 'bolme'))
  })

  it('reports nothing to file when clean', () => {
    const r = masakBildirimUret([{ musteriId: 'm3', müşteriAdi: 'Cem', islemTipi: 'eft', tutar: 5000, tarih: '2026-02-04' }])
    assert.equal(r.taslaklar.length, 0)
    assert.ok(r.ozet.includes('tespit edilmedi'))
  })
})
