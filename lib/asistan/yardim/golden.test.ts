/**
 * NOTYA-YARDIM-01 — altın küme: temsilî TR "nasıl yapılır" soruları doğru girişi bulur ve cevap
 * yalnız GERÇEK menü yolunu/başlığı içerir (uydurma yok — cevap KB alanlarından kurulur).
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { yardimGetir } from './getir'
import { yardimMetniKur } from './yardimCevapla'
import { yardimKb } from './kb'
import { GOLDEN_DOKTOR, GOLDEN_MALI } from './goldenSet'

describe('NOTYA-YARDIM-01 altın küme', () => {
  for (const g of GOLDEN_DOKTOR) {
    it(`"${g.soru}" → ${g.beklenenId}`, () => {
      const eslesmeler = yardimGetir({ mesaj: g.soru, meslek: 'doktor', specialty: g.specialty ?? undefined })
      assert.ok(eslesmeler.length > 0, 'hiç eşleşme yok')
      assert.equal(eslesmeler[0].giris.id, g.beklenenId,
        `beklenen ${g.beklenenId}, gelen ${eslesmeler[0].giris.id}`)
      const { ekran, birincil } = yardimMetniKur(eslesmeler)
      assert.ok(birincil && ekran.includes(birincil.baslik), 'cevap gerçek başlığı içermeli')
      assert.ok(birincil && ekran.includes(birincil.menuYolu), 'cevap gerçek menü yolunu içermeli')
    })
  }

  for (const g of GOLDEN_MALI) {
    it(`[mali] "${g.soru}" → ${g.beklenenId}`, () => {
      const eslesmeler = yardimGetir({ mesaj: g.soru, meslek: 'mali_musavirlik' })
      assert.ok(eslesmeler.length > 0, 'hiç eşleşme yok')
      assert.equal(eslesmeler[0].giris.id, g.beklenenId,
        `beklenen ${g.beklenenId}, gelen ${eslesmeler[0].giris.id}`)
      const { ekran, birincil } = yardimMetniKur(eslesmeler)
      assert.ok(birincil && ekran.includes(birincil.baslik), 'cevap gerçek başlığı içermeli')
      assert.ok(birincil && ekran.includes(birincil.menuYolu), 'cevap gerçek menü yolunu içermeli')
    })
  }

  it('TEMELLENDİRME: boş eşleşmede bile cevap uydurma yol içermez (yalnız yönlendirici soru)', () => {
    const { ekran, birincil } = yardimMetniKur([])
    assert.equal(birincil, null)
    assert.ok(!/\/(dashboard|doktor-tools|ozel-branslar)\//.test(ekran), 'uydurma rota sızmamalı')
  })

  it('her golden beklenen id KB\'de gerçekten var', () => {
    const idler = new Set(yardimKb().girisler.map((g) => g.id))
    for (const g of GOLDEN_DOKTOR) assert.ok(idler.has(g.beklenenId), `golden id KB\'de yok: ${g.beklenenId}`)
  })
})
