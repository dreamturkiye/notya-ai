/**
 * PAZARLAMA-DONUSUM-P0 — campaign /kayit e-mail-confirm skip is token + recency gated.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { tikJetonu } from './jeton'
import { kampanyaKayitOnaylanirMi } from './kayitOturum'

process.env.PAZARLAMA_UNSUB_SECRET = 'x'.repeat(32)

const CID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

describe('kampanyaKayitOnaylanirMi', () => {
  it('confirms only a matching kayit token on a just-created user', () => {
    const t = tikJetonu(CID, 'kayit')
    assert.ok(t)
    const simdi = Date.parse('2026-12-10T16:00:00.000Z')
    const user = {
      id: randomUUID(),
      created_at: '2026-12-10T15:50:00.000Z',
      user_metadata: { pazarlama_kayit_t: t },
    }
    assert.equal(kampanyaKayitOnaylanirMi({ jeton: t, user, simdiMs: simdi }).ok, true)
    assert.equal(kampanyaKayitOnaylanirMi({ jeton: t, user: { ...user, user_metadata: {} }, simdiMs: simdi }).ok, false)
    assert.equal(kampanyaKayitOnaylanirMi({
      jeton: t,
      user: { ...user, created_at: '2026-12-10T14:00:00.000Z' },
      simdiMs: simdi,
    }).ok, false)
    const demo = tikJetonu(CID, 'demo')
    assert.ok(demo)
    assert.equal(kampanyaKayitOnaylanirMi({
      jeton: demo,
      user: { ...user, user_metadata: { pazarlama_kayit_t: demo } },
      simdiMs: simdi,
    }).ok, false)
  })

  it('accepts a dene token too (dene forwards its token onto /kayit)', () => {
    const t = tikJetonu(CID, 'dene')
    assert.ok(t)
    const simdi = Date.parse('2026-12-10T16:00:00.000Z')
    const user = {
      id: randomUUID(),
      created_at: '2026-12-10T15:50:00.000Z',
      user_metadata: { pazarlama_kayit_t: t },
    }
    assert.equal(kampanyaKayitOnaylanirMi({ jeton: t, user, simdiMs: simdi }).ok, true)
  })
})
