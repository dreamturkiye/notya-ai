/**
 * NOTYA-TARIH-TR-01 — every date the doctor app shows reads gg.aa.yyyy, whatever the browser locale.
 * Live defect (2026-11 tanıtım video, en-US Chrome): aşı rows in the muayene notu showed "11/21/2026", Ayşe's
 * randevu confirm card "11/21/2026", Yeni Seans "mm/dd/yyyy, --:-- --". Native date inputs follow the browser
 * locale, so these views use components/core/TrTarihGirdisi (text input, ISO value) instead.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { isoGunTr, trGunOku, trSaatOku, yerelTarihSaatAyir, yerelTarihSaatBirlestir } from './trTarihGirdi'

test('ISO → gg.aa.yyyy', () => {
  assert.equal(isoGunTr('2026-11-21'), '21.11.2026')
  assert.equal(isoGunTr('2026-11-21T14:00:00Z'), '21.11.2026')
  assert.equal(isoGunTr(''), '')
  assert.equal(isoGunTr(null), '')
  assert.equal(isoGunTr('2026-02-30'), '')
})

test('gg.aa.yyyy (and variants) → ISO; US m/d/y is not read as a valid day-first date', () => {
  assert.equal(trGunOku('21.11.2026'), '2026-11-21')
  assert.equal(trGunOku('1.2.2027'), '2027-02-01')
  assert.equal(trGunOku('21/11/2026'), '2026-11-21')
  assert.equal(trGunOku('2026-11-21'), '2026-11-21')
  assert.equal(trGunOku('11/21/2026'), null) // month 21 does not exist: never silently swapped
  assert.equal(trGunOku('31.04.2026'), null)
  assert.equal(trGunOku('  '), null)
})

test('SS:DD 24 h', () => {
  assert.equal(trSaatOku('14:00'), '14:00')
  assert.equal(trSaatOku('9.05'), '09:05')
  assert.equal(trSaatOku('1430'), '14:30')
  assert.equal(trSaatOku('14'), '14:00')
  assert.equal(trSaatOku('24:00'), null)
  assert.equal(trSaatOku('2:00 PM'), null)
})

test('datetime-local value round trip (same value format as the field it replaces)', () => {
  assert.deepEqual(yerelTarihSaatAyir('2026-11-21T14:05'), { gun: '21.11.2026', saat: '14:05' })
  assert.deepEqual(yerelTarihSaatAyir(''), { gun: '', saat: '' })
  assert.equal(yerelTarihSaatBirlestir('21.11.2026', '14:05'), '2026-11-21T14:05')
  assert.equal(yerelTarihSaatBirlestir('21.11.2026', ''), '2026-11-21T00:00')
  assert.equal(yerelTarihSaatBirlestir('', '14:05'), '')
})

test('the views from the defect no longer use browser-locale date inputs', () => {
  const dosyalar = ['app/dashboard/doktor/notlar/[id]/page.tsx', 'app/session/new/page.tsx', 'components/core/EylemKarti.tsx']
  for (const d of dosyalar) {
    const s = readFileSync(d, 'utf8')
    assert.doesNotMatch(s, /type=["']date["']|type=["']datetime-local["']|\?\s*'date'\s*:/, `${d}: native date input is back`)
    assert.match(s, /TrTarih(Saat)?Girdisi/, `${d}: should use the TR date field`)
  }
})
