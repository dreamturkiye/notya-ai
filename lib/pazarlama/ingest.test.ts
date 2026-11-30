/**
 * PAZARLAMA ingest: batched upsert keeps every valid unique address.
 */
import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { SahteVeritabani } from '../security/testing/sahteSupabase'
import { ingestCalistir } from './ajanlar'
import { pazarlamaSayfaOku } from './depo'

const id = () => randomUUID()

describe('ingestCalistir', () => {
  let db: SahteVeritabani
  beforeEach(() => {
    db = new SahteVeritabani()
    db.ekle('pazarlama_sequences', { id: id(), slug: 'yuksek-7gun', ad: 'y', aktif: true })
    db.ekle('pazarlama_sequences', { id: id(), slug: 'standart-15gun', ad: 's', aktif: true })
  })

  it('upserts every valid unique row in a batch, including non-katilimci kitles', async () => {
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    const satirlar = [
      { email: 'a@ornek.tr', ad_soyad: 'A', kitle: 'katilimci' },
      { email: 'b@firma.com', ad_soyad: 'B', kitle: 'endustri', kurum_satiri: 'Firma A.Ş.' },
      { email: 'c@dernek.org', ad_soyad: 'C', kitle: 'rol_kutusu' },
      { email: '', kitle: 'elendi' },
      { email: 'a@ornek.tr', ad_soyad: 'A-dup' },
    ]
    const r = await ingestCalistir(sb, satirlar, 'Turk_Pediatri_Katilimci_Zengin.xlsx')
    assert.equal(r.alinan, 3)
    assert.equal(r.hatalar, 1)
    assert.equal(r.upsert, 3)
    const kisiler = db.tablo('pazarlama_contacts')
    assert.equal(kisiler.length, 3)
    assert.equal(kisiler.find((k) => k.email_norm === 'b@firma.com')?.kurum, 'Firma A.Ş.')
    assert.equal(kisiler.every((k) => k.source === 'Turk_Pediatri_Katilimci_Zengin.xlsx'), true)
  })

  it('pazarlamaSayfaOku returns every page (not the first 1000 only)', async () => {
    const sb = db.istemci() as unknown as import('@supabase/supabase-js').SupabaseClient
    for (let i = 0; i < 1005; i++) {
      db.ekle('pazarlama_contacts', {
        id: id(), email: `h${i}@ornek.tr`, email_norm: `h${i}@ornek.tr`,
        ad_soyad: `H ${i}`, status: 'cold', segment: 'zayif', intent_score: 0,
        data_quality_score: 20, sequence_step_index: 0,
      })
    }
    const rows = await pazarlamaSayfaOku<{ email_norm: string }>(sb, 'pazarlama_contacts', 'email_norm')
    assert.equal(rows.length, 1005)
  })
})
