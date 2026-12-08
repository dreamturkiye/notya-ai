import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { feedbackSinifla, katla, pasifKritikMi } from './siniflandir'
import { feedbackSatiriKur, ozetKirp } from './yakala'
import { telegramMetniKur } from './telegram'
import { feedbackTuruMu } from './tipler'

describe('feedbackSinifla', () => {
  it('bir hata/çökme mesajını hata + kritik olarak işaretler', () => {
    const s = feedbackSinifla('Fiş ekranı açılmıyor, boş ekran geliyor ve veri gitti')
    assert.equal(s.feedback, true)
    assert.equal(s.tur, 'hata')
    assert.equal(s.kritik, true)
  })

  it('yanlış KDV/tutar hesabını kritik hata sayar', () => {
    const s = feedbackSinifla('KDV yanlış hesapladı, tutar hatalı çıktı')
    assert.equal(s.feedback, true)
    assert.equal(s.tur, 'hata')
    assert.equal(s.kritik, true)
  })

  it('bir öneriyi oneri, kritik olmadan yakalar', () => {
    const s = feedbackSinifla('Keşke toplu beyan gönderme özelliği olsa')
    assert.equal(s.feedback, true)
    assert.equal(s.tur, 'oneri')
    assert.equal(s.kritik, false)
  })

  it('kafa karışıklığını kafa_karisikligi olarak yakalar', () => {
    const s = feedbackSinifla('Bu ekranı hiç anlamadım, kafam karıştı')
    assert.equal(s.feedback, true)
    assert.equal(s.tur, 'kafa_karisikligi')
  })

  it('normal bir mevzuat sorusunu geri bildirim SAYMAZ', () => {
    assert.equal(feedbackSinifla('2026 KDV oranı kaç oldu?').feedback, false)
    assert.equal(feedbackSinifla('Bu mükellef için geçici vergi beyannamesi hazırla').feedback, false)
    assert.equal(feedbackSinifla('Merhaba Derya').feedback, false)
  })
})

describe('katla', () => {
  it('Türkçe karakterleri sadeleştirir ve küçültür', () => {
    assert.equal(katla('ÇALIŞMIYOR!'), 'calismiyor')
    assert.equal(katla('Kafam karıştı'), 'kafam karisti')
  })
})

describe('pasifKritikMi', () => {
  it('yanlış hesap ya da veri kaybı kritiktir', () => {
    assert.equal(pasifKritikMi({ yanlisHesap: true }), true)
    assert.equal(pasifKritikMi({ veriKaybi: true }), true)
    assert.equal(pasifKritikMi({}), false)
  })
})

describe('ozetKirp', () => {
  it('boş/boşluk null döner, uzun metni kırpar', () => {
    assert.equal(ozetKirp('  '), null)
    assert.equal(ozetKirp(null), null)
    assert.equal(ozetKirp('x'.repeat(5000))!.length, 2000)
  })
})

describe('feedbackSatiriKur — KVKK sınırı', () => {
  it('bağlamdaki sır/uzun-değerleri hash’ler, id/enum/kodu korur; ozet müşavirin sözü', () => {
    const satir = feedbackSatiriKur({
      musavirId: 'm-1',
      musteriId: 'c-9',
      ekran: 'mali-chat',
      kaynak: 'derya_chat',
      tur: 'hata',
      kritik: true,
      ozet: 'Fiş kaydolmuyor',
      baglam: {
        sinyal: 'hesap_kodu_duzeltme',         // kısa kod → korunur
        yeni_kod: '770.01',                      // kısa kod → korunur
        adet: 3,                                 // sayı → korunur
        vkn: '1234567890',                        // yasak anahtar → hash
        firma_adi: 'Çok Uzun Bir Mükellef Ticaret Limited Şirketi A.Ş.', // uzun → hash
      },
    })
    assert.equal(satir.tur, 'hata')
    assert.equal(satir.kritik, true)
    assert.equal(satir.ozet, 'Fiş kaydolmuyor')
    assert.equal(satir.baglam_json.sinyal, 'hesap_kodu_duzeltme')
    assert.equal(satir.baglam_json.yeni_kod, '770.01')
    assert.equal(satir.baglam_json.adet, 3)
    // VKN ve uzun firma adı DÜZ yazılmamalı — yalnız *_hash olarak.
    assert.equal(satir.baglam_json.vkn, undefined)
    assert.ok(typeof satir.baglam_json.vkn_hash === 'string')
    assert.equal(satir.baglam_json.firma_adi, undefined)
    assert.ok(typeof satir.baglam_json.firma_adi_hash === 'string')
  })

  it('geçersiz tur diger’e düşer', () => {
    const satir = feedbackSatiriKur({ musavirId: 'm', tur: 'uydurma' as never })
    assert.equal(satir.tur, 'diger')
  })
})

describe('telegramMetniKur', () => {
  const temel = {
    musavir_id: 'm-1', musteri_id: 'c-9', ekran: 'mali-chat', kaynak: 'derya_chat',
    tur: 'hata' as const, kritik: false, ozet: 'Fiş kaydolmuyor',
    baglam_json: { sinyal: 'x' } as Record<string, string | number | boolean>,
  }

  it('kritik değilse biçimli başlık, kritikse 🔴 KRİTİK (HTML)', () => {
    assert.ok(telegramMetniKur(temel).startsWith('📊 <b>Notya Mali · Geri Bildirim</b>'))
    assert.ok(telegramMetniKur({ ...temel, kritik: true }).startsWith('🔴 <b>KRİTİK · Notya Mali</b>'))
  })

  it('tür ikonu + kahraman italik alıntı + dost ekran; mükellef verisi (müşteri id) eklemez', () => {
    const t = telegramMetniKur(temel)
    assert.ok(t.includes('🐞 Hata'))
    assert.ok(t.includes('<i>"Fiş kaydolmuyor"</i>'))
    assert.ok(t.includes('📍 Derya sohbet'))
    assert.ok(!t.includes('c-9'), 'müşteri id görünmez')
    assert.ok(!t.includes('Bağlam:'), 'ham bağlam satırı kaldırıldı')
  })

  it('testçi adı verilince 👤 satırında görünür; verilmezse #id6 fallback', () => {
    assert.ok(telegramMetniKur(temel, { ad: 'Mehmet Yılmaz' }).includes('👤 Mehmet Yılmaz'))
    assert.ok(telegramMetniKur(temel).includes('👤 #'))
  })

  it('dinamik alanları HTML-escape eder (< > &)', () => {
    const t = telegramMetniKur({ ...temel, ozet: 'a < b & c > d' }, { ad: 'Dr. <b>X</b>' })
    assert.ok(t.includes('a &lt; b &amp; c &gt; d'))
    assert.ok(t.includes('👤 Dr. &lt;b&gt;X&lt;/b&gt;'))
  })
})

describe('feedbackTuruMu', () => {
  it('yalnız geçerli türleri kabul eder', () => {
    assert.equal(feedbackTuruMu('pasif_sinyal'), true)
    assert.equal(feedbackTuruMu('hata'), true)
    assert.equal(feedbackTuruMu('xyz'), false)
  })
})
