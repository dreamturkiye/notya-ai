import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { masakDesenBul } from './masakDesen'
import type { MasakIslem } from '@/lib/mali/masakEngine'

function nakit(musteriId: string, müşteriAdi: string, tutar: number, tarih: string): MasakIslem {
  return { musteriId, müşteriAdi, islemTipi: 'nakit_tahsilat', tutar, tarih }
}

describe('masakDesenBul', () => {
  it('detects structuring (bölme): sub-threshold cash summing over the limit, same day/customer', () => {
    const d = masakDesenBul([
      nakit('m1', 'Ahmet Ltd', 15000, '2026-02-02'),
      nakit('m1', 'Ahmet Ltd', 16000, '2026-02-02'),
    ])
    const bolme = d.find((x) => x.tip === 'bolme')
    assert.ok(bolme)
    assert.equal(bolme!.ciddiyet, 'yuksek')
    assert.equal(bolme!.toplamTutar, 31000)
    assert.ok(bolme!.yasalDayanak.some((y) => y.includes('5549')))
  })

  it('detects round-amount clustering', () => {
    const d = masakDesenBul([
      nakit('m2', 'Beta', 9000, '2026-02-03'),
      nakit('m2', 'Beta', 9000, '2026-02-03'),
      nakit('m2', 'Beta', 9000, '2026-02-03'),
    ])
    assert.ok(d.some((x) => x.tip === 'yuvarlak_kumeleme' || x.tip === 'bolme' || x.tip === 'tekrarli_nakit'))
    assert.ok(d.some((x) => x.tip === 'yuvarlak_kumeleme'))
  })

  it('does not flag a single ordinary sub-threshold cash movement', () => {
    const d = masakDesenBul([nakit('m3', 'Cem', 5000, '2026-02-04')])
    assert.equal(d.length, 0)
  })

  it('ignores non-cash transactions', () => {
    const d = masakDesenBul([
      { musteriId: 'm4', müşteriAdi: 'D', islemTipi: 'eft', tutar: 20000, tarih: '2026-02-05' },
      { musteriId: 'm4', müşteriAdi: 'D', islemTipi: 'havale', tutar: 20000, tarih: '2026-02-05' },
    ])
    assert.equal(d.length, 0)
  })
})
