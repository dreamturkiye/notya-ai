/**
 * SEKRETER-01 — pure rules of the daily MBYS list: items of a visit, statuses and transitions, the actor label,
 * the MBYS field groups and the secretary switch decision.
 *
 *   npm test
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { bosMasaGirdi, masaAlanlari, MASA_IDARI_ALANLAR } from '../masa'
import {
  gunlukHatirlatmaMetni,
  bildirilmemisSayisi,
  durumGecisi,
  gunlukDurum,
  kayitliDurumCoz,
  mbysAlanGruplari,
  mbysKalemCoz,
  vizitKalemleri,
  yapanEtiketi,
} from './gunlukListe'
import { mbysTamYetkiKarari } from './yetki'
import { bildirebilir, bildirimKapisi } from './bildir'
import type { MbysKayit } from './kontrol'

const kayit = (muayene: boolean): MbysKayit => ({
  surum: 1,
  kayitTuru: 'vatandas',
  kimlik: { tcKimlikNo: '10000000146', pasaportNo: '', sahisNo: '', ad: 'QA', soyad: 'Örnek', cinsiyet: 'K', dogumTarihi: '2019-03-01', uyruk: 'TR' },
  muayene: muayene ? { sikayet: 'Öksürük', hikaye: 'İki gün', bulgu: 'Hiperemi', aciklama: '', boy: '', kilo: '', muayeneTuru: 'Normal Muayene', vakaTuru: 'Normal Vaka', ozellikliHizmet: '' } : null,
  tanilar: muayene ? [{ kod: 'J02.9', ad: 'Akut farenjit' }] : [],
  hazirlandi: '2026-11-30T10:00:00.000Z',
})

describe('vizitKalemleri', () => {
  it('muayene always; reçete from the note; documents of the day add their items, in MBYS order, once', () => {
    assert.deepEqual(vizitKalemleri({ ilaclar: [], belgeTurleri: [] }), ['muayene'])
    assert.deepEqual(vizitKalemleri({ ilaclar: [{ ad: 'Parasetamol' }], belgeTurleri: [] }), ['muayene', 'recete'])
    assert.deepEqual(vizitKalemleri({ ilaclar: [{ ad: '  ' }], belgeTurleri: ['epikriz', 'muayene_raporu', 'hasta_raporu', 'recete', 'onam', 'not'] }), ['muayene', 'recete', 'rapor', 'epikriz'])
    assert.deepEqual(vizitKalemleri({ ilaclar: null, belgeTurleri: ['usg_obstetrik', 'gebelik_ozeti'] }), ['muayene', 'usg', 'gebe'])
  })
  it('only known items parse', () => {
    assert.equal(mbysKalemCoz('recete'), 'recete')
    assert.equal(mbysKalemCoz('ameliyat_notu'), null)
    assert.equal(mbysKalemCoz(undefined), null)
  })
})

describe('statuses', () => {
  it('stored → shown', () => {
    assert.equal(gunlukDurum(undefined), 'bekliyor')
    assert.equal(gunlukDurum('aktarildi'), 'aktarildi')
    assert.equal(gunlukDurum('kaydedildi'), 'bildirildi')
    assert.equal(gunlukDurum('hata'), 'hata')
    assert.equal(gunlukDurum('onaylandi'), 'bekliyor')
  })
  it('request → stored ("bildirildi" and the older "kaydedildi" are the same)', () => {
    assert.equal(kayitliDurumCoz('bildirildi'), 'kaydedildi')
    assert.equal(kayitliDurumCoz('kaydedildi'), 'kaydedildi')
    assert.equal(kayitliDurumCoz('bekliyor'), null)
    assert.equal(kayitliDurumCoz('gonderildi'), null)
  })
  it('transitions: forward freely, nothing back to Bekliyor, Bildirildi only to Hata', () => {
    assert.ok(durumGecisi('bekliyor', 'aktarildi'))
    assert.ok(durumGecisi('bekliyor', 'kaydedildi'))
    assert.ok(durumGecisi('aktarildi', 'kaydedildi'))
    assert.ok(durumGecisi('hata', 'aktarildi'))
    assert.ok(durumGecisi('hata', 'kaydedildi'))
    assert.ok(durumGecisi('bildirildi', 'kaydedildi'), 'same state again is a no-op')
    assert.ok(durumGecisi('bildirildi', 'hata'))
    assert.ok(!durumGecisi('bildirildi', 'aktarildi'))
  })
  it('day-end count = everything not Bildirildi', () => {
    assert.equal(bildirilmemisSayisi([{ durum: 'bekliyor' }, { durum: 'aktarildi' }, { durum: 'hata' }, { durum: 'bildirildi' }]), 3)
  })
})

describe('yapanEtiketi', () => {
  it('"Dr. X adına, Y tarafından" for staff; the doctor alone for the doctor', () => {
    assert.equal(yapanEtiketi({ doktorAdi: 'Dr. Ayşe Kaya', yapanRol: 'sekreter', yapanAdi: 'Elif Demir' }), 'Dr. Ayşe Kaya adına, Elif Demir tarafından')
    assert.equal(yapanEtiketi({ doktorAdi: 'Dr. Ayşe Kaya', yapanRol: 'doktor', yapanAdi: null }), 'Dr. Ayşe Kaya')
    assert.equal(yapanEtiketi({ doktorAdi: '', yapanRol: 'sekreter', yapanAdi: '' }), 'Hekim adına, personel tarafından')
  })
})

describe('mbysAlanGruplari', () => {
  it('Hasta Kayıt → Muayene → Tanılar; identity only without the muayene part', () => {
    assert.deepEqual(mbysAlanGruplari(kayit(true)).map((g) => g.id), ['kimlik', 'muayene', 'tani'])
    const yalniz = mbysAlanGruplari(kayit(false))
    assert.deepEqual(yalniz.map((g) => g.id), ['kimlik'])
    assert.ok(!JSON.stringify(yalniz).includes('Öksürük'))
    assert.match(yalniz[0].metin, /Hasta T\.C\.: 10000000146/)
  })
})

describe('the secretary switch', () => {
  it('doctor always; secretary only with the switch; other roles never', () => {
    assert.equal(mbysTamYetkiKarari('doktor', false), true)
    assert.equal(mbysTamYetkiKarari('sekreter', false), false)
    assert.equal(mbysTamYetkiKarari('sekreter', true), true)
    assert.equal(mbysTamYetkiKarari('asistan', true), false)
    assert.equal(mbysTamYetkiKarari('hasta_danismani', true), false)
  })
  it('the Muayeneyi Bildir gate follows the same rule', () => {
    const temel = { notOnayli: true, kilit: false, eksikler: [], onayVerildi: true, gonderilenOzet: 'a', guncelOzet: 'a' }
    assert.equal(bildirimKapisi({ ...temel, rol: 'sekreter' }).izin, false)
    assert.equal(bildirimKapisi({ ...temel, rol: 'sekreter', sekreterYetkili: true }).izin, true)
    assert.equal(bildirimKapisi({ ...temel, rol: 'asistan', sekreterYetkili: true }).izin, false)
    assert.ok(bildirebilir('doktor'))
  })
})

describe('migration 222', () => {
  const sql = readFileSync(new URL('../../db/migrations/222_sekreter_mbys_bildirimi.sql', import.meta.url), 'utf8')
  it('switch defaults off; per-item unique key; actor columns; the audit trail keeps its fingerprint rule', () => {
    assert.match(sql, /add column if not exists mbys_bildirim boolean not null default false/)
    assert.match(sql, /unique index if not exists mbys_aktarimlar_not_kalem_key on public\.mbys_aktarimlar \(doctor_id, note_id, kalem\)/)
    assert.match(sql, /mbys_bildirim_gunlugu add column if not exists yapan_id uuid/)
    assert.match(sql, /olay = 'durum_degisti' or payload_hash is not null/)
    assert.match(sql, /'mbys_yetkisi_degisti'/)
    assert.ok(!/drop table|delete from|truncate/i.test(sql.replace(/--.*$/gm, '')), 'no data is removed')
  })
})

describe('SEKRETER-09 — masa without the switch', () => {
  it('only identity / administrative fields, for every output type', () => {
    const g = { ...bosMasaGirdi(), hastaAd: 'QA', tcKimlik: '10000000146', muayeneTarihi: '30.11.2026', sikayet: 'Öksürük', fizik: 'Hiperemi', tani: 'Farenjit', icd10: 'J02.9', plan: 'Kontrol', ilaclar: 'Amoksisilin', usgGovde: 'USG metni', gebeSat: '2026-01-01', tesisKodu: '123', diplomaNo: '456' }
    for (const tur of ['muayene', 'recete', 'epikriz', 'rapor', 'usg', 'gebe'] as const) {
      const c = masaAlanlari(tur, g, { yalnizIdari: true })
      for (const a of c.alanlar) assert.ok(MASA_IDARI_ALANLAR.includes(a.id), `${tur}: ${a.id}`)
      for (const iz of ['Öksürük', 'Hiperemi', 'Farenjit', 'J02.9', 'Kontrol', 'Amoksisilin', 'USG metni', '2026-01-01']) assert.ok(!c.topluMetin.includes(iz), `${tur}: ${iz}`)
    }
    assert.ok(masaAlanlari('muayene', g).topluMetin.includes('Öksürük'), 'unchanged for the doctor / switch on')
  })
  it('the masa screen shows only what the API returns and tells the secretary why', () => {
    const ui = readFileSync(new URL('../../../components/doktor/EnabizMasa.tsx', import.meta.url), 'utf8')
    assert.match(ui, /klinikAlanlar/)
    assert.match(ui, /MBYS bildirimini benim adıma yapabilir/)
    assert.match(ui, /cikti\.alanlar\.map/)
  })
})

describe('SEKRETER-10 — reminder lines', () => {
  it('today and earlier days, with the oldest day; nothing when nothing is open', () => {
    assert.equal(gunlukHatirlatmaMetni({ sayi: 0, onceki: { sayi: 0, enEskiGun: null } }), null)
    const m = gunlukHatirlatmaMetni({ sayi: 3, onceki: { sayi: 5, enEskiGun: '2026-11-21' } })
    assert.equal(m?.bugun, 'Bugün bildirilmemiş 3 MBYS kaydı')
    assert.match(m?.onceki || '', /^Önceki günlerden 5 bildirilmemiş kayıt \(en eskisi 21 Kasım\)$/)
    assert.equal(gunlukHatirlatmaMetni({ sayi: 0, onceki: { sayi: 1, enEskiGun: '2026-11-29' } })?.bugun, '')
  })
})
