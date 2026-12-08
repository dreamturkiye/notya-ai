import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { feedbackSinifla } from '@/lib/mali/feedback/siniflandir'
import { feedbackSatiriKur, ekranMaskele, ozetKirp } from './yakala'
import { telegramMetniKur, telegramGonder } from './telegram'
import { telegramGonder as maliTelegramGonder } from '@/lib/mali/feedback/telegram'
import { feedbackTuruMu } from './tipler'

// DOKTOR-BETA-FEEDBACK-01: doctor feedback reuses the mali classifier + sanitizer; these tests pin the
// doctor-side row builder (PHI boundary, uuid masking) and the "Notya Doktor" product prefix. The doctor
// side now has its OWN Telegram bot (TELEGRAM_DOKTOR_BOT_TOKEN/_CHAT_ID); product isolation is pinned
// below (doctor never falls back to the mali bot, and vice versa).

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

describe('telegramMetniKur — "Notya Doktor" ürün ön eki, hasta verisi yok', () => {
  const temel = {
    doktor_id: 'd-1', ekran: '/dashboard/doktor/randevular', kaynak: 'ayse_paneli',
    brans: 'pediatri', tur: 'hata' as const, kritik: false, ozet: 'Kaydet çalışmıyor',
    baglam_json: { yuzey: 'ayse_paneli' } as Record<string, string | number | boolean>,
  }
  it('kritik değilse 🩺 biçimli başlık, kritikse 🔴 KRİTİK (HTML)', () => {
    assert.ok(telegramMetniKur(temel).startsWith('🩺 <b>Notya Doktor · Geri Bildirim</b>'))
    assert.ok(telegramMetniKur({ ...temel, kritik: true }).startsWith('🔴 <b>KRİTİK · Notya Doktor</b>'))
  })
  it('tür ikonu + kahraman italik alıntı + 👤 ad·branş + 📍 dost ekran', () => {
    const t = telegramMetniKur(temel, { ad: 'Dr. Ayşe Kaya' })
    assert.ok(t.includes('🐞 Hata'))
    assert.ok(t.includes('<i>"Kaydet çalışmıyor"</i>'))
    assert.ok(t.includes('👤 Dr. Ayşe Kaya · Pediatri'), 'branş dost biçimde')
    assert.ok(t.includes('📍 Hasta ekranı'))
    assert.ok(!t.includes('Bağlam:'), 'ham bağlam satırı kaldırıldı')
  })
  it('ad verilmezse 👤 satırında #id6 fallback; dinamik alanlar HTML-escape', () => {
    assert.ok(telegramMetniKur(temel).includes('👤 #'))
    const t = telegramMetniKur({ ...temel, ozet: '<x> & <y>' })
    assert.ok(t.includes('<i>"&lt;x&gt; &amp; &lt;y&gt;"</i>'))
  })
})

// Doktor KENDİ botunu kullanır (TELEGRAM_DOKTOR_BOT_TOKEN/_CHAT_ID). telegramGonder gerçek fetch'i
// çağırmaz; global.fetch stub'lanır ve hangi token/chat id'ye POST edildiği doğrulanır.
describe('telegramGonder — ürün izolasyonu (doktor kendi botu; cross-ürün fallback YOK)', () => {
  const temel = {
    doktor_id: 'd-1', ekran: '/dashboard/doktor/randevular', kaynak: 'ayse_paneli',
    brans: 'pediatri', tur: 'hata' as const, kritik: false, ozet: 'Kaydet çalışmıyor',
    baglam_json: {} as Record<string, string | number | boolean>,
  }

  it('doktor TELEGRAM_DOKTOR_BOT_TOKEN + TELEGRAM_DOKTOR_CHAT_ID kullanır; mali env’e dokunmaz', async () => {
    const eskiEnv = { ...process.env }
    const eskiFetch = global.fetch
    let url = ''
    let chatId: unknown
    global.fetch = (async (u: unknown, opt: { body?: string } = {}) => {
      url = String(u); chatId = JSON.parse(opt.body ?? '{}').chat_id
      return { ok: true, json: async () => ({ ok: true }) }
    }) as unknown as typeof fetch
    process.env.TELEGRAM_DOKTOR_BOT_TOKEN = 'DBOT'
    process.env.TELEGRAM_DOKTOR_CHAT_ID = 'DCHAT'
    process.env.TELEGRAM_BOT_TOKEN = 'MBOT'            // mali seti dolu olsa bile dokunulmaz
    process.env.TELEGRAM_FEEDBACK_CHAT_ID = 'MCHAT'
    try {
      const r = await telegramGonder(temel)
      assert.equal(r.ok, true)
      assert.ok(url.includes('/botDBOT/'))             // doktor botu
      assert.ok(!url.includes('MBOT'))                 // mali botuna ASLA gitmedi
      assert.equal(chatId, 'DCHAT')
    } finally { global.fetch = eskiFetch; process.env = eskiEnv }
  })

  it('doktor chat id yoksa KUYRUKTA kalır (atlandi); mali seti dolu olsa bile mali botuna düşmez', async () => {
    const eskiEnv = { ...process.env }
    const eskiFetch = global.fetch
    let cagrildi = false
    global.fetch = (async () => { cagrildi = true; return { ok: true, json: async () => ({ ok: true }) } }) as unknown as typeof fetch
    delete process.env.TELEGRAM_DOKTOR_BOT_TOKEN
    delete process.env.TELEGRAM_DOKTOR_CHAT_ID
    process.env.TELEGRAM_BOT_TOKEN = 'MBOT'            // mali dolu
    process.env.TELEGRAM_FEEDBACK_CHAT_ID = 'MCHAT'
    try {
      const r = await telegramGonder(temel)
      assert.equal(r.ok, false)
      assert.equal(r.atlandi, true)                    // satır kuyrukta kalır
      assert.equal(cagrildi, false)                    // hiç fetch YOK → mali botuna düşülmedi
    } finally { global.fetch = eskiFetch; process.env = eskiEnv }
  })

  it('mali telegramGonder mali env kullanır (doktor env’e düşmez)', async () => {
    const eskiEnv = { ...process.env }
    const eskiFetch = global.fetch
    let url = ''
    let chatId: unknown
    global.fetch = (async (u: unknown, opt: { body?: string } = {}) => {
      url = String(u); chatId = JSON.parse(opt.body ?? '{}').chat_id
      return { ok: true, json: async () => ({ ok: true }) }
    }) as unknown as typeof fetch
    process.env.TELEGRAM_BOT_TOKEN = 'MBOT'
    process.env.TELEGRAM_FEEDBACK_CHAT_ID = 'MCHAT'
    process.env.TELEGRAM_DOKTOR_BOT_TOKEN = 'DBOT'     // doktor seti dolu olsa bile dokunulmaz
    process.env.TELEGRAM_DOKTOR_CHAT_ID = 'DCHAT'
    try {
      const r = await maliTelegramGonder({
        musavir_id: 'm-1', musteri_id: 'c-9', ekran: 'mali-chat', kaynak: 'derya_chat',
        tur: 'hata', kritik: false, ozet: 'Fiş kaydolmuyor', baglam_json: {},
      })
      assert.equal(r.ok, true)
      assert.ok(url.includes('/botMBOT/'))             // mali botu
      assert.ok(!url.includes('DBOT'))                 // doktor botuna ASLA gitmedi
      assert.equal(chatId, 'MCHAT')
    } finally { global.fetch = eskiFetch; process.env = eskiEnv }
  })
})

describe('feedbackTuruMu', () => {
  it('yalnız geçerli türleri kabul eder', () => {
    assert.equal(feedbackTuruMu('hata'), true)
    assert.equal(feedbackTuruMu('xyz'), false)
  })
})
