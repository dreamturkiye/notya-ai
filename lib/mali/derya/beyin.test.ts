import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  asamaBul,
  deryaAsamaKurali,
  deryaBeyinBlogu,
  ogrenilenVarMi,
  DERYA_MEVZUAT,
  DERYA_UZMAN_KURALLARI,
  ivmeHesapla,
  rutinTuret,
  duzeltmeAnaliz,
  type HafizaOzeti,
} from './beyin'
import { asamaBul as doktorAsamaBul } from '@/lib/doktor/hafiza'

describe('Derya brain = Ayşe brain, 1:1', () => {
  it('reuses the exact same relationship-stage engine as the doctor side', () => {
    for (const s of [0, 1, 4, 5, 9, 10, 20, 29, 30, 50]) {
      assert.equal(asamaBul(s), doktorAsamaBul(s), `seans ${s}`)
    }
  })

  it('reaches meslektaş (visible colleague) at session 10 and ortak at 30', () => {
    assert.equal(asamaBul(9), 'alisma')
    assert.equal(asamaBul(10), 'meslektas')
    assert.equal(asamaBul(29), 'meslektas')
    assert.equal(asamaBul(30), 'ortak')
  })

  it('re-exports the shared learning engines (acceleration, routine, revision)', () => {
    assert.equal(typeof ivmeHesapla, 'function')
    assert.equal(typeof rutinTuret, 'function')
    assert.equal(typeof duzeltmeAnaliz, 'function')
    // the revision-learning engine works over mali draft vs müşavir-corrected text too
    // (the shared engine's field taxonomy is SOAP-named; the mali field map is a follow-up —
    // see docs/OPEN-COMMITMENTS.md MALI-DERYA-REVIZYON-01).
    const deltalar = duzeltmeAnaliz({ degerlendirme: 'KDV %18 uygulandı' }, { degerlendirme: 'KDV %20 uygulandı' })
    assert.ok(Array.isArray(deltalar))
  })
})

describe('mali domain injection (not a fork)', () => {
  it('carries the expert mali mevzuat anchors', () => {
    assert.ok(DERYA_MEVZUAT.includes('KDV Kanunu'))
    assert.ok(DERYA_MEVZUAT.includes('MASAK (5549 s.K.)'))
    assert.ok(DERYA_UZMAN_KURALLARI.some((r) => r.includes('SMMM')))
    assert.ok(DERYA_UZMAN_KURALLARI.some((r) => r.toLowerCase().includes('gönderİmİ'.toLowerCase()) || r.includes('müşavirdedir')))
  })

  it('speaks mali vocabulary (müşavir/mükellef/oturum), never doctor wording', () => {
    const k = deryaAsamaKurali('meslektas', 12, true)
    assert.ok(k.includes('MESLEKTAŞ'))
    assert.ok(k.includes('oturum'))
    assert.ok(!/doktor|hasta|muayene/i.test(k), 'no doctor wording leaks into Derya')
  })

  it('does not fake familiarity when nothing has been learned (Ayşe honesty rule)', () => {
    const k = deryaAsamaKurali('meslektas', 12, false)
    assert.ok(/Sahte tanıdıklık YAPMA/i.test(k))
  })
})

describe('deryaBeyinBlogu', () => {
  const ozet: HafizaOzeti = {
    iliski: { doctor_id: 'm1', seans_sayisi: 12, ilk_seans_gunu: null, son_seans_gunu: null, toplam_not: 0, toplam_sohbet: 20, toplam_duzeltme: 2, rutin: {}, ozet: null, ozet_seans: 0 },
    asama: 'meslektas',
    kesinKayitlar: [{ kategori: 'uslup', anahtar: 'hitap', deger: 'Hoca diye seslen', kaynak: 'doktor_soyledi', kanit_sayisi: 2, kesin: true, aktif: true }],
    belirsizKayitlar: [],
    stilProfili: 'kısa ve net',
  }

  it('renders the memory block with mali framing when a relationship exists', () => {
    const b = deryaBeyinBlogu(ozet)
    assert.ok(b.includes('MÜŞAVIR İLİŞKİSİ'))
    assert.ok(b.includes('MESLEKTAŞ'))
    assert.ok(b.includes('hitap'))
    assert.equal(ogrenilenVarMi(ozet), true)
  })

  it('returns empty for no relationship (lean first-contact prompt)', () => {
    assert.equal(deryaBeyinBlogu(null), '')
    assert.equal(ogrenilenVarMi(null), false)
  })
})
