import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { maliEylemOnayla, maliEylemVazgec, maliSuresiDolduMu } from './onayla'

/** Minimal chainable fake — yalnız bu testlerin kullandığı sorgu yollarını destekler. */
function fakeSb(rows: Record<string, Record<string, unknown>[]>) {
  const yazim: { table: string; patch: Record<string, unknown>; filtre: [string, unknown][] }[] = []
  const sb = {
    yazim,
    from(table: string) {
      const filtre: [string, unknown][] = []
      let patch: Record<string, unknown> | null = null
      const esle = (row: Record<string, unknown>) => filtre.every(([c, v]) => row[c] === v)
      const b = {
        select() { return b },
        update(p: Record<string, unknown>) { patch = p; return b },
        insert() { return b },
        eq(c: string, v: unknown) { filtre.push([c, v]); return b },
        is(c: string, v: unknown) { filtre.push([c, v]); return b },
        order() { return b },
        limit() { return b },
        async maybeSingle() { return { data: (rows[table] || []).find(esle) ?? null, error: null } },
        async single() { const r = (rows[table] || []).find(esle); return { data: r ?? null, error: r ? null : { message: 'yok' } } },
        then(res: (v: { data: unknown[] }) => void) {
          // terminal for update(...).eq(...).select(...)
          const hedef = (rows[table] || []).filter(esle)
          if (patch) { yazim.push({ table, patch, filtre: [...filtre] }); for (const r of hedef) Object.assign(r, patch) }
          res({ data: hedef.map((r) => ({ id: r.id })) })
        },
      }
      return b
    },
  }
  return sb
}

describe('MALI-DERYA-EYLEM-01 müşavir/mükellef izolasyonu (onayla)', () => {
  const simdi = new Date().toISOString()
  function kurulum() {
    return {
      mali_eylem_onerileri: [
        { id: 'o1', musavir_id: 'A', musteri_id: 'm1', eylem_anahtar: 'musteri_bilgi_guncelle', veri: { telefon: '5551112233' }, durum: 'taslak', created_at: simdi, kademe: 'T2' },
      ],
      mali_musteriler: [{ id: 'm1', musavir_id: 'A', sirket_adi: 'A Ltd', vergi_no: null, sirket_turu: 'sahis', is_active: true }],
      mali_eylem_kayitlari: [],
    }
  }

  it('başka müşavir (B) A’nın taslağını onaylayamaz → 404, hiçbir şey yazılmaz', async () => {
    const rows = kurulum()
    const sb = fakeSb(rows)
    const r = await maliEylemOnayla({ supabase: sb as never, musavirId: 'B', oneriId: 'o1' })
    assert.equal(r.ok, false)
    if (!r.ok) assert.equal(r.durum, 404)
    // taslak hâlâ taslak — B kilitleyemedi
    assert.equal(rows.mali_eylem_onerileri[0].durum, 'taslak')
    assert.equal(rows.mali_eylem_kayitlari.length, 0)
  })

  it('başka müşavir (B) A’nın taslağından vazgeçemez', async () => {
    const rows = kurulum()
    const sb = fakeSb(rows)
    const ok = await maliEylemVazgec(sb as never, 'B', 'o1')
    assert.equal(ok, false)
    assert.equal(rows.mali_eylem_onerileri[0].durum, 'taslak')
  })

  it('24 saat geçmiş öneri süresi_doldu sayılır', () => {
    const eski = new Date(Date.now() - 25 * 3600e3).toISOString()
    assert.equal(maliSuresiDolduMu({ created_at: eski }), true)
    assert.equal(maliSuresiDolduMu({ created_at: new Date().toISOString() }), false)
  })
})
