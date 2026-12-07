import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { feedbackSinifla } from '@/lib/mali/feedback/siniflandir'
import { feedbackSatiriKur, ekranMaskele, ozetKirp } from './yakala'
import { telegramMetniKur } from './telegram'
import { feedbackTuruMu } from './tipler'

// DOKTOR-BETA-FEEDBACK-01: doctor feedback reuses the mali classifier + sanitizer; these tests pin the
// doctor-side row builder (PHI boundary, uuid masking) and the shared Telegram "DOKTOR" product prefix.

describe('sınıflandırıcı yeniden kullanımı (mali feedbackSinifla)', () => {
  it('çökme / boş ekran notunu hata + kritik sayar (KRİTİK ön eki için)', () => {
    const s = feedbackSinifla('Randevu ekranı açılmıyor, boş ekran geliyor')
    assert.equal(s.feedback, true)
    assert.equal(s.tur, 'hata')
    assert.equal(s.kritik, true)
  })
  it('öneriyi kritik olmadan yakalar; sıradan bir soru geri bildirim değildir', () => {
    assert.equal(feedbackSinifla('Keşke reçeteye toplu ekleme olsa').tur, 'oneri')
    assert.equal(feedbackSinifla('5 yaş için doz nedir?').feedback, false)
  })
})

describe('ekranMaskele — rota hiçbir hastayı tanımlamasın (PHI)', () => {
  it('rotadaki uuid’i :id ile değiştirir', () => {
    assert.equal(
      ekranMaskele('/dashboard/doktor/hastalar/3f2a9c1e-7b4d-4e8a-9c0f-1a2b3c4d5e6f/buyume'),
      '/dashboard/doktor/hastalar/:id/buyume',
    )
    assert.equal(ekranMaskele('/dashboard/doktor/randevular'), '/dashboard/doktor/randevular')
    assert.equal(ekranMaskele('  '), null)
  })
})

describe('feedbackSatiriKur — PHI/KVKK sınırı', () => {
  it('doktor_id/branş/ozet korunur; ekran maskelenir; hasta-şekilli bağlam hash’lenir', () => {
    const satir = feedbackSatiriKur({
      doktorId: 'd-1',
      ekran: '/dashboard/doktor/hastalar/3f2a9c1e-7b4d-4e8a-9c0f-1a2b3c4d5e6f',
      kaynak: 'ayse_paneli',
      brans: 'pediatri',
      tur: 'hata',
      kritik: true,
      ozet: 'Kaydet butonu çalışmıyor',
      baglam: {
        yuzey: 'ayse_paneli',                 // kısa enum → korunur
        tckn: '12345678901',                   // yasak anahtar → hash
        hasta_adi: 'Çok Uzun Bir Hasta Adı Soyadı Buraya Yazılmış Olsun', // uzun → hash
      },
    })
    assert.equal(satir.doktor_id, 'd-1')
    assert.equal(satir.brans, 'pediatri')
    assert.equal(satir.tur, 'hata')
    assert.equal(satir.kritik, true)
    assert.equal(satir.ozet, 'Kaydet butonu çalışmıyor')
    assert.equal(satir.ekran, '/dashboard/doktor/hastalar/:id')
    assert.equal(satir.baglam_json.yuzey, 'ayse_paneli')
    // Hasta verisi DÜZ yazılmamalı — yalnız *_hash olarak.
    assert.equal(satir.baglam_json.tckn, undefined)
    assert.ok(typeof satir.baglam_json.tckn_hash === 'string')
    assert.equal(satir.baglam_json.hasta_adi, undefined)
    assert.ok(typeof satir.baglam_json.hasta_adi_hash === 'string')
  })

  it('geçersiz tur diger’e düşer; boş ozet null', () => {
    const satir = feedbackSatiriKur({ doktorId: 'd', tur: 'uydurma' as never, ozet: '  ' })
    assert.equal(satir.tur, 'diger')
    assert.equal(satir.ozet, null)
  })

  it('ozetKirp çok uzun metni 2000’e kırpar', () => {
    assert.equal(ozetKirp('x'.repeat(5000))!.length, 2000)
  })
})

describe('telegramMetniKur — DOKTOR ürün ön eki, hasta verisi yok', () => {
  const temel = {
    doktor_id: 'd-1', ekran: '/dashboard/doktor/randevular', kaynak: 'ayse_paneli',
    brans: 'pediatri', tur: 'hata' as const, kritik: false, ozet: 'Kaydet çalışmıyor',
    baglam_json: { yuzey: 'ayse_paneli' } as Record<string, string | number | boolean>,
  }
  it('kritik değilse "DOKTOR", kritikse "KRİTİK — DOKTOR" ile başlar', () => {
    assert.ok(telegramMetniKur(temel).startsWith('DOKTOR'))
    assert.ok(telegramMetniKur({ ...temel, kritik: true }).startsWith('KRİTİK — DOKTOR'))
  })
  it('ekran, tür, doktor, branş ve hekimin notunu içerir', () => {
    const t = telegramMetniKur(temel)
    assert.ok(t.includes('Ekran: /dashboard/doktor/randevular'))
    assert.ok(t.includes('Tür: Hata'))
    assert.ok(t.includes('Doktor: d-1'))
    assert.ok(t.includes('Branş: pediatri'))
    assert.ok(t.includes('Geri bildirim: Kaydet çalışmıyor'))
  })
})

describe('feedbackTuruMu', () => {
  it('yalnız geçerli türleri kabul eder', () => {
    assert.equal(feedbackTuruMu('hata'), true)
    assert.equal(feedbackTuruMu('xyz'), false)
  })
})
