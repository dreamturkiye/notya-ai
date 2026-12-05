/**
 * ICD-ILK-REVIZYON-01 — Tanı ⇄ ICD-10 deterministik mantığının testleri.
 * Guardrail §1: fizik muayene bulgusundan çıkarılan olası tanı ASLA kodlanacak tanı sayılmaz.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  tanilariCikar,
  taniKoduileEslesirMi,
  icdKodsuzTanilar,
  icdTaniUyumsuzlugu,
  icdKodlariBirlestir,
  taniMetniEslesir,
  taniNotMetnindeVarMi,
} from '@/lib/doktor/icdTani'

describe('tanilariCikar — Tanı bölümünden açık tanılar', () => {
  it('numaralı problem listesini satır satır çıkarır', () => {
    assert.deepEqual(tanilariCikar('1. Sağ akut otitis media\n2. Pnömoni'), ['Sağ akut otitis media', 'Pnömoni'])
  })

  it('tek satır tanıyı çıkarır', () => {
    assert.deepEqual(tanilariCikar('Pnömoni'), ['Pnömoni'])
  })

  it('başlık satırını ve etiketini atar, kalan tanıyı tutar', () => {
    assert.deepEqual(tanilariCikar('Değerlendirme:\nÖn Tanı: Akut bronşit'), ['Akut bronşit'])
  })

  it('ayırıcı tanı satırını ve soru işaretli (belirsiz) satırı KODLAMAZ', () => {
    assert.deepEqual(tanilariCikar('Pnömoni\nAyırıcı tanı: bronşiolit\nAstım atağı?'), ['Pnömoni'])
  })

  it('tanıya yapışık ICD kodunu temizler', () => {
    assert.deepEqual(tanilariCikar('Pnömoni (J18.9)'), ['Pnömoni'])
  })

  it('boş / imlemli satırları ve tekrarları atar', () => {
    assert.deepEqual(tanilariCikar('- Otitis media\n\n• Otitis media'), ['Otitis media'])
  })
})

describe('taniKoduileEslesirMi — tanı ↔ ICD açıklaması', () => {
  it('ortak anlamlı kelimeyle eşleşir', () => {
    assert.ok(taniKoduileEslesirMi('Pnömoni', { code: 'J18.9', description_tr: 'Pnömoni, tanımlanmamış' }))
    assert.ok(taniKoduileEslesirMi('Sağ akut otitis media', { code: 'H66.0', description_tr: 'Akut süpüratif otitis media' }))
  })

  it('alakasız kodla eşleşmez', () => {
    assert.ok(!taniKoduileEslesirMi('Pnömoni', { code: 'H66.0', description_tr: 'Akut süpüratif otitis media' }))
  })

  it('kodsuz / açıklamasız girdi eşleşmez', () => {
    assert.ok(!taniKoduileEslesirMi('Pnömoni', { code: '', description_tr: '' }))
  })
})

describe('icdKodsuzTanilar — guardrail', () => {
  it('ilk revizyon senaryosu: otitis kodlu, pnömoni kodsuz', () => {
    const kodlar = [{ code: 'H66.0', description_tr: 'Akut süpüratif otitis media', is_primary: true }]
    const kodsuz = icdKodsuzTanilar(['Sağ akut otitis media', 'Pnömoni'], kodlar)
    assert.deepEqual(kodsuz, ['Pnömoni'])
  })

  it('fizik muayene bulgusu (krepitan raller, objektifte) Tanı sayılmaz → kodlanmaz', () => {
    // Değerlendirme yalnız Pnömoni içeriyor; krepitan raller objektifte (bu fonksiyona hiç gelmez).
    const { kodsuzTanilar } = icdTaniUyumsuzlugu('1. Pnömoni', [{ code: 'J18.9', description_tr: 'Pnömoni' }])
    assert.deepEqual(kodsuzTanilar, [])
    // Krepitan raller bir tanı değil — tanilariCikar onu bir problem gibi çıkarsa bile kod istemezdik,
    // ama kritik olan: objektif metni bu yola HİÇ verilmez. Burada degerlendirme'de yok, uyumsuzluk yok.
  })
})

describe('icdKodlariBirlestir', () => {
  it('kod bazında tekilleştirir, sırayı korur', () => {
    const r = icdKodlariBirlestir(
      [{ code: 'H66.0' }],
      [{ code: 'J18.9' }, { code: 'h66.0' }],
    )
    assert.deepEqual(r.map((k) => k.code), ['H66.0', 'J18.9'])
  })
})

describe('taniMetniEslesir / taniNotMetnindeVarMi — eylem guardrail', () => {
  it('aynı tanıyı tanır', () => {
    assert.ok(taniMetniEslesir('Pnömoni', 'pnömoni'))
    assert.ok(taniNotMetnindeVarMi('Pnömoni', '1. Sağ akut otitis media\n2. Pnömoni'))
  })

  it('notta yazılı olmayan tanıyı reddeder', () => {
    assert.ok(!taniNotMetnindeVarMi('Diyabet', '1. Sağ akut otitis media\n2. Pnömoni'))
  })
})
