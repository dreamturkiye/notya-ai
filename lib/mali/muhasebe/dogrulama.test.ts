import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { vknGecerli, tcknGecerli, vknVeyaTcknGecerli, ibanGecerli, plakaNormalize, plakaGecerli } from './dogrulama'

describe('VKN', () => {
  it('accepts a checksum-valid VKN', () => assert.equal(vknGecerli('1111111114'), true))
  it('rejects a bad checksum', () => assert.equal(vknGecerli('1111111111'), false))
  it('rejects wrong length', () => assert.equal(vknGecerli('12345'), false))
})

describe('TCKN', () => {
  it('accepts a checksum-valid TCKN', () => assert.equal(tcknGecerli('10000000146'), true))
  it('rejects a bad checksum', () => assert.equal(tcknGecerli('10000000140'), false))
  it('rejects leading zero', () => assert.equal(tcknGecerli('01000000146'), false))
})

describe('VKN or TCKN', () => {
  it('routes by length', () => {
    assert.equal(vknVeyaTcknGecerli('1111111114'), true)
    assert.equal(vknVeyaTcknGecerli('10000000146'), true)
    assert.equal(vknVeyaTcknGecerli('123'), false)
  })
})

describe('IBAN', () => {
  it('accepts a mod-97-valid TR IBAN', () => assert.equal(ibanGecerli('TR33 0006 1005 1978 6457 8413 26'), true))
  it('rejects a corrupted IBAN', () => assert.equal(ibanGecerli('TR33 0006 1005 1978 6457 8413 27'), false))
  it('enforces TR when asked', () => assert.equal(ibanGecerli('GB82 WEST 1234 5698 7654 32', true), false))
})

describe('plaka', () => {
  it('normalises spaces/hyphens', () => assert.equal(plakaNormalize('34 abc 123'), '34ABC123'))
  it('validates province + letters + digits', () => {
    assert.equal(plakaGecerli('34 ABC 123'), true)
    assert.equal(plakaGecerli('06A1234'), true)
    assert.equal(plakaGecerli('99ABC123'), false) // province out of 01–81
    assert.equal(plakaGecerli('34ABCD123'), false) // 4 letters
  })
})
