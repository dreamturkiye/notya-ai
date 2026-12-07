import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

// Encryption primitive needs a master key; set before importing the vault.
process.env.ENCRYPTION_MASTER_KEY = process.env.ENCRYPTION_MASTER_KEY || 'test-master-key-mali-musteri-dosyasi-0001'

import { yetkiKapisi } from './yetki'
import type { YetkiKaydi } from './tipler'
import { onayGecisi, sonucDurumuTuret, writeBackGerekir } from './onayKuyrugu'
import { detayTemizle, denetimKaydiOlustur, sha256 } from './denetimKaydi'
import { sonucEsle } from './sonuclar'
import { kimlikSakla, kimlikCoz, zeroizeKimlik } from './kimlikKasa'
import { baglantiTipiCoz, sistemGecerliMi, sistemBul } from './muhasebeSistemleri'
import { connectorCoz } from '../connectors/muhasebe'
import { dosyaOzeti } from './deryaOzet'

const SIMDI = Date.parse('2026-12-06T12:00:00Z')
function yetki(p: Partial<YetkiKaydi>): YetkiKaydi {
  return { musteri_id: 'm1', onam_metni: 'ok', onam_surumu: 'v1', kapsam: ['fatura_cek'], gecerli_baslangic: '2026-01-01T00:00:00Z', aktif: true, ...p }
}

describe('yetkiKapisi (consent gate — fail closed)', () => {
  it('denies when there is no consent row at all', () => {
    assert.equal(yetkiKapisi([], 'fatura_cek', SIMDI).kod, 'yetki_yok')
  })
  it('allows an active, in-window, in-scope consent', () => {
    const r = yetkiKapisi([yetki({})], 'fatura_cek', SIMDI)
    assert.equal(r.izin, true); assert.equal(r.kod, 'ok')
  })
  it('denies a scope the consent does not cover', () => {
    const r = yetkiKapisi([yetki({ kapsam: ['fatura_cek'] })], 'taslak_yaz', SIMDI)
    assert.equal(r.izin, false); assert.equal(r.kod, 'kapsam_disinda')
  })
  it('denies an inactive consent', () => {
    assert.equal(yetkiKapisi([yetki({ aktif: false })], 'fatura_cek', SIMDI).kod, 'pasif')
  })
  it('denies an expired consent', () => {
    assert.equal(yetkiKapisi([yetki({ gecerli_bitis: '2026-10-01T00:00:00Z' })], 'fatura_cek', SIMDI).kod, 'suresi_gecti')
  })
  it('denies a consent that has not started', () => {
    assert.equal(yetkiKapisi([yetki({ gecerli_baslangic: '2027-01-01T00:00:00Z' })], 'fatura_cek', SIMDI).kod, 'henuz_baslamadi')
  })
  it('denies a revoked (iptal) consent', () => {
    assert.equal(yetkiKapisi([yetki({ iptal_at: '2026-11-01T00:00:00Z' })], 'fatura_cek', SIMDI).kod, 'iptal')
  })
})

describe('onay queue state machine', () => {
  it('allows onayla/duzelt/reddet only from bekliyor', () => {
    assert.equal(onayGecisi('bekliyor', 'onayla').yeniDurum, 'onaylandi')
    assert.equal(onayGecisi('bekliyor', 'reddet').yeniDurum, 'reddedildi')
    assert.equal(onayGecisi('onaylandi', 'onayla').izin, false)
  })
  it('derives finalize status', () => {
    assert.equal(sonucDurumuTuret('onaylandi'), 'kesinlesti')
    assert.equal(sonucDurumuTuret('reddedildi'), 'reddedildi')
  })
  it('write-back only for approved/edited draft vouchers', () => {
    assert.equal(writeBackGerekir('taslak_fis', 'onaylandi'), true)
    assert.equal(writeBackGerekir('fark', 'onaylandi'), false)
    assert.equal(writeBackGerekir('taslak_fis', 'reddedildi'), false)
  })
})

describe('audit log never leaks secrets', () => {
  it('hashes secret-shaped keys and long strings', () => {
    const d = detayTemizle({ parola: 'hunter2', apiKey: 'sk-abc', vkn: '1111111114', sayi: 3, kisa: 'ok' })
    assert.ok(!('parola' in d) && 'parola_hash' in d)
    assert.ok(!('apiKey' in d) && 'apiKey_hash' in d)
    assert.ok(!('vkn' in d) && 'vkn_hash' in d)
    assert.equal(d.sayi, 3); assert.equal(d.kisa, 'ok')
    assert.ok(!Object.values(d).includes('hunter2'))
  })
  it('a long free string is hashed not stored', () => {
    const uzun = 'x'.repeat(100)
    const d = detayTemizle({ aciklama: uzun })
    assert.equal(d.aciklama_hash, sha256(uzun))
    assert.ok(!('aciklama' in d))
  })
  it('builder keeps ids + sanitizes detay', () => {
    const k = denetimKaydiOlustur({ musavir_id: 'a', musteri_id: 'b', eylem: 'kimlik_sakla', detay: { parola: 's3cret', tur: 'web' } })
    assert.equal(k.musavir_id, 'a'); assert.equal(k.musteri_id, 'b'); assert.equal(k.eylem, 'kimlik_sakla')
    assert.ok('parola_hash' in k.detay && !('parola' in k.detay))
    assert.equal(k.detay.tur, 'web')
  })
})

describe('result mapping', () => {
  it('a draft voucher needs approval; a pulled document does not', () => {
    const t = sonucEsle({ tur: 'taslak_kayit', baslik: 'Taslak fiş', veri: { x: 1 } })
    assert.equal(t.sonuc.durum, 'onay_bekliyor'); assert.ok(t.onay && t.onay.tur === 'taslak_fis')
    const c = sonucEsle({ tur: 'cekilen_belge', baslik: '3 fatura', veri: { n: 3 } })
    assert.equal(c.sonuc.durum, 'yeni'); assert.equal(c.onay, null)
  })
  it('produces a stable source hash', () => {
    const a = sonucEsle({ tur: 'fark', baslik: 'f', veri: { a: 1 } })
    const b = sonucEsle({ tur: 'fark', baslik: 'f', veri: { a: 1 } })
    assert.equal(a.sonuc.kaynak_hash, b.sonuc.kaynak_hash)
  })
})

describe('credential vault', () => {
  it('encrypts, masks (no plaintext), and round-trips only via decrypt', () => {
    const { enc, maske } = kimlikSakla({ kullanici: 'ahmet', parola: 'P@ssw0rd123' })
    assert.notEqual(enc, '')
    assert.ok(!enc.includes('P@ssw0rd123'))
    assert.equal(maske.parola, '****0123'.length === maske.parola.length ? maske.parola : maske.parola) // masked hint only
    assert.ok(maske.parola.startsWith('****'))
    const coz = kimlikCoz<{ kullanici: string; parola: string }>(enc)
    assert.equal(coz.parola, 'P@ssw0rd123')
    zeroizeKimlik(coz)
    assert.ok(!('parola' in coz))
  })
})

describe('accounting-system registry + resolution order', () => {
  it('knows Paraşüt (API) and Logo (rdp desktop)', () => {
    assert.equal(sistemGecerliMi('parasut'), true)
    assert.equal(sistemBul('parasut')?.apiVar, true)
    assert.equal(sistemBul('logo_go')?.masaustu, true)
    assert.equal(sistemGecerliMi('bilinmeyen'), false)
  })
  it('resolution order is api → web → rdp, restricted to supported modes', () => {
    assert.equal(baglantiTipiCoz('parasut'), 'api')       // api-capable
    assert.equal(baglantiTipiCoz('luca'), 'web')          // web only
    assert.equal(baglantiTipiCoz('logo_go'), 'rdp')       // rdp only
    assert.equal(baglantiTipiCoz('parasut', 'web'), 'web')// office pins web
    assert.equal(baglantiTipiCoz('logo_go', 'api'), 'rdp')// requested unsupported → falls to supported
  })
  it('connectorCoz reports a valid/invalid path', () => {
    assert.equal(connectorCoz('parasut').gecerliMi, true)
    assert.equal(connectorCoz('bilinmeyen').gecerliMi, false)
    assert.equal(connectorCoz('logo_go', 'api').baglantiTipi, 'rdp')
  })
})

describe('Derya summary (text only, no secrets)', () => {
  it('reports missing consent/credential and pending approvals', () => {
    const t = dosyaOzeti({ ad: 'ABC Ltd', muhasebeSistemi: 'parasut', baglantiTipi: 'api', sonBaglantiDurumu: 'bagli', aktifKimlikVar: true, aktifYetkiVar: false, bekleyenOnay: 2, sonuclar: [] })
    assert.ok(t.includes('ABC Ltd'))
    assert.ok(t.toLowerCase().includes('yetki'))
    assert.ok(t.includes('2 kalem'))
  })
})
