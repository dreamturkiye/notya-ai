import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { zRaporuTopluIsle } from './zRaporuToplu'
import type { ZRaporuGirdi } from './zRaporu'

function z(tarih: string, no: string, ok = true): ZRaporuGirdi {
  return {
    tarih, belgeNo: no,
    kdvDetay: ok
      ? [{ oranBp: 2000, matrahKurus: 100000, kdvKurus: 20000 }]
      : [{ oranBp: 2000, matrahKurus: 100000, kdvKurus: 9000 }], // bad KDV arithmetic
    toplamKurus: ok ? 120000 : 109000,
    nakitKurus: null, kartKurus: null,
  }
}

describe('zRaporuTopluIsle', () => {
  it('processes a month, aggregates per rate, and separates exceptions', () => {
    const r = zRaporuTopluIsle([z('2026-02-01', 'Z1'), z('2026-02-02', 'Z2'), z('2026-02-03', 'Z3', false)])
    assert.equal(r.gunToplam, 3)
    assert.equal(r.islenen, 2)
    assert.equal(r.istisna, 1)
    assert.equal(r.aylikMatrahKurus, 200000)
    assert.equal(r.aylikKdvKurus, 40000)
    assert.equal(r.oranToplamlari.length, 1)
    assert.equal(r.oranToplamlari[0].kdvKurus, 40000)
    assert.ok(r.mesaj.includes("2'ini işledim"))
    assert.equal(r.gunSayisi, 2)
    // the bad day has a HATA and no voucher
    const bad = r.gunler.find((g) => g.belgeNo === 'Z3')
    assert.equal(bad?.gecerli, false)
    assert.ok(bad!.hatalar.length > 0)
  })
})
