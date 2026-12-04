/**
 * PAZARLAMA-AJAN-01 — intent score + 24h acceleration on click/video.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { kizginMi, niyetUygula } from './niyet'
import { NIYET_HIZ_MS } from './sabitler'

const simdi = 1_800_000_000_000
const besGun = simdi + 5 * 86400000

describe('niyetUygula', () => {
  it('tıklama ve video izleme bir sonraki cron yuvasına çeker', () => {
    const tik = niyetUygula({ mevcut: 10, olay: 'clicked', simdiMs: simdi, sonrakiMs: besGun })
    assert.equal(tik.hizlandir, true)
    assert.equal(tik.sonrakiMs, simdi + NIYET_HIZ_MS)
    assert.ok(tik.intent_score > 10)
    const vid = niyetUygula({ mevcut: tik.intent_score, olay: 'video_watched', simdiMs: simdi, sonrakiMs: tik.sonrakiMs })
    assert.equal(vid.hizlandir, true)
    assert.equal(vid.sonrakiMs, simdi + NIYET_HIZ_MS)
    assert.ok(vid.intent_score > tik.intent_score)
  })
  it('açılma hızlandırmaz; şikayet bastırır ve yükseltir', () => {
    const ac = niyetUygula({ mevcut: 0, olay: 'opened', simdiMs: simdi, sonrakiMs: besGun })
    assert.equal(ac.hizlandir, false)
    assert.equal(ac.sonrakiMs, besGun)
    const sik = niyetUygula({ mevcut: 20, olay: 'complained', simdiMs: simdi })
    assert.equal(sik.bastir, 'unsub')
    assert.equal(sik.yukselt, true)
  })
  it('kızgın yanıt yükseltir', () => {
    assert.equal(kizginMi('Bu spam, avukatıma şikayet edeceğim'), true)
    const r = niyetUygula({ mevcut: 5, olay: 'replied', simdiMs: simdi, yanitMetni: 'rahatsız etmeyin' })
    assert.equal(r.yukselt, true)
  })
})
