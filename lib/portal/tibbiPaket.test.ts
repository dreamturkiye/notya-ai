/**
 * BRANS-PAKETI Phase 2 — the medical branş packages on the shared registry. Pins: leak gate over all 40 branşlar with
 * every template accepted; package page paths exist; pediatri age windows + veli wording only under 18; KD pregnancy
 * modules follow the ACTIVE pregnancy record (week 28 gate for fetal movements); medicine / diagnosis-bound modules;
 * red flags (acil → 112); danger-sign marks in the payload carry no professional text; "what matters today" summary;
 * no dose in any template text; demos resolve through the live resolver.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import {
  BRANS_PAKETLERI, DOZ_DESENI, PAKET_ADI, PAKET_YOLU, hastaPaketiCoz, kayitDegerlendir, modulBransaAitMi, paketBransi, paketModulu,
  type PaketBransi, type PaketGirdisi, type PaketModulTanimi, type SablonKaydi,
} from './bransPaketi'
import { bugunOzeti, hastaYukuKur } from './bransPaketiYuk'
import { tibbiDemoBundle, tibbiPaketDemosu } from './bransPaketiDemo'
import { SPECIALTIES } from '@/lib/doktor/specialties'
import { KLINIK_YENI_SLUGS } from '@/lib/specialties/klinikDikey'

const KABUL = '2026-11-27T08:00:00Z'
const BUGUN = '2026-11-27'
const tum = Object.values(BRANS_PAKETLERI).flat() as PaketModulTanimi[]
const tumKabul = (): Record<string, SablonKaydi> => Object.fromEntries(tum.map((m) => [m.kod, { icerik: null, kabulAt: KABUL }]))
const g = (o: Partial<PaketGirdisi>): PaketGirdisi => ({ doktorBransi: 'pediatri', sablonlar: tumKabul(), hastaAyar: {}, tanilar: [], icdKodlari: [], ilaclar: [], hastaYasYil: 40, bugun: BUGUN, ...o })
const kodlar = (o: Partial<PaketGirdisi>) => hastaPaketiCoz(g(o)).moduller.map((m) => m.tanim.kod).sort()
const gunOnce = (n: number) => new Date(Date.parse(`${BUGUN}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10)
const TIBBI = SPECIALTIES.map((s) => s.key as PaketBransi)
const PAKETLI = [...KLINIK_YENI_SLUGS, ...TIBBI].filter((b) => BRANS_PAKETLERI[b]?.length)

describe('BRANS-PAKETI Phase 2 — registry and leak gate (all 40)', () => {
  it('all 30 medical branşlar have a real package (first market ≥ 4 modules); codes unique; each module filed under its own branş', () => {
    assert.equal(TIBBI.length, 30)
    for (const b of TIBBI) assert.ok((BRANS_PAKETLERI[b] || []).length >= 2, `${b} has no real package`)
    for (const b of ['pediatri', 'kadin-hastaliklari-dogum', 'dermatoloji'] as PaketBransi[]) assert.ok((BRANS_PAKETLERI[b] || []).length >= 4, `${b}`)
    assert.equal(PAKETLI.length, 40)
    const k = tum.map((m) => m.kod)
    assert.equal(new Set(k).size, k.length)
    for (const b of PAKETLI) for (const m of BRANS_PAKETLERI[b]!) assert.equal(m.brans, b, m.kod)
  })

  it('every branş with a package resolves only its own modules, even with every template of every branş accepted', () => {
    for (const b of PAKETLI) {
      const c = hastaPaketiCoz(g({ doktorBransi: b, tanilar: ['Atopik dermatit', 'Kalp yetmezliği', 'Astım'], ilaclar: ['Zoretanin', 'Coumadin', 'Humira'], hastaYasYil: 40, gebelikSat: gunOnce(200) }))
      assert.equal(c.brans, b)
      for (const m of c.moduller) assert.equal(m.tanim.brans, b, `${m.tanim.kod} leaked into ${b}`)
      for (const o of PAKETLI) if (o !== b) for (const m of BRANS_PAKETLERI[o]!) assert.equal(modulBransaAitMi(m.kod, b), false, `${m.kod} → ${b}`)
    }
  })

  it('legacy / free-text specialty values resolve to the right package (KD "kadin-dogum", "Dermatoloji", "Çocuk Sağlığı ve Hastalıkları")', () => {
    assert.equal(paketBransi('kadin-dogum'), 'kadin-hastaliklari-dogum')
    assert.equal(paketBransi('Dermatoloji'), 'dermatoloji')
    assert.equal(paketBransi('Çocuk Sağlığı ve Hastalıkları'), 'pediatri')
    assert.equal(paketBransi('klinik-dermatoloji'), 'klinik-dermatoloji')
  })

  it('every package renders on an EXISTING portal page and has a name for the Bugün card', () => {
    for (const b of PAKETLI) {
      const yol = PAKET_YOLU[b]
      assert.ok(existsSync(join(process.cwd(), 'app/portal/hasta/[token]', yol, 'page.tsx')), `${b}: ${yol} has no page`)
      assert.ok(PAKET_ADI[b] && !/veli|çocuğ/i.test(PAKET_ADI[b]), `${b}: neutral package name`)
    }
  })

  it('no dose in any template text (timeline, list, note) of any branş', () => {
    for (const m of tum) for (const t of [m.varsayilan.not || '', ...(m.varsayilan.maddeler || []), ...(m.varsayilan.adimlar || []).flatMap((a) => [a.baslik, a.ayrinti])]) assert.doesNotMatch(t, DOZ_DESENI, `${m.kod}: ${t}`)
  })
})

describe('BRANS-PAKETI Phase 2 — pediatri (veli experience, age windows)', () => {
  it('an adult or unknown-age patient of a pediatri doctor gets no veli module', () => {
    assert.deepEqual(kodlar({ hastaYasYil: 19 }), [])
    assert.deepEqual(kodlar({ hastaYasYil: null }), [])
  })
  it('age windows: 1 month → newborn + 0–12 milestones; 18 months → 1–3 milestones + feeding; 4 years → 3–6 milestones', () => {
    const ay1 = kodlar({ hastaYasYil: 1 / 12 })
    assert.ok(ay1.includes('ped-yenidogan') && ay1.includes('ped-gelisim-0-1') && ay1.includes('ped-bebek-gunu'))
    const ay18 = kodlar({ hastaYasYil: 1.5 })
    assert.ok(ay18.includes('ped-gelisim-1-3') && ay18.includes('ped-bebek-gunu') && ay18.includes('ped-hasta-gun') && ay18.includes('ped-asi-sonrasi'))
    assert.ok(!ay18.includes('ped-yenidogan') && !ay18.includes('ped-gelisim-0-1') && !ay18.includes('ped-gelisim-3-6'))
    const y4 = kodlar({ hastaYasYil: 4 })
    assert.ok(y4.includes('ped-gelisim-3-6') && !y4.includes('ped-bebek-gunu'))
  })
  it('red flags: lethargy / breathing / non-blanching rash / seizure → acil (112); fluids + urine → hekime_bildir; fever under 3 months → acil', () => {
    const ic = paketModulu('ped-hasta-gun')!.varsayilan
    for (const a of ['halsiz', 'nefes', 'dokuntu', 'nobet']) { const b = kayitDegerlendir(ic, { [a]: true })[0]; assert.equal(b.duzey, 'acil', a); assert.match(b.bayrak.hasta, /112/) }
    assert.equal(kayitDegerlendir(ic, { sivi: true, idrar: true })[0].duzey, 'hekime_bildir')
    // SB Birinci Basamak 2026 s. 7: "sıvı alımının yetersiz olması" alone is a referral criterion.
    assert.equal(kayitDegerlendir(ic, { sivi: true })[0].duzey, 'hekime_bildir')
    assert.equal(kayitDegerlendir(paketModulu('ped-yenidogan')!.varsayilan, { ates: true })[0].duzey, 'acil')
  })
  it('every pediatri module is veli-only (yas: cocuk)', () => {
    for (const m of BRANS_PAKETLERI.pediatri!) assert.equal(m.yas, 'cocuk', m.kod)
  })
})

describe('BRANS-PAKETI Phase 2 — kadın hastalıkları-doğum (pregnancy journey)', () => {
  const kd = (o: Partial<PaketGirdisi>) => kodlar({ doktorBransi: 'kadin-hastaliklari-dogum', ...o })
  it('no active pregnancy → no pregnancy modules; postpartum and menstrual calendar are doctor-switched (off by default)', () => {
    assert.deepEqual(kd({ gebelikSat: null }), [])
    assert.ok(kd({ hastaAyar: { 'kd-lohusa-gunluk': { acik: true, baslangic: null, ayar: {} } } }).includes('kd-lohusa-gunluk'))
  })
  it('week 20 → journey + symptoms (no fetal movements yet); week 30 → fetal movements on; start date = SAT on file', () => {
    const h20 = kd({ gebelikSat: gunOnce(140) })
    assert.deepEqual(h20, ['kd-gebelik-belirti', 'kd-gebelik-zaman'])
    assert.ok(kd({ gebelikSat: gunOnce(210) }).includes('kd-hareket'))
    const c = hastaPaketiCoz(g({ doktorBransi: 'kadin-hastaliklari-dogum', gebelikSat: gunOnce(210) }))
    assert.equal(c.moduller.find((m) => m.tanim.kod === 'kd-gebelik-zaman')?.baslangic, gunOnce(210))
    assert.equal(c.moduller.find((m) => m.tanim.kod === 'kd-gebelik-zaman')?.neden, 'gebelik')
  })
  it('the doctor’s off wins over the pregnancy record; the pregnancy record of the patient never opens modules for another branş', () => {
    assert.ok(!kd({ gebelikSat: gunOnce(210), hastaAyar: { 'kd-hareket': { acik: false, baslangic: null, ayar: {} } } }).includes('kd-hareket'))
    assert.ok(!kodlar({ doktorBransi: 'dermatoloji', gebelikSat: gunOnce(210) }).some((k) => k.startsWith('kd-')))
  })
  it('reduced fetal movements, bleeding, fluid, severe headache, preterm contractions → acil (112)', () => {
    assert.equal(kayitDegerlendir(paketModulu('kd-hareket')!.varsayilan, { azaldi: true })[0].duzey, 'acil')
    const ic = paketModulu('kd-gebelik-belirti')!.varsayilan
    for (const a of ['kanama', 'su', 'basagri', 'karin', 'kasilma']) { const b = kayitDegerlendir(ic, { [a]: true })[0]; assert.equal(b.duzey, 'acil', a); assert.match(b.bayrak.hasta, /112/) }
  })
  it('the "today" summary shows the pregnancy week and the next step', () => {
    const p = tibbiPaketDemosu('kadin-hastaliklari-dogum')!
    const o = bugunOzeti(p)
    assert.equal(o.ogeler[0].tur, 'zaman')
    assert.match(o.ogeler[0].ilerleme!.etiket, /^30\. hafta$/)
    assert.match(o.ogeler[0].metin, /Sırada: Büyüme kontrolü/)
  })
})

describe('BRANS-PAKETI Phase 2 — dermatoloji', () => {
  const d = (o: Partial<PaketGirdisi>) => kodlar({ doktorBransi: 'dermatoloji', ...o })
  it('default: skin diary + photo diary; isotretinoin / systemic monitoring follow the approved medicine list; care routine follows atopic dermatitis', () => {
    assert.deepEqual(d({}), ['dmt-foto', 'dmt-gunluk'])
    assert.ok(d({ ilaclar: ['Zoretanin 20 mg kapsül'] }).includes('dmt-izotretinoin'))
    assert.ok(d({ ilaclar: ['Humira kalem'] }).includes('dmt-sistemik'))
    assert.ok(d({ icdKodlari: ['L20.9'] }).includes('dmt-bakim'))
    assert.ok(d({ tanilar: ['Atopik dermatit'] }).includes('dmt-bakim'))
    assert.ok(!d({ ilaclar: ['Fucidin krem'] }).includes('dmt-izotretinoin'))
    assert.equal(paketModulu('dmt-foto')!.serbestEtiket, true)
  })
  it('skin peeling / blisters / mucosal sores and airway swelling → acil (112)', () => {
    const ic = paketModulu('dmt-gunluk')!.varsayilan
    assert.equal(kayitDegerlendir(ic, { soyulma: true })[0].duzey, 'acil')
    assert.equal(kayitDegerlendir(ic, { alerji: true })[0].duzey, 'acil')
    assert.equal(kayitDegerlendir(paketModulu('dmt-izotretinoin')!.varsayilan, { zarar: true })[0].duzey, 'acil')
  })
})

describe('BRANS-PAKETI Phase 2 — patient payload and demos', () => {
  it('danger-sign marks carry the level only (no professional text, no flag rules) and ordinary fields are unmarked', () => {
    const p = tibbiPaketDemosu('dermatoloji')!
    const m = p.moduller.find((x) => x.kod === 'dmt-gunluk')!
    assert.equal(m.icerik.alanlar!.find((a) => a.id === 'soyulma')!.isaret, 'acil')
    assert.equal(m.icerik.alanlar!.find((a) => a.id === 'kasinti')!.isaret, undefined)
    const json = JSON.stringify(p)
    assert.ok(!/"bayraklar"|"hekim":/.test(json))
    assert.ok(!json.includes('SJS'))
  })
  it('"today": diary done today is marked done; programme progress counts today’s ticks', () => {
    const o = bugunOzeti(tibbiPaketDemosu('dermatoloji')!, 5)
    const bakim = o.ogeler.find((x) => x.kod === 'dmt-bakim')!
    assert.deepEqual(bakim.ilerleme && [bakim.ilerleme.n, bakim.ilerleme.m], [2, 5])
    assert.equal(o.ogeler.find((x) => x.kod === 'dmt-gunluk')!.tamam, false)
  })
  it('a timeline without a start date says so instead of inventing a day', () => {
    const p = hastaYukuKur({ brans: 'kadin-hastaliklari-dogum', cozum: hastaPaketiCoz(g({ doktorBransi: 'kadin-hastaliklari-dogum', hastaAyar: { 'kd-lohusa-zaman': { acik: true, baslangic: null, ayar: {} } } })), sablonlar: {}, hastaAyar: {}, kayitlar: [], fotolar: [], paylasimOnayi: true, lab: [], ilaclar: [] }, BUGUN)
    assert.match(bugunOzeti(p).ogeler[0].metin, /Başlangıç tarihi/)
  })
  it('every branş with a package has a demo through the live resolver; the pediatri demo is a child (veli) with child imagery allowed, others adult', () => {
    for (const b of PAKETLI.filter((x) => (TIBBI as string[]).includes(x))) {
      const p = tibbiPaketDemosu(b)!
      assert.ok(p.moduller.length > 0, `${b} demo empty`)
      for (const m of p.moduller) assert.equal(paketModulu(m.kod)!.brans, b)
      assert.equal(tibbiDemoBundle(b).hasta.onSekizAlti, b === 'pediatri' || b === 'cocuk-cerrahisi')
    }
    assert.ok(tibbiPaketDemosu('pediatri')!.moduller.some((m) => m.kod === 'ped-gelisim-1-3'))
  })
})

describe('BRANS-PAKETI Phase 2 batch (b) — procedure-bound journeys and condition modules', () => {
  const ayar = (baslangic: string | null, acik: boolean | null = null) => ({ acik, baslangic, ayar: {} })
  it('surgical: nothing until the doctor enters the operation day; then timeline + recovery diary; the diary closes after recovery; an explicit on shows the timeline without a date', () => {
    assert.deepEqual(kodlar({ doktorBransi: 'genel-cerrahi' }), [])
    assert.deepEqual(kodlar({ doktorBransi: 'genel-cerrahi', hastaAyar: { 'gc-zaman': ayar(gunOnce(5)) } }), ['gc-iyilesme', 'gc-zaman'])
    assert.deepEqual(kodlar({ doktorBransi: 'genel-cerrahi', hastaAyar: { 'gc-zaman': ayar(gunOnce(60)) } }), ['gc-zaman'])
    assert.deepEqual(kodlar({ doktorBransi: 'genel-cerrahi', hastaAyar: { 'gc-zaman': ayar(null, true) } }), ['gc-zaman'])
    // nothing procedure-bound is counted as "being prepared" while there is no date
    assert.equal(hastaPaketiCoz(g({ doktorBransi: 'genel-cerrahi', sablonlar: {} })).hazirlaniyor.length, 0)
  })
  it('anestezi: pre-operative days count down (negative steps); fasting hours come from the doctor; the after-care diary waits for the day', () => {
    const k = kodlar({ doktorBransi: 'anestezi', hastaAyar: { 'ane-hazirlik': ayar(gunOnce(-5)) } })
    assert.deepEqual(k, ['ane-aclik', 'ane-hazirlik'])
    const p = hastaYukuKur({ brans: 'anestezi', cozum: hastaPaketiCoz(g({ doktorBransi: 'anestezi', hastaAyar: { 'ane-hazirlik': ayar(gunOnce(-5)), 'ane-aclik': { acik: null, baslangic: null, ayar: { katiSaat: '00:00', berrakSaat: '06:00' } } } })), sablonlar: {}, hastaAyar: {}, kayitlar: [], fotolar: [], paylasimOnayi: true, lab: [], ilaclar: [] }, BUGUN)
    const o = bugunOzeti(p)
    assert.equal(o.ogeler[0].ilerleme?.etiket, '5 gün kaldı')
    assert.match(o.ogeler[0].metin, /Sırada: Hazırlık \(2 gün sonra\)/)
    assert.equal(p.moduller.find((m) => m.kod === 'ane-aclik')?.ayar.berrakSaat, '06:00')
    assert.ok(kodlar({ doktorBransi: 'anestezi', hastaAyar: { 'ane-hazirlik': ayar(gunOnce(1)) } }).includes('ane-sonrasi'))
    for (const t of paketModulu('ane-aclik')!.varsayilan.maddeler || []) assert.doesNotMatch(t, /\d+\s*saat/, 'no fasting hour in the template')
  })
  it('only a pre-procedure template may take negative days in an edit', async () => {
    const { sablonDuzenlemesiTemizle } = await import('./bransPaketi')
    assert.ok(sablonDuzenlemesiTemizle(paketModulu('ane-hazirlik')!, { adimlar: [{ gun: -2, baslik: 'Hazırlık', ayrinti: '' }] }).ok)
    assert.equal(sablonDuzenlemesiTemizle(paketModulu('gc-zaman')!, { adimlar: [{ gun: -2, baslik: 'x', ayrinti: '' }] }).ok, false)
  })
  it('kardiyoloji: heart-failure diary from I50, bleeding diary from an anticoagulant, chest-pain plan from coronary disease; rehab only when switched on', () => {
    const k = (o: Partial<PaketGirdisi>) => kodlar({ doktorBransi: 'kardiyoloji', ...o })
    assert.deepEqual(k({}), [])
    assert.ok(k({ icdKodlari: ['I50.0'] }).includes('kar-ky'))
    assert.ok(k({ ilaclar: ['Eliquis 5 mg'] }).includes('kar-antikoag'))
    assert.ok(k({ tanilar: ['Koroner arter hastalığı'] }).includes('kar-gogus-plani'))
    assert.ok(!k({ ilaclar: ['Coraspin 100 mg'] }).includes('kar-antikoag'), 'aspirin is not an anticoagulant')
    assert.equal(kayitDegerlendir(paketModulu('kar-antikoag')!.varsayilan, { diski: true })[0].duzey, 'acil')
  })
  it('red flags across batch (b) branşlar: tonsillectomy bleeding, flap colour, sudden vision loss, febrile neutropenia, status epilepticus, crisis → acil (112)', () => {
    const acil = (kod: string, veri: Record<string, unknown>) => { const b = kayitDegerlendir(paketModulu(kod)!.varsayilan, veri)[0]; assert.equal(b?.duzey, 'acil', kod); assert.match(b.bayrak.hasta, /112/) }
    acil('kbb-tonsil-iyilesme', { kanama: true })
    acil('pla-iyilesme', { flep: true })
    acil('goz-iyilesme', { gorme: true })
    acil('onk-yanetki', { ates: true })
    acil('nor-nobet', { sure: 6 })
    acil('psi-gunluk', { zarar: true })
    acil('gc-iyilesme', { baldir: true })
    acil('uro-tas', { ates: true })
    acil('ftr-agri', { kacirma: true })
  })
  it('psikiyatri content never resolves for another branş, and çocuk cerrahisi is veli-only', () => {
    for (const b of PAKETLI) if (b !== 'psikiyatri') for (const m of BRANS_PAKETLERI.psikiyatri!) assert.equal(modulBransaAitMi(m.kod, b), false)
    for (const m of BRANS_PAKETLERI['cocuk-cerrahisi']!) assert.equal(m.yas, 'cocuk', m.kod)
    assert.deepEqual(kodlar({ doktorBransi: 'cocuk-cerrahisi', hastaYasYil: 30, hastaAyar: { 'cc-zaman': ayar(gunOnce(2)) } }), [])
  })
  it('a diary never re-asks a Bugün measurement (blood pressure, glucose, weight, pulse, SpO₂ as a value)', () => {
    for (const b of TIBBI) for (const m of BRANS_PAKETLERI[b]!) for (const a of m.varsayilan.alanlar || []) {
      if (a.tur !== 'sayi') continue
      assert.doesNotMatch(a.etiket, /tansiyon|kan basıncı|şeker|glukoz|kilo\b|nabız|SpO|oksijen/i, `${m.kod}/${a.id}`)
    }
  })
})

describe('Turkish-source corrections (source verification 2026-11-28, docs/kaynak/TIBBI-BRANS-PAKETI-ARASTIRMA.md)', () => {
  it('ilk üç ay: SB İzlem Protokolleri 2018 (s. 20) "ateş, iyi emmeme, kusma, ishal, sarılık, uykuya meyil" all present', () => {
    const v = paketModulu('ped-yenidogan')!.varsayilan
    for (const id of ['ates', 'emme', 'kusma', 'ishal', 'sarilik', 'uyku']) assert.ok(v.alanlar!.some((a) => a.id === id), id)
    assert.equal(kayitDegerlendir(v, { uyku: true })[0].duzey, 'acil')
    assert.equal(kayitDegerlendir(v, { kusma: true })[0].duzey, 'hekime_bildir')
    assert.equal(kayitDegerlendir(v, { ishal: true })[0].duzey, 'hekime_bildir')
  })

  it('doğum sonrası zaman: SB Doğum Sonu Bakım Yönetim Rehberi 2026 (Yayın No 1407) visits and counselling', () => {
    const adim = paketModulu('kd-lohusa-zaman')!.varsayilan.adimlar!
    const metin = adim.map((a) => `${a.baslik} ${a.ayrinti}`).join(' ')
    for (const p of ['2–5', '13–17', '30–42']) assert.ok(metin.includes(p), p) // s. 31, 39, 41
    assert.ok(adim.some((a) => a.gun >= 13 && a.gun <= 17), 'a step inside days 13–17')
    assert.match(metin, /üç kez kontrol/) // 0–1, 1–6, 6–24. saat (s. 1, 16, 22)
    assert.match(metin, /en az 24 saat, sezaryenden sonra en az 48 saat/) // s. 25
    assert.match(metin, /7–10\. günler arasında alınır/) // s. 26
    assert.match(metin, /Edinburgh/) // 4. izlem EPDS (s. 33)
    assert.match(metin, /yalnız anne sütü/) // en az 6 ay (s. 37)
    assert.match(metin, /en az iki yıl/) // s. 37, 42
    assert.match(metin, /6–12 hafta sonra şeker yükleme testi/) // GDM öyküsü (s. 42)
    assert.match(metin, /azalmak yerine artarsa beklemeden/) // tehlike işareti (s. 38)
    assert.doesNotMatch(metin, /genellikle 7\. günde/)
  })

  it('doğum sonrası günlük: SB DSB 2026 danger signs (s. 38) — seizure, rising bleeding, breathlessness, severe abdominal pain acil; foul discharge, urinary symptoms, fever, breast reported same day', () => {
    const v = paketModulu('kd-lohusa-gunluk')!.varsayilan
    for (const a of ['nobet', 'kanama', 'nefes', 'karin', 'baldir', 'basagri']) { const b = kayitDegerlendir(v, { [a]: true })[0]; assert.equal(b.duzey, 'acil', a); assert.match(b.bayrak.hasta, /112/, a) }
    for (const a of ['akinti', 'idrar', 'ates', 'meme']) { const b = kayitDegerlendir(v, { [a]: true })[0]; assert.equal(b.duzey, 'hekime_bildir', a); assert.match(b.bayrak.hasta, /bugün beklemeden/, a) }
    assert.match(v.alanlar!.find((a) => a.id === 'kanama')!.etiket, /azalmak yerine artıyor/)
    assert.match(v.alanlar!.find((a) => a.id === 'idrar')!.etiket, /gaita kaçırma/) // sevk kriteri 12 (s. 44)
    assert.match(v.bayraklar!.find((b) => b.id === 'cokkun')!.hekim, /≥ 12 puan/) // EPDS kesme puanı (s. 46)
    assert.match(v.not!, /Bugün sayfasından/) // kan basıncında yükselme → Bugün, not a diary field
  })

  it('gebelik yolculuğu: SB Doğum Öncesi Bakım Yönetim Rehberi 2026 (Yayın No 1402) windows', () => {
    const adim = paketModulu('kd-gebelik-zaman')!.varsayilan.adimlar!
    const metin = adim.map((a) => `${a.baslik} ${a.ayrinti}`).join(' ')
    assert.match(metin, /ilk 14 haftası/) // 1. izlem (s. 1)
    assert.match(metin, /11–14\. haftalarda/) // s. 10
    assert.match(metin, /16–20\. haftalarda üçlü ya da dörtlü/) // s. 10
    assert.match(metin, /18–24\. haftalar arasında bebeğin gelişimi ayrıntılı ultrasonla/) // s. 10, 16
    assert.doesNotMatch(metin, /18–22/)
    assert.match(metin, /20\. haftadan sonra hareketleri hiç hissetmediyseniz/) // risk formu C-33 (s. 29)
    assert.match(metin, /24–28\. haftalarda şeker yükleme testi/) // s. 9, 16
    assert.match(metin, /ilk kontrolde de isteyebilir/) // erken tarama (Tablo 4, s. 9)
    assert.match(metin, /28\. haftada antikor testi \(indirekt Coombs\)/) // s. 8, 20
    assert.match(metin, /haftada bir ölçüp Bugün sayfasına girin; 130\/80’in üzerindeyse/) // s. 19, 24
    assert.match(metin, /36–38\. haftalar/) // 4. izlem (s. 22)
    assert.equal(adim.find((a) => a.gun === 32 * 7)!.baslik, 'Büyüme kontrolü')
  })

  it('gebelik belirti günlüğü: every SB DÖB 2026 danger sign (s. 12–13) has a field; seizure / breathlessness acil', () => {
    const v = paketModulu('kd-gebelik-belirti')!.varsayilan
    for (const id of ['kusma', 'kanama', 'nobet', 'basagri', 'ates', 'halsiz', 'karin', 'nefes', 'sislik', 'su', 'kasinti']) assert.ok(v.alanlar!.some((a) => a.id === id), id)
    for (const a of ['nobet', 'nefes']) { const b = kayitDegerlendir(v, { [a]: true })[0]; assert.equal(b.duzey, 'acil', a); assert.match(b.bayrak.hasta, /112/) }
    for (const a of ['ates', 'halsiz', 'kasinti']) assert.equal(kayitDegerlendir(v, { [a]: true })[0].duzey, 'hekime_bildir', a)
    assert.match(v.alanlar!.find((a) => a.id === 'sislik')!.etiket, /bacaklarda/)
    // Reduced movements: SB danger sign (s. 12) — the movement diary is listed SB first, RCOG for the "no fixed count" wording.
    assert.deepEqual(paketModulu('kd-hareket')!.kaynaklar, ['SB-DOGUM-ONCESI-BAKIM', 'RCOG-GTG57'])
  })

  it('Acil Obstetrik Bakım Yönetim Rehberi 2022 (Yayın No 1224): 5-minute pad = severe bleeding, epigastric pain, fainting / palpitations, sepsis signs with fever', () => {
    const g = paketModulu('kd-gebelik-belirti')!.varsayilan
    const l = paketModulu('kd-lohusa-gunluk')!.varsayilan
    const bayrak = (v: typeof g, id: string) => v.bayraklar!.find((b) => b.id === id)!
    const alan = (v: typeof g, id: string) => v.alanlar!.find((a) => a.id === id)!
    for (const v of [g, l]) assert.match(bayrak(v, 'kanama').hasta, /ped 5 dakikadan kısa sürede ıslanıyorsa/) // s. 13, 32
    assert.match(alan(g, 'karin').etiket, /mide üstünde ya da sağ kaburga altında/) // ağır preeklampsi (s. 42)
    assert.match(alan(g, 'nobet').etiket, /bayılma/) // s. 9, 17
    assert.match(alan(g, 'nefes').etiket, /çarpıntı/) // s. 9
    for (const v of [g, l]) assert.match(bayrak(v, 'ates').hasta, /kafa karışıklığı, hızlı nefes ya da baygınlık hissi olursa hemen 112/) // sepsis / qSOFA (s. 67–68)
    for (const a of ['karin', 'nobet', 'nefes']) assert.equal(kayitDegerlendir(g, { [a]: true })[0].duzey, 'acil', a)
  })

  it('isotretinoin: no blood donation during treatment AND 1 month after (TDD hasta broşürü), both modules', () => {
    for (const kod of ['dmt-izotretinoin', 'derm-izotretinoin']) {
      const t = (paketModulu(kod)!.varsayilan.maddeler || []).join(' ')
      assert.match(t, /bittikten sonraki 1 ay kan bağışı yapmayın/, kod)
    }
  })

  it('aç kalma: gum is not called a fasting break (ASA 2023; TARD 2015 silent) — it must be out of the mouth before surgery', () => {
    const t = (paketModulu('ane-aclik')!.varsayilan.maddeler || []).join(' ')
    assert.doesNotMatch(t, /sakız[^.]*bozar|sakız berrak/i)
    assert.match(t, /sakızı ameliyata girmeden önce mutlaka ağzınızdan çıkarın/)
  })

  it('TB: hepatotoxicity symptoms as in SB Tüberküloz Tanı ve Tedavi Rehberi 2019 (s. 79)', () => {
    const a = paketModulu('enf-tb')!.varsayilan.alanlar!.find((x) => x.id === 'sarilik')!
    assert.match(a.etiket, /karın ağrısı/)
    assert.match(a.etiket, /iştahsızlık/)
  })
})
