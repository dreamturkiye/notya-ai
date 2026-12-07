import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { hatirlatmaPlani } from './hatirlatmaPlani'

const simdi = Date.parse('2026-03-01T00:00:00Z')

describe('hatirlatmaPlani', () => {
  it('anchors reminders to the deadline (ilk/tekrar/acil) with approved templates', () => {
    const plan = hatirlatmaPlani({ mukellefAdi: 'Ahmet Kafe', eksikBelgeler: ['Z raporları', 'Kira makbuzu'], beyanSonGun: '2026-03-26', tercihKanal: 'whatsapp' }, simdi)
    assert.equal(plan.length, 3)
    assert.deepEqual(plan.map((p) => p.seviye), ['ilk', 'tekrar', 'acil'])
    assert.ok(plan.every((p) => p.kanal === 'whatsapp'))
    assert.ok(plan[2].mesaj.includes('ACİL'))
    assert.ok(plan[0].mesaj.includes('Ahmet Kafe'))
  })

  it('plans a single reminder now when no deadline is known', () => {
    const plan = hatirlatmaPlani({ mukellefAdi: 'X', eksikBelgeler: ['Banka ekstresi'] }, simdi)
    assert.equal(plan.length, 1)
    assert.equal(plan[0].seviye, 'ilk')
  })

  it('no reminders when nothing is missing', () => {
    assert.deepEqual(hatirlatmaPlani({ mukellefAdi: 'X', eksikBelgeler: [] }, simdi), [])
  })
})
