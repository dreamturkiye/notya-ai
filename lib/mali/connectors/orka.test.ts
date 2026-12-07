import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { OrkaConnector, orkaTarih, orkaFisPayload, orkaEksikler, ORKA_FIS_TIPI, ORKA_BELGE_TIPI } from './orka'
import { BaglantiBekliyorError } from './types'
import { fisUret } from '../muhasebe/fisMotoru'

describe('orkaTarih', () => {
  it('formats ISO to gg.aa.yyyy', () => assert.equal(orkaTarih('2026-02-01'), '01.02.2026'))
})

describe('orkaFisPayload', () => {
  it('maps a voucher to mahsup with borç=-1 / alacak=1 and TRY amounts', () => {
    const fis = fisUret({ yon: 'alis', tarih: '2026-02-01', matrahKurus: 100000, kdvKurus: 20000, cari: { kod: '320.01', ad: 'Satıcı' } })
    const p = orkaFisPayload(fis, ORKA_BELGE_TIPI.fatura)
    assert.equal(p.fisTipi, ORKA_FIS_TIPI.mahsup)
    assert.equal(p.belgeTipi, 20)
    assert.equal(p.tarih, '01.02.2026')
    const debit = p.satirlar.find((s) => s.hesapKodu === '770')!
    assert.equal(debit.borcAlacak, -1)
    assert.equal(debit.tutar, 1000) // 100000 kuruş = 1000 TRY
    const credit = p.satirlar.find((s) => s.hesapKodu === '320.01')!
    assert.equal(credit.borcAlacak, 1)
    assert.equal(credit.tutar, 1200)
  })
})

describe('OrkaConnector (connection-pending, honest)', () => {
  it('reports baglanti_bekliyor with missing items', async () => {
    const c = new OrkaConnector({})
    const t = await c.baglantiTest()
    assert.equal(t.durum, 'baglanti_bekliyor')
    assert.ok((t.eksikler ?? []).length > 0)
  })
  it('never fabricates a live call — throws BaglantiBekliyorError', async () => {
    const c = new OrkaConnector({ baseUrl: 'http://x', apiKey: 'k', protectString: 's' })
    await assert.rejects(() => c.firmalar(), BaglantiBekliyorError)
    await assert.rejects(
      () => c.fisYaz('DB', fisUret({ yon: 'alis', tarih: '2026-02-01', matrahKurus: 100, kdvKurus: 20, cari: { kod: '320', ad: 'x' } }), 'key'),
      BaglantiBekliyorError,
    )
  })
  it('still lists O1/O2/O4 even when fully configured', () => {
    const e = orkaEksikler({ baseUrl: 'http://x', apiKey: 'k', protectString: 's' })
    assert.ok(e.some((x) => /O1/.test(x)))
  })
})
