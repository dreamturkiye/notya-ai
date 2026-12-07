import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  gorevGecikmisMi, gorevGecisiGecerliMi, gorevSirala, gorevVarsayilanOncelik, gorevTuruMu, gorevDurumuMu,
  type MaliGorev,
} from './tipler'

const temel = (o: Partial<MaliGorev>): MaliGorev => ({
  id: 'g', musavir_id: 'm', musteri_id: null, tur: 'genel', baslik: 'x', aciklama: null,
  atanan_personel_id: null, kaynak: 'manual', oncelik: 50, durum: 'bekliyor', son_tarih: null,
  taslak_mesaj: null, otomatik_anahtar: null, tamamlandi_at: null, created_at: '', updated_at: '', ...o,
})

describe('MALI-GOREV-01 tipler', () => {
  it('gorevGecikmisMi — açık + son_tarih geçmiş = gecikmiş; kapalı veya tarihsiz = değil', () => {
    assert.equal(gorevGecikmisMi(temel({ durum: 'bekliyor', son_tarih: '2026-01-01' }), '2026-02-01'), true)
    assert.equal(gorevGecikmisMi(temel({ durum: 'bekliyor', son_tarih: '2026-03-01' }), '2026-02-01'), false)
    assert.equal(gorevGecikmisMi(temel({ durum: 'yapildi', son_tarih: '2026-01-01' }), '2026-02-01'), false)
    assert.equal(gorevGecikmisMi(temel({ durum: 'bekliyor', son_tarih: null }), '2026-02-01'), false)
  })

  it('gorevGecisiGecerliMi — izinli geçişler ve engeller', () => {
    assert.equal(gorevGecisiGecerliMi('bekliyor', 'yapildi'), true)
    assert.equal(gorevGecisiGecerliMi('gecikti', 'yapildi'), true)
    assert.equal(gorevGecisiGecerliMi('yapildi', 'bekliyor'), true) // geri aç
    assert.equal(gorevGecisiGecerliMi('iptal', 'yapildi'), false)
    assert.equal(gorevGecisiGecerliMi('bekliyor', 'bekliyor'), false) // aynı durum
  })

  it('gorevSirala — açık görevler önce, sonra önceliğe göre', () => {
    const s = gorevSirala([
      temel({ id: 'a', durum: 'yapildi', oncelik: 10 }),
      temel({ id: 'b', durum: 'bekliyor', oncelik: 50 }),
      temel({ id: 'c', durum: 'gecikti', oncelik: 20 }),
    ])
    assert.deepEqual(s.map((g) => g.id), ['c', 'b', 'a'])
  })

  it('varsayılan öncelik + tip/durum guard', () => {
    assert.equal(gorevVarsayilanOncelik('ara') < gorevVarsayilanOncelik('genel'), true)
    assert.equal(gorevTuruMu('belge_topla'), true)
    assert.equal(gorevTuruMu('xyz'), false)
    assert.equal(gorevDurumuMu('gecikti'), true)
    assert.equal(gorevDurumuMu('bitti'), false)
  })
})
