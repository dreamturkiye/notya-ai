import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { maliEylemBul, maliEylemler } from './kayit'
import { t3Mi } from './yasakli'

describe('MALI-GOREV-01 — Derya Faz-1 komutları kayıtlı', () => {
  const komutlar = ['haftalik_beyan_hazirla', 'eksik_belge_topla', 'onay_bekleyenleri_ozetle']

  it('üç komut da kayıt defterinde ve T3 değil', () => {
    for (const k of komutlar) {
      const e = maliEylemBul(k)
      assert.ok(e, `${k} kayıtlı olmalı`)
      assert.equal(e!.mukellefGerekli, false, `${k} ofis geneli (mükellef gerektirmez)`)
      assert.equal(t3Mi(k), false, `${k} T3 olmamalı`)
    }
  })

  it('komutlar araç kataloğunda tekil anahtarlarla görünür', () => {
    const anahtarlar = maliEylemler().map((e) => e.anahtar)
    for (const k of komutlar) assert.equal(anahtarlar.filter((a) => a === k).length, 1)
  })
})
