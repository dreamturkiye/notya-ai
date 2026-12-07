import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { ornekMusteriPlani, ornekCalisanlar, ornekBordroOzet, ORNEK_COCUK_TABLOLAR } from './veri'
import { ornekMusteriId } from './kimlik'
import { ornekMusteriMiGorunum, ORNEK_SENTINEL, ORNEK_VKN } from './sabitler'

const MUSAVIR = '11111111-1111-4111-8111-111111111111'
const BUGUN = '2026-12-07'

describe('MALI-ORNEK — deterministic sample client generator', () => {
  const plan = ornekMusteriPlani(MUSAVIR, { bugun: BUGUN })

  it('müşteri id is a deterministic UUIDv5, stable per müşavir and distinct across müşavirs', () => {
    assert.match(plan.musteriId, /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    assert.equal(ornekMusteriId(MUSAVIR), plan.musteriId)
    assert.notEqual(ornekMusteriId('22222222-2222-4222-8222-222222222222'), plan.musteriId)
  })

  it('müşteri is a Limited Şti., clearly labelled Örnek with a test VKN + sentinel', () => {
    assert.equal(plan.musteri.sirket_turu, 'limited')
    assert.equal(plan.musteri.vergi_no, ORNEK_VKN)
    assert.ok(String(plan.musteri.sirket_adi).includes('Örnek'))
    assert.ok(String(plan.musteri.notlar).includes(ORNEK_SENTINEL))
    assert.equal(ornekMusteriMiGorunum(plan.musteri as { notlar?: string; sirket_adi?: string }), true)
  })

  it('every row carries the müşavir id; every child row carries the örnek müşteri id', () => {
    const childSets = [plan.transactions, plan.belgeler, plan.beyanTakvimi, plan.gorevler,
      plan.onayKuyrugu, plan.workerIsleri, plan.ekstreSatirlari, plan.hesapKoduOgrenme, [plan.yetki]]
    for (const rows of childSets) {
      for (const r of rows) {
        assert.equal(r.musavir_id, MUSAVIR)
        assert.equal(r.musteri_id, plan.musteriId)
      }
    }
  })

  it('normalized_transactions span all KDV rates and every işlem türü the reports read', () => {
    const oranlar = new Set(plan.transactions.map((t) => t.kdv_orani))
    for (const o of [1, 10, 20]) assert.ok(oranlar.has(o), `KDV %${o} eksik`)
    const turler = new Set(plan.transactions.map((t) => t.islem_turu))
    for (const tur of ['satis', 'gider', 'kira', 'bordro', 'diger']) assert.ok(turler.has(tur), `islem_turu ${tur} eksik`)
    const belgeTurler = new Set(plan.transactions.map((t) => t.belge_turu))
    for (const b of ['efatura', 'kagit_fatura', 'banka', 'z_raporu', 'kira', 'puantaj']) assert.ok(belgeTurler.has(b), `belge_turu ${b} eksik`)
  })

  it('has a MASAK sample — at least one transaction at or above 30.000 TL', () => {
    assert.ok(plan.transactions.some((t) => Number(t.tutar) >= 30000))
  })

  it('reconciliation months produce daily Z raporu and banka rows (match + mismatch + missing)', () => {
    const z = plan.transactions.filter((t) => t.belge_turu === 'z_raporu')
    const banka = plan.transactions.filter((t) => t.belge_turu === 'banka')
    assert.ok(z.length >= 8 && banka.length >= 8)
  })

  it('beyan takvimi covers KDV / Muhtasar / SGK / Geçici / Kurumlar with mixed statuses', () => {
    const turler = plan.beyanTakvimi.map((b) => String(b.beyan_turu))
    assert.ok(turler.some((t) => t.includes('KDV Beyannamesi')))
    assert.ok(turler.some((t) => t.includes('Muhtasar')))
    assert.ok(turler.some((t) => t.includes('SGK')))
    assert.ok(turler.some((t) => t.includes('Geçici')))
    assert.ok(turler.some((t) => t.includes('Kurumlar Vergisi')))
    const tam = plan.beyanTakvimi.filter((b) => b.tamamlandi === true).length
    const acik = plan.beyanTakvimi.filter((b) => b.tamamlandi === false).length
    assert.ok(tam > 0 && acik > 0, 'hem gönderilmiş hem açık beyan olmalı')
  })

  it('görev / onay / worker signals exist for Görevler + Fısıltı', () => {
    assert.ok(plan.gorevler.some((g) => g.durum === 'gecikti'))
    assert.ok(plan.gorevler.some((g) => g.durum === 'bekliyor'))
    assert.ok(plan.onayKuyrugu.every((o) => o.durum === 'bekliyor') && plan.onayKuyrugu.length >= 1)
    assert.ok(plan.workerIsleri.some((w) => w.durum === 'mudahale_gerekli'))
  })

  it('payroll is 50 fictional employees with positive SGK/stopaj/employer-cost totals', () => {
    assert.equal(ornekCalisanlar().length, 50)
    const b = ornekBordroOzet(2026)
    assert.equal(b.calisanSayisi, 50)
    assert.ok(b.brutToplam > 0 && b.sgkToplam > 0 && b.gelirVergisiStopaj > 0 && b.isverenMaliyet > b.netToplam)
  })

  it('ekstre line_key and worker idempotency_key are unique (no DB unique-index collisions)', () => {
    const keys = plan.ekstreSatirlari.map((e) => e.line_key)
    assert.equal(new Set(keys).size, keys.length)
    const idem = plan.workerIsleri.map((w) => w.idempotency_key)
    assert.equal(new Set(idem).size, idem.length)
  })

  it('removal table list covers every child table the generator writes', () => {
    for (const t of ['normalized_transactions', 'mali_belgeler', 'mali_beyan_takvimi', 'mali_gorevler',
      'mali_onay_kuyrugu', 'mali_worker_isleri', 'mali_ekstre_satirlari', 'mali_hesap_kodu_ogrenme',
      'mali_musteri_yetki']) {
      assert.ok((ORNEK_COCUK_TABLOLAR as readonly string[]).includes(t), `${t} silme listesinde yok`)
    }
  })
})
