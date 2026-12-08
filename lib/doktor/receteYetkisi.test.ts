import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { receteYoluAcikMi, assertReceteYetkili, RECETE_YETKI_YOK } from './receteYetkisi'
import { KLINIK_MUTTEFIK_SLUGS, KLINIK_HEKIM_SLUGS } from '@/lib/specialties/klinikDikey'

// OZELBRANS-RECETE-ROUTE-LOCK — the server lock behind the catalog hide PR #775 added.

describe('receteYoluAcikMi (pure)', () => {
  it('DENIES every müttefik (allied-health) slug', () => {
    for (const slug of KLINIK_MUTTEFIK_SLUGS) {
      assert.equal(receteYoluAcikMi(slug), false, `müttefik slug açık kalmış: ${slug}`)
    }
    // müttefik label aliases resolve to the same slug and must also be denied
    for (const etiket of ['Fizyoterapi', 'klinik psikoloji', 'psikoloji', 'beslenme ve diyet', 'odyoloji']) {
      assert.equal(receteYoluAcikMi(etiket), false, `müttefik etiket açık kalmış: ${etiket}`)
    }
  })

  it('ALLOWS every hekim-klinik Özel Branş slug', () => {
    for (const slug of KLINIK_HEKIM_SLUGS) {
      assert.equal(receteYoluAcikMi(slug), true, `hekim-klinik slug kapanmış: ${slug}`)
    }
  })

  it('ALLOWS the 30 medical branches and unmapped medical labels', () => {
    for (const brans of ['pediatri', 'kardiyoloji', 'dermatoloji', 'goz-hastaliklari', 'Kardiyoloji', 'İç Hastalıkları', 'unknown-brans']) {
      assert.equal(receteYoluAcikMi(brans), true, `tıp branşı kapanmış: ${brans}`)
    }
  })

  it('does NOT confuse fizik-tedavi (medical FTR) with fizyoterapi (müttefik)', () => {
    assert.equal(receteYoluAcikMi('fizik-tedavi'), true) // FTR hekimi reçete yazabilir
    assert.equal(receteYoluAcikMi('Fizik Tedavi'), true)
    assert.equal(receteYoluAcikMi('fizyoterapi'), false) // müttefik fizyoterapist yazamaz
  })

  it('fails open only for medical/unknown, never for a müttefik (null/empty → allowed)', () => {
    assert.equal(receteYoluAcikMi(null), true)
    assert.equal(receteYoluAcikMi(undefined), true)
    assert.equal(receteYoluAcikMi(''), true)
  })
})

// Minimal chainable stub of the one query assertReceteYetkili makes:
// sb.from('users').select('specialty').eq('id', doctorId).maybeSingle()
function sahteSupabase(specialty: string | null): any {
  return {
    from(table: string) {
      assert.equal(table, 'users')
      return {
        select() {
          return {
            eq() {
              return { async maybeSingle() { return { data: specialty === null ? null : { specialty }, error: null } } }
            },
          }
        },
      }
    },
  }
}

describe('assertReceteYetkili (server resolver)', () => {
  it('returns a 403 for every müttefik account', async () => {
    for (const slug of KLINIK_MUTTEFIK_SLUGS) {
      const res = await assertReceteYetkili(sahteSupabase(slug), 'doc-1')
      assert.ok(res, `müttefik için engel dönmedi: ${slug}`)
      assert.equal(res!.status, 403)
      const body = await res!.json()
      assert.equal(body.error, RECETE_YETKI_YOK)
      assert.equal(body.hata, RECETE_YETKI_YOK)
    }
  })

  it('returns null (allowed) for a medical / hekim-klinik account', async () => {
    for (const brans of ['pediatri', 'kardiyoloji', 'fizik-tedavi', 'sac-ekimi', 'klinik-dermatoloji', null]) {
      const res = await assertReceteYetkili(sahteSupabase(brans), 'doc-1')
      assert.equal(res, null, `tıp/hekim branşı engellendi: ${brans}`)
    }
  })
})

// Static wiring guard: every prescription-family handler must enforce the lock. If a future edit
// drops the guard from one of these routes, this test turns red (the same spirit as the
// hasta-izolasyon envanteri). Repo-root relative; routes resolved from this file's location.
describe('OZELBRANS-RECETE-ROUTE-LOCK is wired into every gated route', () => {
  const root = join(__dirname, '..', '..')
  const assertGecenler = [
    'app/api/doktor/araclar/erecete/route.ts',
    'app/api/doktor/araclar/ilac-interaksiyon/route.ts',
    'app/api/doktor/araclar/icd10/route.ts',
    'app/api/doktor/araclar/enabiz/route.ts',
    'app/api/doktor/araclar/enabiz/mbys/route.ts',
    'app/api/doktor/araclar/enabiz/mbys/bildir/route.ts',
    'app/api/doktor/araclar/sgk-rapor/route.ts',
    'app/api/doktor/araclar/sgk-rapor/pdf/route.ts',
    'app/api/doktor/medula/recete/route.ts',
    // Prescription-persistence writes (the "muayene-sonu reçete step"): GET read stays open.
    'app/api/doktor/ilaclar/route.ts',
    'app/api/doktor/ilaclar/[id]/route.ts',
    'app/api/doktor/ilaclar/doz-oner/route.ts',
  ]
  // The SGK-report family reuses the already-fetched branş via the pure decision.
  const receteYoluGecenler = [
    'app/api/doktor/araclar/cocuk-rapor/route.ts',
    'app/api/doktor/araclar/cozger-takip/route.ts',
    'app/api/doktor/araclar/cozger-takip/pdf/route.ts',
  ]

  for (const rota of assertGecenler) {
    it(`gates ${rota} via assertReceteYetkili`, () => {
      const src = readFileSync(join(root, rota), 'utf8')
      assert.ok(src.includes('assertReceteYetkili'), `${rota} assertReceteYetkili çağırmıyor`)
    })
  }

  for (const rota of receteYoluGecenler) {
    it(`gates ${rota} via receteYoluAcikMi`, () => {
      const src = readFileSync(join(root, rota), 'utf8')
      assert.ok(src.includes('receteYoluAcikMi'), `${rota} receteYoluAcikMi çağırmıyor`)
    })
  }
})
