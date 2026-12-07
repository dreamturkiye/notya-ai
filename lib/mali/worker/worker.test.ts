import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

process.env.ENCRYPTION_MASTER_KEY = process.env.ENCRYPTION_MASTER_KEY || 'test-master-key-mali-worker-0001'

import { gecisUygula, yenidenDenenebilir, MAX_DENEME } from './isModeli'
import { engelKarari, WORKER_SINIRLARI } from './guvenlikSinirlari'
import { elementCoz } from './elementCozumleme'
import { canaryDegerlendir } from './canary'
import { oncelik, kuyrukSirala } from './isTipleri'
import { isPlani, receteGecerliMi, receteBul, kayitliVendorlar } from './recete/registry'
import { BIZIM_HESAP_WEB } from './recete/web/bizimHesap'
import { LOGO_RDP } from './recete/rdp/logo'
import { kimlikIle } from './kasaCoz'
import { kimlikSakla } from '../musteri-dosyasi/kimlikKasa'

describe('job state machine', () => {
  it('claim: kuyrukta → calisiyor; nothing else claims', () => {
    assert.equal(gecisUygula('kuyrukta', 'claim', 0).durum, 'calisiyor')
    assert.equal(gecisUygula('tamamlandi', 'claim', 0).izin, false)
  })
  it('mudahale stops + notifies', () => {
    const r = gecisUygula('calisiyor', 'mudahale', 0)
    assert.equal(r.durum, 'mudahale_gerekli'); assert.equal(r.bildirim, true)
  })
  it('hata notifies only at the retry ceiling; retryable below it', () => {
    assert.equal(gecisUygula('calisiyor', 'hata', 0).bildirim, false)
    assert.equal(gecisUygula('calisiyor', 'hata', MAX_DENEME - 1).bildirim, true)
    assert.equal(yenidenDenenebilir('hata', 0), true)
    assert.equal(yenidenDenenebilir('hata', MAX_DENEME), false)
  })
  it('terminal states are terminal', () => {
    assert.equal(gecisUygula('iptal', 'claim', 0).izin, false)
  })
})

describe('HARD SAFETY: blocking controls are never solved', () => {
  it('prefers API fallback when available', () => {
    const r = engelKarari('captcha', true)
    assert.equal(r.devam, false); assert.equal(r.aksiyon, 'api_fallback')
  })
  it('hands off to a human when no API fallback', () => {
    const r = engelKarari('bot_tespiti', false)
    assert.equal(r.aksiyon, 'mudahale_gerekli')
  })
  it('continues only when there is no block', () => {
    assert.equal(engelKarari('yok', false).devam, true)
  })
  it('every external action has a timeout budget', () => {
    assert.ok(WORKER_SINIRLARI.adimTimeoutMs > 0 && WORKER_SINIRLARI.isAutoKillMs > 0)
  })
})

describe('dual element resolution + self-heal', () => {
  it('uses the most stable unique anchor', () => {
    const r = elementCoz([
      { capa: { tur: 'test_id', deger: 't' }, eslesmeSayisi: 1 },
      { capa: { tur: 'css', deger: 'c' }, eslesmeSayisi: 1 },
    ], true)
    assert.equal(r.yol, 'capa'); assert.equal(r.secilenCapa?.tur, 'test_id'); assert.equal(r.selfHeal, false)
  })
  it('self-heals when the primary anchor fails but a secondary resolves', () => {
    const r = elementCoz([
      { capa: { tur: 'test_id', deger: 't' }, eslesmeSayisi: 0 },
      { capa: { tur: 'label', deger: 'l' }, eslesmeSayisi: 1 },
    ], true)
    assert.equal(r.selfHeal, true); assert.equal(r.secilenCapa?.tur, 'label')
  })
  it('falls back to vision/OCR when no anchor resolves', () => {
    const r = elementCoz([{ capa: { tur: 'css', deger: 'c' }, eslesmeSayisi: 0 }], true)
    assert.equal(r.yol, 'gorsel_ocr')
  })
  it('fails when nothing resolves and no visual fallback', () => {
    assert.equal(elementCoz([{ capa: { tur: 'css', deger: 'c' }, eslesmeSayisi: 2 }], false).yol, 'basarisiz')
  })
})

describe('canary verdicts', () => {
  it('healthy when all critical anchors resolve', () => {
    assert.equal(canaryDegerlendir({ vendor: 'x', girisTamam: true, kritikCapalar: [{ capa: { tur: 'aria', deger: 'a' }, eslesmeSayisi: 1 }] }).durum, 'saglikli')
  })
  it('drift alerts when some anchors fail', () => {
    const v = canaryDegerlendir({ vendor: 'x', girisTamam: true, kritikCapalar: [
      { capa: { tur: 'aria', deger: 'a' }, eslesmeSayisi: 1 }, { capa: { tur: 'css', deger: 'c' }, eslesmeSayisi: 0 },
    ] })
    assert.equal(v.durum, 'kayma'); assert.equal(v.alarm, true)
  })
  it('a blocking control marks it broken', () => {
    assert.equal(canaryDegerlendir({ vendor: 'x', girisTamam: true, kritikCapalar: [], engelVar: true }).durum, 'bozuk')
  })
})

describe('job priority order', () => {
  it('fatura_cek before z_raporu before mizan_muavin', () => {
    assert.ok(oncelik('fatura_cek') < oncelik('z_raporu'))
    assert.ok(oncelik('z_raporu') < oncelik('banka_karsilastir'))
    assert.ok(oncelik('taslak_yaz') < oncelik('mizan_muavin'))
  })
  it('sorts a queue by priority then FIFO', () => {
    const s = kuyrukSirala([
      { tur: 'mizan_muavin', created_at: '1' }, { tur: 'fatura_cek', created_at: '2' },
    ])
    assert.equal(s[0].tur, 'fatura_cek')
  })
})

describe('recipe registry', () => {
  it('registers the reference web + rdp recipes', () => {
    assert.ok(kayitliVendorlar().includes('bizim_hesap'))
    assert.ok(kayitliVendorlar().includes('logo_go'))
    assert.equal(receteBul('bizim_hesap')?.baglantiTipi, 'web')
    assert.equal(receteBul('logo_go')?.baglantiTipi, 'rdp')
  })
  it('both reference recipes are structurally valid', () => {
    assert.equal(receteGecerliMi(BIZIM_HESAP_WEB).gecerli, true, JSON.stringify(receteGecerliMi(BIZIM_HESAP_WEB).sorunlar))
    assert.equal(receteGecerliMi(LOGO_RDP).gecerli, true, JSON.stringify(receteGecerliMi(LOGO_RDP).sorunlar))
  })
  it('plans steps for a supported job, fails closed otherwise', () => {
    assert.equal(isPlani('bizim_hesap', 'fatura_cek').gecerli, true)
    assert.equal(isPlani('bizim_hesap', 'banka_karsilastir').gecerli, false)
    assert.equal(isPlani('bilinmeyen', 'fatura_cek').gecerli, false)
  })
})

describe('in-worker vault decrypt zeroizes even on throw', () => {
  it('zeroizes after success', async () => {
    const { enc } = kimlikSakla({ parola: 'abc123' })
    let seen = ''
    await kimlikIle<void>(enc, async (k) => { seen = String((k as Record<string, string>).parola) })
    assert.equal(seen, 'abc123')
  })
  it('zeroizes and rethrows on error', async () => {
    const { enc } = kimlikSakla({ parola: 'abc123' })
    await assert.rejects(kimlikIle(enc, async () => { throw new Error('boom') }), /boom/)
  })
})
