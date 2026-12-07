import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { kdvOzetHesapla, oncekiDonem } from './kdvOzet'

describe('kdvOzetHesapla', () => {
  it('bos islem listesinde bosMu=true ve sifir dondurur', () => {
    const o = kdvOzetHesapla([], '2026-11')
    assert.equal(o.bosMu, true)
    assert.equal(o.netKdv, 0)
    assert.equal(o.toplamIslem, 0)
  })

  it('satis/gider/kira/bordrodan net KDV ve toplamlari hesaplar', () => {
    const o = kdvOzetHesapla([
      { islem_turu: 'satis', tutar: 1000, kdv_tutari: 200, belge_turu: 'efatura', onaylandi: true },
      { islem_turu: 'gider', tutar: 500, kdv_tutari: 100, belge_turu: 'kagit_fatura', onaylandi: true },
      { islem_turu: 'kira', tutar: 300, kdv_tutari: 60, belge_turu: 'kira', onaylandi: true },
      { islem_turu: 'bordro', tutar: 800, belge_turu: 'puantaj', onaylandi: true },
    ], '2026-11')
    assert.equal(o.bosMu, false)
    assert.equal(o.satisToplami, 1000)
    assert.equal(o.giderToplami, 800) // gider 500 + kira 300
    assert.equal(o.bordroToplami, 800)
    assert.equal(o.kdvTahsilat, 200)
    assert.equal(o.kdvIndirilen, 160) // 100 + 60
    assert.equal(o.netKdv, 40)
    assert.equal(o.stopajToplami, 60) // kira 300 * 0.20
    assert.equal(o.toplamIslem, 4)
    assert.ok(o.belgeTuruOzet['efatura'])
  })

  it('onaylanmamis islemleri inceleme gereken sayar ve uyarir', () => {
    const o = kdvOzetHesapla([
      { islem_turu: 'satis', tutar: 1000, kdv_tutari: 200, onaylandi: false },
      { islem_turu: 'satis', tutar: 1000, kdv_tutari: 200, mutabakat_durumu: 'bekliyor', onaylandi: true },
    ], '2026-11')
    assert.equal(o.incelemeGereken, 2)
    assert.ok(o.uyarilar.some((u) => u.includes('onaylanmadı')))
    assert.ok(o.uyarilar.some((u) => u.includes('KDV-1')))
  })
})

describe('oncekiDonem', () => {
  it('ay basini bir geri alir, yil sinirini asar', () => {
    assert.equal(oncekiDonem('2026-11'), '2026-10')
    assert.equal(oncekiDonem('2026-01'), '2025-12')
  })
})
