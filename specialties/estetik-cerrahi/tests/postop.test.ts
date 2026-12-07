import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { POSTOP_TAKVIM, postopTakvim, postopOzet } from '../engines/postop'
import { ONAM_ISLEMLERI } from '../engines/onam'

const YASAK = /\b(mg|ml|cc|ünite|doz|tanı:|ICD-?10|PASI|greft|dB)\b/i

describe('estetik/plastik cerrahi postop takvimi', () => {
  it('her işlemin kendi izlem takvimi var (≥3 kilometre taşı)', () => {
    for (const i of ONAM_ISLEMLERI) {
      const t = POSTOP_TAKVIM[i.kod]
      assert.ok(t && t.length >= 3, `${i.kod} takvim ${t?.length}`)
      for (const k of t) assert.ok(!YASAK.test(k.ad), `${i.kod} sızıntı: ${k.ad}`)
    }
  })

  it('tarih verilmezse tarihsiz, verilirse iso + durum atanır', () => {
    const tarihsiz = postopTakvim('rinoplasti')
    assert.ok(tarihsiz.every((s) => s.durum === 'tarihsiz' && !s.iso))
    const tarihli = postopTakvim('rinoplasti', '2026-01-01', '2026-01-08')
    assert.ok(tarihli[0].iso === '2026-01-02')
    assert.equal(tarihli[0].durum, 'gecikti')          // 1. gün = 01-02, bugün 01-08 → geçti
    assert.ok(tarihli.some((s) => s.durum === 'planli')) // uzak kalemler
  })

  it('işlemler arası takvim farklıdır (rinoplasti ≠ abdominoplasti)', () => {
    const rino = POSTOP_TAKVIM['rinoplasti'].map((k) => k.gun).join(',')
    const abdo = POSTOP_TAKVIM['abdominoplasti'].map((k) => k.gun).join(',')
    assert.notEqual(rino, abdo)
    assert.match(postopOzet('rinoplasti'), /kilometre taşı/)
  })
})
