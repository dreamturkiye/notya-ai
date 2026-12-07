import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  eksikBelgeGorevi, beyanRiskiGorevi, otomatikGorevler, eksikBelgeAnahtari, beyanRiskAnahtari,
  type EksikBelgeSinyali, type BeyanRiskSinyali,
} from './otomasyon'

describe('MALI-GOREV-01 sekreter otomasyonu', () => {
  it('eksik belge → belge_topla görevi (Derya mesajı + dedup anahtarı); eksik yoksa null', () => {
    const s: EksikBelgeSinyali = { musteriId: 'c1', musteriAd: 'Kafe A', donem: '2026-12', eksikAdlari: ['Z raporu', 'Kira'], hatirlatma: 'Merhaba Kafe A, ... — Uzman Derya Yılmaz' }
    const g = eksikBelgeGorevi(s, { atananPersonelId: 'p1' })!
    assert.equal(g.tur, 'belge_topla')
    assert.equal(g.kaynak, 'otomatik')
    assert.equal(g.atanan_personel_id, 'p1')
    assert.equal(g.taslak_mesaj, s.hatirlatma)
    assert.equal(g.otomatik_anahtar, eksikBelgeAnahtari('c1', '2026-12'))
    assert.equal(eksikBelgeGorevi({ ...s, eksikAdlari: [], hatirlatma: null }), null)
  })

  it('beyan riski → ara görevi yalnız eşik içinde; uzaksa null', () => {
    const yakin: BeyanRiskSinyali = { beyanId: 'b1', musteriId: 'c1', musteriAd: 'Kafe A', beyanTuru: 'KDV-1 Beyannamesi', sonGun: '2026-12-10', gunKaldi: 3 }
    const g = beyanRiskiGorevi(yakin, { atananPersonelId: 'p1' })!
    assert.equal(g.tur, 'ara')
    assert.equal(g.son_tarih, '2026-12-10')
    assert.equal(g.otomatik_anahtar, beyanRiskAnahtari('b1'))
    assert.ok(g.taslak_mesaj && g.taslak_mesaj.includes('KDV-1'))
    assert.equal(beyanRiskiGorevi({ ...yakin, gunKaldi: 20 }), null) // eşik dışı (varsayılan 7)
  })

  it('geçmiş beyan için "gün geçti" ifadesi', () => {
    const g = beyanRiskiGorevi({ beyanId: 'b2', musteriId: 'c2', musteriAd: '', beyanTuru: 'Muhtasar', sonGun: '2026-12-01', gunKaldi: -2 })!
    assert.ok(g.baslik.includes('gün geçti'))
  })

  it('otomatikGorevler — iki kaynağı birleştirir, dedup anahtarları farklı', () => {
    const gorevler = otomatikGorevler({
      eksikBelge: [{ musteriId: 'c1', musteriAd: 'A', donem: '2026-12', eksikAdlari: ['Kira'], hatirlatma: 'x' }],
      beyanRisk: [{ beyanId: 'b1', musteriId: 'c1', musteriAd: 'A', beyanTuru: 'KDV', sonGun: '2026-12-10', gunKaldi: 2 }],
    }, { atananPersonelId: 'p1' })
    assert.equal(gorevler.length, 2)
    const anahtarlar = new Set(gorevler.map((g) => g.otomatik_anahtar))
    assert.equal(anahtarlar.size, 2)
  })
})
