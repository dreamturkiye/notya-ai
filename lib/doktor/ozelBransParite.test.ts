import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { bransGecisHedefi, DOKTOR_PANEL, KLINIK_PANEL } from './bransGecisHedefi'
import { specialtyProfile } from '@/lib/specialties/registry'
import { bransAnahtari } from '@/lib/specialties/bransAnahtari'
import { KLINIK_YENI_SLUGS, KLINIK_ETIKET } from '@/lib/specialties/klinikDikey'
import { doktorAraclariListesi } from './doktorAraclari'

/**
 * ÖZEL-BRANS-PARITE-01 (Kaan, 2026-12-08) — the 10 Özel Branşlar open the real doctor application for a
 * `doktor` account, with a branch-correct chapter, and the müttefik prescription lock still holds there.
 */
describe('ÖZEL-BRANS-PARITE-01 — routing', () => {
  it('a doktor account stays in the doctor application for EVERY branch, Özel Branş included', () => {
    // On the doctor app already → reload in place (null).
    assert.equal(bransGecisHedefi({ professionType: 'doktor', pathname: '/dashboard/doktor' }), null)
    assert.equal(bransGecisHedefi({ professionType: 'doktor', pathname: '/dashboard/doktor/hastalar/1' }), null)
    // On the clinic ADMIN shell or an Özel Branş face (the pre-fix defect) → back to the doctor app.
    assert.equal(bransGecisHedefi({ professionType: 'doktor', pathname: KLINIK_PANEL }), DOKTOR_PANEL)
    assert.equal(bransGecisHedefi({ professionType: 'doktor', pathname: '/ozel-branslar' }), DOKTOR_PANEL)
    // No profession type (not yet loaded) is treated as a doctor account — never dumped into the clinic shell.
    assert.equal(bransGecisHedefi({ professionType: null, pathname: '/dashboard/doktor' }), null)
    assert.equal(bransGecisHedefi({ professionType: undefined, pathname: KLINIK_PANEL }), DOKTOR_PANEL)
  })

  it('a GENUINE clinic / allied account keeps the Notya Klinik shell', () => {
    assert.equal(bransGecisHedefi({ professionType: 'klinik-uzman', pathname: '/dashboard/doktor' }), KLINIK_PANEL)
    assert.equal(bransGecisHedefi({ professionType: 'klinik-uzman', pathname: KLINIK_PANEL }), null)
    assert.equal(bransGecisHedefi({ professionType: 'saglik-uzmani', pathname: '/dashboard/doktor/hastalar' }), KLINIK_PANEL)
    assert.equal(bransGecisHedefi({ professionType: 'saglik-uzmani', pathname: `${KLINIK_PANEL}/seans` }), null)
  })
})

describe('ÖZEL-BRANS-PARITE-01 — doctor-app chapter resolution', () => {
  it('each of the 10 Özel Branşlar resolves to its own chapter (not the generic baseline)', () => {
    assert.equal(KLINIK_YENI_SLUGS.length, 10)
    for (const slug of KLINIK_YENI_SLUGS) {
      const p = specialtyProfile(slug)
      assert.equal(p.key, slug, `${slug} key`)
      assert.notEqual(p.olgunluk, 'baseline', `${slug} must not be baseline`)
      assert.equal(p.olgunluk, 'beta-hazir', `${slug} olgunluk`)
      // Özel Branşlar are adult practices — no pediatric content leaks in.
      assert.equal(p.pediatrikBaglam, 'asla', `${slug} pediatrikBaglam`)
    }
    // A Turkish display label resolves to the same chapter.
    assert.equal(specialtyProfile(KLINIK_ETIKET['sac-ekimi']).key, 'sac-ekimi')
    assert.equal(specialtyProfile('Saç Ekimi').key, 'sac-ekimi')
  })

  it('medical branches and the unknown/baseline path are untouched', () => {
    assert.equal(specialtyProfile('kardiyoloji').key, 'kardiyoloji')
    assert.equal(specialtyProfile('kardiyoloji').olgunluk !== 'baseline', true)
    assert.equal(specialtyProfile('genel').olgunluk, 'baseline')
    assert.equal(specialtyProfile('bilinmeyen-dal').olgunluk, 'baseline')
  })

  it('REGRESSION GUARD: bransAnahtari still returns null for Özel Branş slugs (field-leak + legal locks)', () => {
    for (const slug of KLINIK_YENI_SLUGS) assert.equal(bransAnahtari(slug), null, slug)
    assert.equal(bransAnahtari('Saç Ekimi'), null)
    // but the medical resolver still works
    assert.equal(bransAnahtari('fizik-tedavi'), 'fizik-tedavi')
    assert.equal(bransAnahtari('Dermatoloji'), 'dermatoloji')
  })
})

describe('ÖZEL-BRANS-PARITE-01 — müttefik prescription lock inside the doctor app', () => {
  const RECETE_AILESI = ['/doktor-tools/erecete', '/doktor-tools/sgk-medula', '/doktor-tools/enabiz', '/doktor-tools/tetkik', '/doktor-tools/sgk-rapor', '/doktor-tools/icd10', '/doktor-tools/ilac-interaksiyon']
  const MUTTEFIK = ['fizyoterapi', 'klinik-psikolog', 'diyetisyen', 'ergoterapi', 'odyoloji'] as const
  const HEKIM_KLINIK = ['sac-ekimi', 'estetik-cerrahi', 'medikal-estetik', 'klinik-dermatoloji', 'longevity'] as const

  it('allied-health (müttefik) never sees reçete / tetkik / SGK / Medula / e-Nabız / ICD in the catalog', () => {
    for (const slug of MUTTEFIK) {
      const yollar = new Set(doktorAraclariListesi(slug).map((a) => a.route))
      for (const r of RECETE_AILESI) assert.equal(yollar.has(r), false, `${slug} must hide ${r}`)
    }
  })

  it('hekim-klinik physicians and medical branches keep the full prescription catalog', () => {
    for (const slug of HEKIM_KLINIK) {
      assert.ok(doktorAraclariListesi(slug).some((a) => a.route === '/doktor-tools/erecete'), `${slug} keeps e-Reçete`)
    }
    assert.ok(doktorAraclariListesi('kardiyoloji').some((a) => a.route === '/doktor-tools/erecete'))
    assert.ok(doktorAraclariListesi('fizik-tedavi').some((a) => a.route === '/doktor-tools/erecete'))
  })

  it('Özel Branş doctor sees that dal’s Klinik tools on Araçlar; TUS branches do not', () => {
    const sac = doktorAraclariListesi('sac-ekimi')
    assert.ok(sac.some((a) => a.route === '/ozel-branslar/sac-greft'), 'saç ekimi sees greft')
    for (const yaban of ['kardiyoloji', 'pediatri', 'dermatoloji'] as const) {
      assert.equal(
        doktorAraclariListesi(yaban).some((a) => a.route === '/ozel-branslar/sac-greft'),
        false,
        `${yaban} must not see saç ekimi greft`,
      )
    }
  })
})
