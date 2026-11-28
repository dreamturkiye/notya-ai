/** KD-GEBE-TA-130-80 — pregnancy home-BP thresholds from week 32 (SB Doğum Öncesi Bakım Yönetim Rehberi 2026, Yayın No 1402). */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gebelikHaftasi, hedefProfili } from './bransAyari'
import { etkinEsikler, varsayilanEsikler } from './hedefler'

const GUN = 86400000
const simdi = Date.parse('2026-11-28T12:00:00Z')

test('gestational week: corrected EDD wins over LMP, out-of-range and unknown → null', () => {
  const tdt32 = new Date(simdi + (280 - 32 * 7) * GUN).toISOString().slice(0, 10)
  assert.equal(gebelikHaftasi('2026-01-01', tdt32, simdi), 32)
  const sat20 = new Date(simdi - 20 * 7 * GUN).toISOString().slice(0, 10)
  assert.equal(gebelikHaftasi(sat20, null, simdi), 20)
  assert.equal(gebelikHaftasi(null, null, simdi), null)
  assert.equal(gebelikHaftasi('2024-01-01', null, simdi), null)
  assert.equal(gebelikHaftasi('bozuk', null, simdi), null)
})

test('week ≥ 32: exactly 130/80 is attention, above 130/80 notifies, ≥ 160/110 stays urgent', () => {
  const kb = varsayilanEsikler(hedefProfili('kadin-hastaliklari-dogum', true, 33)).kb
  assert.equal(kb.dikkatUst, 130); assert.equal(kb.dikkatUst2, 80)
  assert.equal(kb.bildirUst, 131); assert.equal(kb.bildirUst2, 81)
  assert.equal(kb.acilUst, 160); assert.equal(kb.acilUst2, 110)
})

test('before week 32 the 140/90 pregnancy profile is unchanged; general adults unchanged', () => {
  const kb = varsayilanEsikler(hedefProfili('kadin-hastaliklari-dogum', true, 28)).kb
  assert.equal(kb.bildirUst, 140); assert.equal(kb.bildirUst2, 90)
  assert.equal(varsayilanEsikler('genel').kb.bildirUst, 170)
})

test("the doctor's per-patient override still wins over the week-32 default", () => {
  const kb = etkinEsikler('gebelik32', { esikler: { kb: { bildirUst: 140, bildirUst2: 90 } } }).kb
  assert.equal(kb.bildirUst, 140)
})
