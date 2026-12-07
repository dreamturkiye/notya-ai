import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { bankaTani, posTakasPenceresi } from './bankaProfilleri'

describe('bankaTani', () => {
  it('identifies major Turkish banks from statement text', () => {
    assert.equal(bankaTani('T.C. ZİRAAT BANKASI A.Ş. Hesap Ekstresi').kod, 'ziraat')
    assert.equal(bankaTani('GARANTİ BBVA').kod, 'garanti')
    assert.equal(bankaTani('Yapı Kredi Bankası').kod, 'yapikredi')
    assert.equal(bankaTani('TÜRKİYE İŞ BANKASI').kod, 'isbank')
    assert.equal(bankaTani('VakıfBank').kod, 'vakifbank')
  })
  it('returns bilinmeyen for an unknown source', () => {
    assert.equal(bankaTani('Some Foreign Bank Ltd').kod, 'bilinmeyen')
  })
  it('gives a wider reconciliation window for an unknown bank', () => {
    assert.ok(posTakasPenceresi(bankaTani('Foreign')) >= posTakasPenceresi(bankaTani('Akbank')))
  })
})
