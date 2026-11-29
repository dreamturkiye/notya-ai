import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { gonderenAdresi, resendGovdesi } from './gonder'
import { VARSAYILAN_GONDEREN } from './sabitler'

describe('Resend payload', () => {
  it('List-Unsubscribe + one-click and pazarlama tag; from stays on notya.io', () => {
    const g = resendGovdesi({
      to: 'hekim@ornek.tr',
      subject: 'Ayşe Kaya',
      html: '<p>x</p>',
      text: 'x',
      unsubUrl: 'https://www.notya.io/api/pazarlama/unsub?t=abc',
      idempotencyKey: 'k',
    }, 'Notya <meslek@notya.io>')
    const h = g.headers as Record<string, string>
    assert.equal(h['List-Unsubscribe'], '<https://www.notya.io/api/pazarlama/unsub?t=abc>')
    assert.equal(h['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click')
    assert.deepEqual(g.tags, [{ name: 'kanal', value: 'pazarlama' }])
    assert.equal(g.from, 'Notya <meslek@notya.io>')
    assert.equal(gonderenAdresi('evil@elsewhere.com'), VARSAYILAN_GONDEREN)
    assert.equal(gonderenAdresi('Notya <meslek@outreach.notya.io>'), 'Notya <meslek@outreach.notya.io>')
  })
})
