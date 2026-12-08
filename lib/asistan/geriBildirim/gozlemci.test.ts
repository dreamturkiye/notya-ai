import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { geriBildirimGozle } from './gozlemci'
import { geriBildirimMi, GERI_BILDIRIM_ACK } from './istemci'

// NOTYA-ASISTAN-GERI-01 — birleşik konuşma içi geri bildirim gözlemcisi testleri:
//  (1) geri bildirim vs istek kesinliği (ses + yazı, Ayşe + Derya); (2) ürün izolasyonu (doktor ASLA mali
//  tablosuna/tersine yazmaz); (3) PHI/KVKK — hasta kimliği ekran/ bağlamdan temizlenir; (4) onay YALNIZ
//  geri bildirimde (geriBildirimMi).

// Telegram hedefleri tanımsız olsun → gönderim atlanır (satır yine yazılır, kuyrukta kalır).
beforeEach(() => {
  delete process.env.TELEGRAM_BOT_TOKEN
  delete process.env.TELEGRAM_FEEDBACK_CHAT_ID
  delete process.env.TELEGRAM_DOKTOR_BOT_TOKEN
  delete process.env.TELEGRAM_DOKTOR_CHAT_ID
})

/** Sahte Supabase: from(table) çağrılarını ve insert edilen satırı yakalar; async zinciri sorunsuz çözer. */
function sahteSb() {
  const fromCalls: string[] = []
  const inserted: Array<{ table: string; row: Record<string, unknown> }> = []
  const zincirInsert = (table: string) => ({
    insert(row: Record<string, unknown>) {
      inserted.push({ table, row })
      return { select: () => ({ single: async () => ({ data: { id: 'row-1' }, error: null }) }) }
    },
    update() { return { eq: async () => ({ data: null, error: null }) } },
    // dedup yolu (dedupAnahtar yok → kullanılmaz, yine de güvenli)
    select() {
      return { eq: () => ({ eq: () => ({ gte: () => ({ limit: () => ({ maybeSingle: async () => ({ data: null }) }) }) }) }) }
    },
  })
  const sb = { from(table: string) { fromCalls.push(table); return zincirInsert(table) } }
  return { sb: sb as unknown as Parameters<typeof geriBildirimGozle>[0]['supabase'], fromCalls, inserted }
}

describe('geriBildirimGozle — geri bildirim vs istek kesinliği', () => {
  it('Ayşe: "bu sayfadaki büyüme bölümü daha detaylı olmalı" → geri bildirim (öneri)', () => {
    const { sb, fromCalls } = sahteSb()
    const r = geriBildirimGozle({ urun: 'doktor', supabase: sb, metin: 'Bu sayfadaki büyüme bölümü daha detaylı olmalı', doktorId: 'd-1', yuzey: 'ses' })
    assert.equal(r.feedback, true)
    assert.equal(r.tur, 'oneri')
    assert.ok(fromCalls.includes('doktor_beta_feedback'))
  })

  it('Ayşe: "soldaki menüler/simgeler daha iyi görünsün" → geri bildirim (öneri) — adım verilmez', () => {
    const { sb, fromCalls } = sahteSb()
    const r = geriBildirimGozle({ urun: 'doktor', supabase: sb, metin: 'Soldaki menüler ve simgeler daha iyi görünsün', doktorId: 'd-1', yuzey: 'ses' })
    assert.equal(r.feedback, true)
    assert.equal(r.tur, 'oneri')
    assert.ok(fromCalls.includes('doktor_beta_feedback'))
  })

  it('Ayşe: var olmayan bir özellik ("simge boyutunu nasıl artırırım") → geri bildirim (uydurma yok)', () => {
    const { sb } = sahteSb()
    const r = geriBildirimGozle({ urun: 'doktor', supabase: sb, metin: 'Simge boyutunu nasıl artırırım', doktorId: 'd-1', yuzey: 'ses' })
    assert.equal(r.feedback, true)
  })

  it('Ayşe: klinik/kullanım isteği geri bildirim DEĞİLDİR, hiçbir şey yazılmaz', () => {
    const { sb, fromCalls } = sahteSb()
    const r = geriBildirimGozle({ urun: 'doktor', supabase: sb, metin: '5 yaşında çocuk için parasetamol dozu nedir?', doktorId: 'd-1', yuzey: 'ses' })
    assert.equal(r.feedback, false)
    assert.equal(fromCalls.length, 0)
  })

  it('Ayşe: eylem komutu ("alerjisini dosyaya gir") geri bildirim değildir', () => {
    const { sb, fromCalls } = sahteSb()
    const r = geriBildirimGozle({ urun: 'doktor', supabase: sb, metin: 'Umutcan’ın penisilin alerjisini dosyaya gir', doktorId: 'd-1', yuzey: 'ses' })
    assert.equal(r.feedback, false)
    assert.equal(fromCalls.length, 0)
  })

  it('Derya: "randevu ekranı açılmıyor" → hata (kritik), mali tablosuna yazılır', () => {
    const { sb, fromCalls } = sahteSb()
    const r = geriBildirimGozle({ urun: 'mali', supabase: sb, metin: 'Beyanname ekranı açılmıyor, boş ekran geliyor', musavirId: 'm-1', yuzey: 'sohbet' })
    assert.equal(r.feedback, true)
    assert.equal(r.tur, 'hata')
    assert.equal(r.kritik, true)
    assert.ok(fromCalls.includes('mali_beta_feedback'))
  })

  it('Derya: saf mevzuat sorusu geri bildirim değildir', () => {
    const { sb, fromCalls } = sahteSb()
    const r = geriBildirimGozle({ urun: 'mali', supabase: sb, metin: 'KDV tevkifat oranı kaçtır?', musavirId: 'm-1', yuzey: 'sohbet' })
    assert.equal(r.feedback, false)
    assert.equal(fromCalls.length, 0)
  })
})

describe('geriBildirimGozle — ürün izolasyonu (cross-ürün sızıntı YOK)', () => {
  it('doktor geri bildirimi ASLA mali_beta_feedback’e yazmaz', () => {
    const { sb, fromCalls } = sahteSb()
    geriBildirimGozle({ urun: 'doktor', supabase: sb, metin: 'Bu ekran çok yavaş, düzgün değil', doktorId: 'd-1' })
    assert.ok(fromCalls.includes('doktor_beta_feedback'))
    assert.ok(!fromCalls.includes('mali_beta_feedback'))
  })
  it('mali geri bildirimi ASLA doktor_beta_feedback’e yazmaz', () => {
    const { sb, fromCalls } = sahteSb()
    geriBildirimGozle({ urun: 'mali', supabase: sb, metin: 'Bu sayfa çok karışık, anlamadım', musavirId: 'm-1' })
    assert.ok(fromCalls.includes('mali_beta_feedback'))
    assert.ok(!fromCalls.includes('doktor_beta_feedback'))
  })
})

describe('geriBildirimGozle — PHI/KVKK: hasta kimliği temizlenir', () => {
  it('ekranddaki uuid maskelenir; ozet hekimin kendi sözüdür; bağlam yalnız enum', () => {
    const { sb, inserted } = sahteSb()
    geriBildirimGozle({
      urun: 'doktor', supabase: sb, doktorId: 'd-1', yuzey: 'ses',
      metin: 'Bu ekran açılmıyor', // geri bildirim (hata)
      ekran: '/dashboard/doktor/hastalar/3f2a9c1e-7b4d-4e8a-9c0f-1a2b3c4d5e6f/buyume',
      brans: 'pediatri',
    })
    assert.equal(inserted.length, 1)
    const row = inserted[0].row as { ekran: string; ozet: string; baglam_json: Record<string, unknown>; doktor_id: string }
    assert.equal(inserted[0].table, 'doktor_beta_feedback')
    assert.equal(row.doktor_id, 'd-1')
    assert.equal(row.ekran, '/dashboard/doktor/hastalar/:id/buyume') // uuid maskelendi
    assert.equal(row.ozet, 'Bu ekran açılmıyor')
    assert.deepEqual(Object.keys(row.baglam_json), ['yuzey'])
    assert.equal(row.baglam_json.yuzey, 'ses')
  })
})

describe('onay YALNIZ geri bildirimde (istemci geriBildirimMi) + sabit metin', () => {
  it('onay metni birebir Kaan’ın istediğidir', () => {
    assert.equal(GERI_BILDIRIM_ACK, 'Not aldım. Teşekkür ederim.')
  })
  it('geri bildirimde true, klinik/istek/boşta false', () => {
    assert.equal(geriBildirimMi('Bu sayfa daha detaylı olmalı'), true)
    assert.equal(geriBildirimMi('Kaydet butonu çalışmıyor'), true)
    assert.equal(geriBildirimMi('Hastanın ateşi 38 derece, ne önerirsin?'), false)
    assert.equal(geriBildirimMi('KDV beyannamesi hazırla'), false)
    assert.equal(geriBildirimMi(''), false)
    assert.equal(geriBildirimMi(null), false)
  })
})
