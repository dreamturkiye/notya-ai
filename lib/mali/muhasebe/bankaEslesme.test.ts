import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { satiriSiniflandir, satiriEslestir, mutabakatRaporu, type EslesmeAday } from './bankaEslesme'
import type { EkstreSatiri } from './ekstre'

function satir(p: Partial<EkstreSatiri> & { tutarKurus: number; tarih: string }): EkstreSatiri {
  return { tarih: p.tarih, aciklama: p.aciklama ?? '', etiket: p.etiket ?? null, tutarKurus: p.tutarKurus, bakiyeKurus: null, referans: null, lineKey: p.lineKey ?? Math.random().toString(36).slice(2) }
}

describe('satiriSiniflandir', () => {
  it('labels POS tahsilat', () => {
    assert.equal(satiriSiniflandir(satir({ tutarKurus: 100000, tarih: '2026-02-02', aciklama: 'UYE ISYERI POS TAHSILAT' })).kategori, 'pos_tahsilat')
  })
  it('labels komisyon, kira, maaş, SGK, vergi, stopaj', () => {
    assert.equal(satiriSiniflandir(satir({ tutarKurus: -500, tarih: '2026-02-02', aciklama: 'POS KOMISYON BSMV' })).kategori, 'komisyon')
    assert.equal(satiriSiniflandir(satir({ tutarKurus: -2000000, tarih: '2026-02-05', aciklama: 'İŞYERİ KİRA ÖDEMESİ' })).kategori, 'kira')
    assert.equal(satiriSiniflandir(satir({ tutarKurus: -3000000, tarih: '2026-02-05', aciklama: 'PERSONEL MAAS ODEME' })).kategori, 'maas')
    assert.equal(satiriSiniflandir(satir({ tutarKurus: -1500000, tarih: '2026-02-05', aciklama: 'SGK PRİM ÖDEME' })).kategori, 'sgk')
    assert.equal(satiriSiniflandir(satir({ tutarKurus: -900000, tarih: '2026-02-26', aciklama: 'GİB KDV ÖDEME' })).kategori, 'vergi')
    assert.equal(satiriSiniflandir(satir({ tutarKurus: -400000, tarih: '2026-02-26', aciklama: 'MUHTASAR STOPAJ' })).kategori, 'stopaj')
  })
  it('labels unknown narratives as bilinmiyor', () => {
    assert.equal(satiriSiniflandir(satir({ tutarKurus: -12345, tarih: '2026-02-05', aciklama: 'ABCXYZ' })).kategori, 'bilinmiyor')
  })
})

describe('satiriEslestir', () => {
  const adaylar: EslesmeAday[] = [
    { id: 'z1', tarih: '2026-02-01', tutarKurus: 100000, tur: 'z_raporu', yon: 'giris' },
    { id: 'f1', tarih: '2026-02-05', tutarKurus: 250000, tur: 'fatura', yon: 'cikis' },
  ]
  it('matches a POS credit to a Z report within the settlement window (T+1)', () => {
    const m = satiriEslestir(satir({ tutarKurus: 100000, tarih: '2026-02-02', aciklama: 'POS' }), adaylar)
    assert.equal(m.durum, 'eslesti')
    assert.equal(m.aday?.id, 'z1')
  })
  it('matches a debit to a gider fatura by amount + date', () => {
    const m = satiriEslestir(satir({ tutarKurus: -250000, tarih: '2026-02-05', aciklama: 'EFT' }), adaylar)
    assert.equal(m.durum, 'eslesti')
    assert.equal(m.aday?.id, 'f1')
  })
  it('does not match across direction', () => {
    const m = satiriEslestir(satir({ tutarKurus: -100000, tarih: '2026-02-02', aciklama: 'EFT' }), adaylar)
    assert.equal(m.durum, 'eslesmedi')
  })
  it('reports coklu when more than one candidate fits', () => {
    const iki: EslesmeAday[] = [
      { id: 'a', tarih: '2026-02-05', tutarKurus: 250000, tur: 'fatura', yon: 'cikis' },
      { id: 'b', tarih: '2026-02-06', tutarKurus: 250000, tur: 'fatura', yon: 'cikis' },
    ]
    const m = satiriEslestir(satir({ tutarKurus: -250000, tarih: '2026-02-05', aciklama: 'EFT' }), iki)
    assert.equal(m.durum, 'coklu')
    assert.equal(m.aday?.id, 'a') // nearest date first
  })
})

describe('mutabakatRaporu', () => {
  const adaylar: EslesmeAday[] = [{ id: 'z1', tarih: '2026-02-01', tutarKurus: 100000, tur: 'z_raporu', yon: 'giris' }]
  it('summarises matched, difference and ask-the-mükellef lines', () => {
    const r = mutabakatRaporu(
      [
        satir({ tutarKurus: 100000, tarih: '2026-02-02', aciklama: 'POS TAHSILAT' }), // matches z1
        satir({ tutarKurus: -500, tarih: '2026-02-02', aciklama: 'POS KOMISYON' }), // komisyon: no doc expected, not a fark
        satir({ tutarKurus: -77777, tarih: '2026-02-03', aciklama: 'BİLİNMEYEN ÖDEME' }), // unknown + unmatched → ask mükellef
      ],
      adaylar,
    )
    assert.equal(r.ozet.toplamSatir, 3)
    assert.equal(r.ozet.eslesen, 1)
    assert.equal(r.ozet.mukellefeSorulacak, 1)
    // komisyon line must NOT be flagged as a difference
    const komisyon = r.satirlar.find((s) => s.siniflama.kategori === 'komisyon')
    assert.equal(komisyon?.fark, false)
    // unknown unmatched line IS flagged
    const bilinmeyen = r.satirlar.find((s) => s.siniflama.kategori === 'bilinmiyor')
    assert.equal(bilinmeyen?.fark, true)
    assert.equal(bilinmeyen?.mukellefeSor, true)
    assert.ok(r.mesaj.includes('mükellefe'))
  })
})
