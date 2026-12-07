import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { maliRevizyonAnaliz, revizyondanOgrenme, revizyonNotu } from './revizyon'

describe('maliRevizyonAnaliz', () => {
  it('captures a hesap-kodu correction (structured)', () => {
    const d = maliRevizyonAnaliz({ hesapKodu: '770', kdvOrani: 20 }, { hesapKodu: '153', kdvOrani: 20 })
    assert.equal(d.length, 1)
    assert.equal(d[0].alan, 'hesapKodu')
    assert.equal(d[0].sonrasi, '153')
    assert.equal(d[0].tur, 'yapisal')
  })

  it('captures a KDV rate correction', () => {
    const d = maliRevizyonAnaliz({ kdvOrani: 18 }, { kdvOrani: 20 })
    assert.ok(d.some((x) => x.alan === 'kdvOrani' && x.sonrasi === '20'))
  })

  it('uses the shared free-text engine for the açıklama field', () => {
    const d = maliRevizyonAnaliz({ aciklama: 'Kira gideri Şubat' }, { aciklama: 'İşyeri kira gideri Şubat 2026' })
    assert.ok(d.some((x) => x.alan === 'aciklama' && x.tur === 'metin'))
  })
})

describe('revizyondanOgrenme (closes the loop into the learned-account store)', () => {
  it('turns a hesap-kodu correction into a learning record', () => {
    const d = maliRevizyonAnaliz({ hesapKodu: '770' }, { hesapKodu: '153' })
    const kayit = revizyondanOgrenme('Migros', d, '2026-02-01')
    assert.ok(kayit)
    assert.equal(kayit!.hesapKodu, '153')
    assert.equal(kayit!.firmaAdi, 'Migros')
  })
  it('returns null when there is no account correction', () => {
    assert.equal(revizyondanOgrenme('X', maliRevizyonAnaliz({ kdvOrani: 18 }, { kdvOrani: 20 })), null)
  })
})

describe('revizyonNotu', () => {
  it('writes a colleague-style memory note', () => {
    const d = maliRevizyonAnaliz({ hesapKodu: '770', kdvOrani: 18 }, { hesapKodu: '153', kdvOrani: 20 })
    const n = revizyonNotu(d)
    assert.ok(n && n.includes('153') && n.includes('%20'))
  })
})
