import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { giderFisTaslagi, giderGirdiHazirla } from './giderFisi'
import type { OgrenmeKaydi } from './hesapKoduOgrenme'

const gecmis: OgrenmeKaydi[] = [
  { firmaAdi: 'Migros Ticaret A.Ş.', hesapKodu: '153', onayTarihi: '2026-01-10' },
  { firmaAdi: 'MİGROS TİC.', hesapKodu: '153', onayTarihi: '2026-01-20' },
  { firmaAdi: 'Migros', hesapKodu: '153', onayTarihi: '2026-01-25' },
]

describe('giderFisTaslagi', () => {
  it('drafts a balanced purchase voucher on the learned account, auto-approvable when confident', () => {
    const t = giderFisTaslagi({
      gider: { tarih: '2026-02-01', firmaAdi: 'Migros Market', belgeNo: 'FTR-1', matrahKurus: 100000, kdvKurus: 10000 },
      gecmis,
      guvenSkor: 90,
    })
    assert.equal(t.fis.dengeli, true)
    assert.equal(t.hesapKodu, '153')
    assert.equal(t.fis.satirlar.find((s) => s.hesapKodu === '153')?.borcKurus, 100000)
    assert.equal(t.fis.satirlar.find((s) => s.hesapKodu === '191')?.borcKurus, 10000)
    assert.equal(t.otomatikOnaylanabilir, true)
  })

  it('falls back to 770 and withholds auto-approval when there is no precedent', () => {
    const t = giderFisTaslagi({
      gider: { tarih: '2026-02-01', firmaAdi: 'Yeni Tedarikçi', belgeNo: 'FTR-2', matrahKurus: 100000, kdvKurus: 20000 },
      gecmis,
      guvenSkor: 95,
    })
    assert.equal(t.hesapKodu, '770')
    assert.equal(t.otomatikOnaylanabilir, false)
    assert.ok(t.notlar.some((n) => n.includes('varsayılan')))
  })

  it('withholds auto-approval when read confidence is low even with a learned account', () => {
    const t = giderFisTaslagi({
      gider: { tarih: '2026-02-01', firmaAdi: 'Migros', belgeNo: 'FTR-3', matrahKurus: 100000, kdvKurus: 10000 },
      gecmis,
      guvenSkor: 60,
    })
    assert.equal(t.otomatikOnaylanabilir, false)
    assert.ok(t.notlar.some((n) => n.includes('Okuma güveni düşük')))
  })

  it('applies binek-araç KKEG when a registered plate appears in the text', () => {
    const t = giderFisTaslagi({
      gider: { tarih: '2026-02-01', firmaAdi: 'Opet', belgeNo: 'FTR-4', matrahKurus: 100000, kdvKurus: 20000, metin: 'Akaryakıt 34 ABC 123 plakalı araç' },
      kayitliPlakalar: ['34 ABC 123'],
      guvenSkor: 90,
    })
    assert.equal(t.kkeg.uygulandi, true)
    assert.equal(t.kkeg.plaka, '34ABC123')
    assert.equal(t.kkeg.oranBp, 3000)
    // 30% of 100000 matrah + 30% of 20000 KDV = 30000 + 6000 = 36000 to 689
    assert.equal(t.fis.satirlar.find((s) => s.hesapKodu === '689')?.borcKurus, 36000)
    assert.equal(t.fis.dengeli, true)
  })

  it('does not apply KKEG when no registered plate is present', () => {
    const t = giderFisTaslagi({
      gider: { tarih: '2026-02-01', firmaAdi: 'Opet', belgeNo: 'FTR-5', matrahKurus: 100000, kdvKurus: 20000, metin: 'Akaryakıt' },
      kayitliPlakalar: ['34 ABC 123'],
      guvenSkor: 90,
    })
    assert.equal(t.kkeg.uygulandi, false)
    assert.equal(t.fis.satirlar.some((s) => s.hesapKodu === '689'), false)
  })
})

describe('giderGirdiHazirla', () => {
  it('maps TRY extraction to kuruş', () => {
    const g = giderGirdiHazirla({ tarih: '2026-02-01', firmaAdi: 'X', belgeNo: 'N', kdvHaricTutar: 1000, kdvTutari: 200 })
    assert.ok(g)
    assert.equal(g!.matrahKurus, 100000)
    assert.equal(g!.kdvKurus, 20000)
  })
  it('returns null when the base/VAT cannot be read', () => {
    assert.equal(giderGirdiHazirla({ tarih: '2026-02-01', firmaAdi: 'X' }), null)
  })
})
