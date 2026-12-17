import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { gonderenAdresi, resendGovdesi, yanitAdresi } from './gonder'
import { unsubMetniniDamgala } from './jeton'
import { izlemeOlayiCoz } from './izleme'
import { VARSAYILAN_GONDEREN, VARSAYILAN_YANIT } from './sabitler'

delete process.env.PAZARLAMA_REPLY_TO

describe('Resend payload', () => {
  it('List-Unsubscribe + one-click and pazarlama tag; from stays on notya.io', () => {
    const g = resendGovdesi({
      to: 'hekim@ornek.tr',
      subject: 'Ayşe Kaya',
      html: '<p>x</p>',
      text: 'x',
      unsubUrl: 'https://www.notya.io/api/pazarlama/unsub?t=abc',
      idempotencyKey: 'k',
    }, 'Notya <merhaba@notya.io>')
    const h = g.headers as Record<string, string>
    assert.equal(h['List-Unsubscribe'], '<https://www.notya.io/api/pazarlama/unsub?t=abc>')
    assert.equal(h['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click')
    assert.deepEqual(g.tags, [{ name: 'kanal', value: 'pazarlama' }])
    assert.equal(g.from, 'Notya <merhaba@notya.io>')
    assert.equal(g.reply_to, 'drhanmamur@notya.io')
    assert.equal(g.reply_to, VARSAYILAN_YANIT)
    assert.equal(gonderenAdresi('evil@elsewhere.com'), VARSAYILAN_GONDEREN)
    assert.equal(gonderenAdresi('Notya <merhaba@outreach.notya.io>'), 'Notya <merhaba@outreach.notya.io>')
    assert.equal(yanitAdresi('evil@elsewhere.com'), VARSAYILAN_YANIT)
    assert.equal(yanitAdresi('drhanmamur@notya.io'), 'drhanmamur@notya.io')
    assert.equal(yanitAdresi('Dr. Gökhan Mamur <dr.gokhan@notya.ai>'), 'Dr. Gökhan Mamur <dr.gokhan@notya.ai>')
  })
  it('unsubMetniniDamgala replaces a queued HMAC and {{unsub}} with the send-time URL', () => {
    const yeni = 'https://www.notya.io/api/pazarlama/unsub?t=prod'
    const html = unsubMetniniDamgala('<a href="https://www.notya.io/api/pazarlama/unsub?t=eski">listeden</a>', yeni)
    const text = unsubMetniniDamgala('çıkmak: {{unsub}}', yeni)
    assert.equal(html, '<a href="https://www.notya.io/api/pazarlama/unsub?t=prod">listeden</a>')
    assert.equal(text, 'çıkmak: https://www.notya.io/api/pazarlama/unsub?t=prod')
  })
  it('click webhook reads nested link', () => {
    const r = izlemeOlayiCoz(JSON.stringify({
      type: 'email.clicked',
      data: { email_id: 're_1', to: 'hekim@ornek.tr', click: { link: 'https://www.notya.io/demo' } },
    }))
    assert.equal('olay' in r && r.olay, 'clicked')
    if ('url' in r) assert.equal(r.url, 'https://www.notya.io/demo')
  })
})
