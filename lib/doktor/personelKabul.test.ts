/** SEKRETER-DENETIM-2026-11 — invite acceptance never takes over an existing login. */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { mevcutHesapKarari } from './personelKabul'

const DAVET_HEKIM = '11111111-1111-4111-8111-111111111111'

describe('personel daveti — mevcut hesap kararı', () => {
  it('hekim hesabı hiçbir zaman personel davetine bağlanmaz', () => {
    assert.equal(mevcutHesapKarari({ doktorProfili: { id: 'x', profession_type: 'doktor' }, user_metadata: {}, last_sign_in_at: null }, DAVET_HEKIM).tur, 'doktor_hesabi')
    assert.equal(mevcutHesapKarari({ doktorProfili: { id: DAVET_HEKIM, profession_type: null }, user_metadata: {}, last_sign_in_at: null }, DAVET_HEKIM).tur, 'doktor_hesabi')
  })
  it('yarım kalmış kabul (davetle açılmış, hiç giriş yapılmamış) şifreyi ayarlayabilir', () => {
    assert.equal(mevcutHesapKarari({ doktorProfili: null, user_metadata: { personel: true }, last_sign_in_at: null }, DAVET_HEKIM).tur, 'sifre_ayarla')
  })
  it('başka hekimin kullanılan personel hesabı: mevcut şifre istenir, şifre değişmez (hesap ele geçirme kapalı)', () => {
    assert.equal(mevcutHesapKarari({ doktorProfili: null, user_metadata: { personel: true }, last_sign_in_at: '2026-11-01T10:00:00Z' }, DAVET_HEKIM).tur, 'sifre_dogrula')
  })
  it('davetle açılmamış her başka hesap (mali, avukat, eski kayıt): mevcut şifre istenir', () => {
    assert.equal(mevcutHesapKarari({ doktorProfili: null, user_metadata: {}, last_sign_in_at: null }, DAVET_HEKIM).tur, 'sifre_dogrula')
    assert.equal(mevcutHesapKarari({ doktorProfili: { id: 'y', profession_type: 'mali' }, user_metadata: null, last_sign_in_at: null }, DAVET_HEKIM).tur, 'sifre_dogrula')
  })
})
