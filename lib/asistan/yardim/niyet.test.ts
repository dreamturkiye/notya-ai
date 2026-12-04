/**
 * NOTYA-YARDIM-01 — niyet yönlendirme: yardım yüksek kesinlikle ayrılır, klinik/meslektaş turu asla çalınmaz.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { yardimNiyeti } from './niyet'

describe('NOTYA-YARDIM-01 niyet', () => {
  it('net "nasıl/nerede + uygulama sözü" → yardim', () => {
    for (const m of [
      'Muayeneyi nasıl başlatırım?',
      'Hasta portalını hastaya nasıl veririm?',
      'Randevuyu nereden oluştururum?',
      'Ayarları nasıl değiştiririm?',
      'Mesaj nasıl gönderirim?',
      'Gelen belgeleri nerede görürüm?',
      'Araçlar menüsü nerede?',
    ]) assert.equal(yardimNiyeti({ mesaj: m }), 'yardim', m)
  })

  it('klinik sinyal (doz/mg/tanı/ilaç) → asla yardim', () => {
    for (const m of [
      'Augmentin dozu kaç mg/kg?',
      '3 yaşında ateşi olan çocuğa ne verelim',
      'Bu hastada ayırıcı tanı ne olmalı',
      'Hangi antibiyotiği yazmalıyım',
    ]) assert.notEqual(yardimNiyeti({ mesaj: m }), 'yardim', m)
  })

  it('açık hasta varken "bunu nasıl yapalım" → klinik (bağlam korunur)', () => {
    assert.equal(yardimNiyeti({ mesaj: 'bunu nasıl yapalım', acikHasta: true }), 'klinik')
    assert.equal(yardimNiyeti({ mesaj: 'muayeneyi nasıl başlatırım', acikHasta: true }), 'klinik')
  })

  it('selam / boş → klinik (varsayılan güvenli)', () => {
    assert.equal(yardimNiyeti({ mesaj: 'merhaba' }), 'klinik')
    assert.equal(yardimNiyeti({ mesaj: '' }), 'klinik')
  })

  it('uygulama sözü olmayan çıplak "nasıl" → belirsiz (hafif LLM adayı, yardıma zorlamaz)', () => {
    assert.equal(yardimNiyeti({ mesaj: 'bunu nasıl yaparım' }), 'belirsiz')
  })
})
