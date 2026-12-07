import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { beyanDurumu, takvimPano, type TakvimGirdi } from './panel'

const bos: Omit<TakvimGirdi, 'bugun'> = { beyan: [], belge: [], onay: [], gorev: [], mevzuat: [], tatil: [] }

describe('MALI-TAKVIM-01 panel', () => {
  it('beyanDurumu — gönderildi > onay bekliyor > eksik > hazır', () => {
    assert.equal(beyanDurumu({ gonderildi: true, onayBekliyor: true, eksikBelge: true }), 'gonderildi')
    assert.equal(beyanDurumu({ gonderildi: false, onayBekliyor: true, eksikBelge: true }), 'onay_bekliyor')
    assert.equal(beyanDurumu({ gonderildi: false, onayBekliyor: false, eksikBelge: true }), 'eksik')
    assert.equal(beyanDurumu({ gonderildi: false, onayBekliyor: false, eksikBelge: false }), 'hazir')
  })

  it('takvimPano — tarihli kalemler Bugün/Bu Hafta/Bu Ay kovalarına doğru düşer', () => {
    const p = takvimPano({
      ...bos, bugun: '2026-12-07',
      beyan: [
        { id: 'o', musteriId: 'c', musteriAd: 'A', beyanTuru: 'KDV', sonGun: '2026-12-01', tamamlandi: false, onayBekliyor: false, eksikBelge: false }, // geçmiş → bugün
        { id: 'h', musteriId: 'c', musteriAd: 'A', beyanTuru: 'Muhtasar', sonGun: '2026-12-10', tamamlandi: false, onayBekliyor: false, eksikBelge: false }, // bu hafta
        { id: 'a', musteriId: 'c', musteriAd: 'A', beyanTuru: 'Geçici', sonGun: '2026-12-26', tamamlandi: false, onayBekliyor: false, eksikBelge: false }, // bu ay
      ],
    })
    assert.equal(p.bugun.some((o) => o.id === 'beyan:o'), true)
    assert.equal(p.buHafta.some((o) => o.id === 'beyan:h'), true)
    assert.equal(p.buAy.some((o) => o.id === 'beyan:a'), true)
    assert.equal(p.toplam, 3)
  })

  it('tarihsiz dikkat kalemleri (eksik belge, mevzuat) Bugün kovasına düşer', () => {
    const p = takvimPano({
      ...bos, bugun: '2026-12-07',
      belge: [{ musteriId: 'c', musteriAd: 'A', eksikAdlari: ['Kira'] }],
      mevzuat: [{ id: 'm', baslik: 'Yeni tebliğ', tarih: '2026-12-05' }],
    })
    assert.equal(p.bugun.some((o) => o.kaynak === 'belge'), true)
    assert.equal(p.bugun.some((o) => o.kaynak === 'mevzuat'), true)
  })

  it('gönderilen beyan "Gönderildi" durumu + bilgi rengi taşır', () => {
    const p = takvimPano({ ...bos, bugun: '2026-12-07', beyan: [{ id: 'g', musteriId: 'c', musteriAd: 'A', beyanTuru: 'KDV', sonGun: '2026-12-10', tamamlandi: true, onayBekliyor: false, eksikBelge: false }] })
    const oge = [...p.bugun, ...p.buHafta, ...p.buAy].find((o) => o.id === 'beyan:g')!
    assert.equal(oge.durum, 'Gönderildi')
    assert.equal(oge.renk, 'bilgi')
  })
})
