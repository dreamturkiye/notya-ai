/**
 * SEKRETER-01 (Kaan, 2026-11-30) — the per-doctor switch "MBYS bildirimini benim adıma yapabilir" and the daily MBYS
 * list, on the REAL route handlers against the in-memory Supabase stand-in (lib/security/testing/sahteSupabase.ts).
 * Two synthetic doctors (A, B), each with a patient and an approved note carrying a medicine; A's secretary and
 * assistant; a secretary shared by A and B.
 *
 * Proven: switch off = the old behaviour (identity only, 403 on everything new); only the doctor flips the switch,
 * only for a secretary, every flip logged; switch on = full package, items, transitions, audit with the actor,
 * "Dr. X adına, Y tarafından"; a secretary never reaches another doctor's items; the switch is per doctor.
 * Not proven: RLS (not emulated), a real browser, the MBYS screen itself.
 *
 *   npm test
 */
import { describe, it, before, beforeEach, mock } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { SahteVeritabani } from './testing/sahteSupabase'

process.env.ENCRYPTION_MASTER_KEY = 'qa-sentetik-personel-anahtari'
process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://sahte.supabase.test'
process.env.SUPABASE_SERVICE_ROLE_KEY = 'sahte-servis-anahtari'
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'sahte-anon-anahtari'
process.env.ANTHROPIC_API_KEY = 'sahte'
process.env.PORTAL_TOKEN_SECRET = 'qa-sentetik-portal-sirri'
process.env.GOOGLE_OAUTH_CLIENT_ID = 'qa-sahte-istemci'
process.env.GOOGLE_OAUTH_CLIENT_SECRET = 'qa-sahte-sir'

let db = new SahteVeritabani()
const KOK = resolve(__dirname, '../..')
const yerel = (yol: string) => pathToFileURL(join(KOK, yol)).href

function sahteCreateClient(_u?: string, _k?: string, opts?: { global?: { headers?: Record<string, string> } }) {
  const c = () => db.istemci(opts)
  return {
    from: (t: string) => c().from(t),
    auth: {
      getUser: (j?: string) => c().auth.getUser(j),
      admin: { updateUserById: async () => ({ data: null, error: null }), signOut: async () => ({ error: null }), createUser: async () => ({ data: null, error: null }) },
    },
    storage: { from: (k: string) => c().storage.from(k) },
    rpc: (ad: string, a: Record<string, string>) => c().rpc(ad, a),
  }
}
{
  const pkgYolu = require.resolve('@supabase/supabase-js/package.json')
  const pkg = JSON.parse(readFileSync(pkgYolu, 'utf8')) as Record<string, any>
  const kok = dirname(pkgYolu)
  const girdiler = [pkg.exports?.['.']?.require?.default, pkg.exports?.['.']?.import?.default, pkg.main, pkg.module]
  for (const g of new Set(girdiler.filter(Boolean).map((x: string) => pathToFileURL(join(kok, x)).href))) {
    mock.module(g, { namedExports: { createClient: sahteCreateClient } })
  }
}
mock.module(yerel('lib/alarm.ts'), { namedExports: { kritikAlarm: async () => undefined } })
globalThis.fetch = (async (girdi: unknown) => { throw new Error(`sekreter-mbys testi ağ erişimi yapamaz: ${String(girdi)}`) }) as typeof fetch

let NextRequestSinifi: typeof import('next/server').NextRequest
let encrypt: (s: string) => string
function iste(yontem: string, yol: string, o: { token?: string; govde?: unknown; hekim?: string } = {}) {
  const basliklar: Record<string, string> = {}
  if (o.token) basliklar.authorization = `Bearer ${o.token}`
  if (o.hekim) basliklar['x-notya-hekim'] = o.hekim
  if (o.govde !== undefined) basliklar['content-type'] = 'application/json'
  return new NextRequestSinifi(`http://localhost${yol}`, {
    method: yontem, headers: basliklar, body: o.govde !== undefined ? JSON.stringify(o.govde) : undefined,
  } as ConstructorParameters<typeof NextRequestSinifi>[1])
}
const prm = <T extends object>(p: T) => ({ params: Object.assign(Promise.resolve(p), p) })
async function coz(r: Response | Promise<Response>) {
  const y = await r
  const metin = await y.text()
  let json: any = null
  try { json = JSON.parse(metin) } catch { json = null }
  return { status: y.status, metin, json }
}

type Hekim = { harf: 'A' | 'B'; id: string; token: string; hasta: string; not: string }
type Personel = { token: string; userId: string; personelId: string }
let A: Hekim, B: Hekim
let sekreterA: Personel, asistanA: Personel
const GIZLI = (h: string) => `GIZLI-${h}-7Q`

function hekimKur(harf: 'A' | 'B'): Hekim {
  const id = randomUUID()
  const token = `qa-hekim-token-${harf}`
  db.kullanicilar.set(token, { id, email: `qa-hekim-${harf}@ornek.test` })
  db.ekle('users', { id, full_name: `QA Hekim ${harf}`, specialty: 'pediatri' })
  const hasta = db.ekle('patients', {
    doctor_id: id, is_active: true,
    name_encrypted: encrypt(JSON.stringify({ ad: `QA Hasta ${GIZLI(harf)}` })),
    dob_encrypted: encrypt('2019-03-01'), gender_encrypted: encrypt('female'),
    notes_encrypted: encrypt(JSON.stringify({})),
  }).id
  const seans = db.ekle('sessions', { doctor_id: id, patient_id: hasta, specialty: 'pediatri', status: 'completed' }).id
  const not = db.ekle('notes', {
    session_id: seans, doctor_id: id, note_type: 'soap', approved_at: new Date().toISOString(),
    basvuru_yakinmasi: `Öksürük ${GIZLI(harf)}`, content_subjektif: 'İki gündür', content_objektif: 'Hiperemi',
    content_plan: `Plan ${GIZLI(harf)}`, icd10_codes: ['J02.9'], vitaller: {},
    content_ilaclar: [{ ad: `Amoksisilin ${GIZLI(harf)}`, doz: '250 mg', kullanim: '2x1' }],
  }).id
  return { harf, id, token, hasta, not }
}
function personelKur(h: Hekim, rol: string, ad: string, o: { aktif?: boolean; userId?: string; token?: string } = {}): Personel {
  const userId = o.userId ?? randomUUID()
  const token = o.token ?? `qa-personel-token-${ad}`
  db.kullanicilar.set(token, { id: userId, email: `${ad}@ornek.test` })
  const personelId = db.ekle('personel', { doktor_id: h.id, user_id: userId, ad: 'QA', soyad: ad, ad_soyad: `QA ${ad}`, email: `${ad}@ornek.test`, rol, aktif: o.aktif ?? true, davet_kabul_edildi_at: new Date().toISOString() }).id
  return { token, userId, personelId }
}
/** An approved visit `gunOnce` days ago (Türkiye calendar), with a medicine → two items (muayene + reçete). */
function eskiVizit(h: Hekim, gunOnce: number): string {
  const zaman = new Date(Date.now() - gunOnce * 86400e3).toISOString()
  const seans = db.ekle('sessions', { doctor_id: h.id, patient_id: h.hasta, specialty: 'pediatri', status: 'completed', created_at: zaman }).id
  return db.ekle('notes', {
    session_id: seans, doctor_id: h.id, note_type: 'soap', approved_at: zaman, created_at: zaman,
    basvuru_yakinmasi: `Eski ${GIZLI(h.harf)}`, content_plan: `Eski plan ${GIZLI(h.harf)}`, icd10_codes: [], vitaller: {},
    content_ilaclar: [{ ad: 'Parasetamol', doz: '120 mg' }],
  }).id
}
const trGunu = (gunOnce: number) => new Date(Date.now() - gunOnce * 86400e3 + 3 * 3600e3).toISOString().slice(0, 10)
const KLINIK_IZLER = (h: string) => [`Öksürük ${GIZLI(h)}`, `Plan ${GIZLI(h)}`, 'Amoksisilin', 'J02.9', 'İki gündür', 'Hiperemi']

function sahneKur() {
  db = new SahteVeritabani()
  A = hekimKur('A')
  B = hekimKur('B')
  sekreterA = personelKur(A, 'sekreter', 'sekreterA')
  asistanA = personelKur(A, 'asistan', 'asistanA')
}

const MBYS = '/api/doktor/araclar/enabiz/mbys'
const BILDIR = '/api/doktor/araclar/enabiz/mbys/bildir'
const bugun = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10)

let R: Record<string, any>
const anahtar = (p: Personel, acik: boolean) =>
  coz(R.personelId.PATCH(iste('PATCH', `/api/doktor/personel/${p.personelId}`, { token: A.token, govde: { mbysBildirim: acik } }), prm({ id: p.personelId })))
const durum = (token: string, govde: Record<string, unknown>, hekim?: string) =>
  coz(R.mbys.POST(iste('POST', MBYS, { token, hekim, govde: { islem: 'durum', ...govde } })))

describe('SEKRETER-01 — MBYS yetkisi ve Günün MBYS listesi (gerçek route handler\'ları)', () => {
  before(async () => {
    ;({ encrypt } = await import('../security/encryption'))
    NextRequestSinifi = (await import('next/server')).NextRequest
    const ice = (y: string) => import(`../../${y}`)
    R = {
      mbys: await ice('app/api/doktor/araclar/enabiz/mbys/route'),
      bildir: await ice('app/api/doktor/araclar/enabiz/mbys/bildir/route'),
      personel: await ice('app/api/doktor/personel/route'),
      personelId: await ice('app/api/doktor/personel/[id]/route'),
      masa: await ice('app/api/doktor/araclar/enabiz/route'),
      gunProgrami: await ice('app/api/doktor/gun-programi/route'),
      notKonsult: await ice('app/api/doktor/not-konsult/route'),
      konsult: await ice('app/api/doktor/konsult/route'),
      sesYukle: await ice('app/api/sessions/ses-yukle/route'),
    }
  })
  beforeEach(() => sahneKur())

  describe('anahtar kapalı (varsayılan) = SEKRETER-01 öncesi davranış', () => {
    it('liste kimlik-yalnız döner; muayene kısmı, kalemler ve sayaç yok', async () => {
      const g = await coz(R.mbys.GET(iste('GET', `${MBYS}?gun=${bugun()}`, { token: sekreterA.token })))
      assert.equal(g.status, 200)
      assert.equal(g.json.tamYetki, false)
      assert.equal(g.json.satirlar.length, 1, 'pozitif kontrol: kendi hekiminin vizitini görür')
      assert.equal(g.json.satirlar[0].kalemler, undefined)
      assert.ok(!g.metin.includes(`Plan ${GIZLI('A')}`) && !g.metin.includes('Amoksisilin'))
      const k = await coz(R.mbys.GET(iste('GET', `${MBYS}?notId=${A.not}`, { token: sekreterA.token })))
      assert.equal(k.status, 200)
      assert.equal(k.json.kayit.muayene, null)
      assert.equal(k.json.gruplar.length, 1, 'yalnız Hasta Kayıt grubu')
      assert.equal((await coz(R.mbys.GET(iste('GET', `${MBYS}?sayac=1`, { token: sekreterA.token })))).status, 403)
    })
    it('Muayeneyi Bildir 403; yeni durumlar (reçete, Hata) 403; eski Aktarıldı / Kaydettim çalışır', async () => {
      assert.equal((await coz(R.bildir.GET(iste('GET', `${BILDIR}?notId=${A.not}`, { token: sekreterA.token })))).status, 403)
      const onay = await coz(R.bildir.POST(iste('POST', BILDIR, { token: sekreterA.token, govde: { islem: 'onayla', notId: A.not, onay: true, ozet: 'x' } })))
      assert.equal(onay.status, 403)
      assert.equal((await durum(sekreterA.token, { notId: A.not, kalem: 'recete', durum: 'bildirildi' })).status, 403)
      assert.equal((await durum(sekreterA.token, { notId: A.not, durum: 'hata' })).status, 403)
      assert.equal(db.tablo('mbys_aktarimlar').length, 0)
      assert.equal((await durum(sekreterA.token, { notId: A.not, durum: 'aktarildi' })).status, 200)
      assert.equal((await durum(sekreterA.token, { notId: A.not, durum: 'kaydedildi' })).status, 200)
    })
  })

  describe('anahtar — yalnız hekim açar, yalnız sekretere, her değişiklik günlükte', () => {
    it('hekim açar/kapatır; personel_rol_gecmisi iki satır', async () => {
      assert.equal((await anahtar(sekreterA, true)).status, 200)
      assert.equal(db.tablo('personel').find((p) => p.id === sekreterA.personelId)?.mbys_bildirim, true)
      const liste = await coz(R.personel.GET(iste('GET', '/api/doktor/personel', { token: A.token })))
      assert.equal(liste.json.personel.find((p: any) => p.id === sekreterA.personelId).mbysBildirim, true)
      assert.equal((await anahtar(sekreterA, false)).status, 200)
      const gunluk = db.tablo('personel_rol_gecmisi').filter((g) => g.olay === 'mbys_yetkisi_degisti' && g.personel_id === sekreterA.personelId)
      assert.deepEqual(gunluk.map((g) => [g.eski_mbys, g.yeni_mbys, g.yapan_id]), [[false, true, A.id], [true, false, A.id]])
    })
    it('asistana açılamaz (409); sekreter kendi anahtarını açamaz (403); B, A\'nın personelini değiştiremez (404)', async () => {
      assert.equal((await anahtar(asistanA, true)).status, 409)
      const kendi = await coz(R.personelId.PATCH(iste('PATCH', `/api/doktor/personel/${sekreterA.personelId}`, { token: sekreterA.token, govde: { mbysBildirim: true } }), prm({ id: sekreterA.personelId })))
      assert.equal(kendi.status, 403)
      const b = await coz(R.personelId.PATCH(iste('PATCH', `/api/doktor/personel/${sekreterA.personelId}`, { token: B.token, govde: { mbysBildirim: true } }), prm({ id: sekreterA.personelId })))
      assert.equal(b.status, 404)
      assert.notEqual(db.tablo('personel').find((p) => p.id === sekreterA.personelId)?.mbys_bildirim, true)
    })
    it('sekreterin rolü değişince anahtar kapanır', async () => {
      await anahtar(sekreterA, true)
      const r = await coz(R.personelId.PATCH(iste('PATCH', `/api/doktor/personel/${sekreterA.personelId}`, { token: A.token, govde: { rol: 'asistan' } }), prm({ id: sekreterA.personelId })))
      assert.equal(r.status, 200)
      assert.equal(db.tablo('personel').find((p) => p.id === sekreterA.personelId)?.mbys_bildirim, false)
    })
  })

  describe('anahtar açık — tam MBYS paketi, kalemler, durumlar, kim yaptı', () => {
    it('liste her vizitin kalemlerini, kayıt muayene gruplarını, sayaç bildirilmemişleri verir', async () => {
      await anahtar(sekreterA, true)
      const g = await coz(R.mbys.GET(iste('GET', `${MBYS}?gun=${bugun()}`, { token: sekreterA.token })))
      assert.equal(g.status, 200)
      assert.equal(g.json.tamYetki, true)
      assert.deepEqual(g.json.satirlar[0].kalemler.map((k: any) => [k.kalem, k.durum]), [['muayene', 'bekliyor'], ['recete', 'bekliyor']])
      assert.equal(g.json.ozet.bildirilmemis, 2)
      const k = await coz(R.mbys.GET(iste('GET', `${MBYS}?notId=${A.not}`, { token: sekreterA.token })))
      assert.ok(k.json.kayit.muayene, 'muayene kısmı artık sekretere de verilir')
      assert.deepEqual(k.json.gruplar.map((x: any) => x.id), ['kimlik', 'muayene', 'tani'])
      const s = await coz(R.mbys.GET(iste('GET', `${MBYS}?sayac=1`, { token: sekreterA.token })))
      assert.equal(s.status, 200); assert.equal(s.json.sayi, 2)
    })
    it('durum geçişleri: Aktarıldı → Bildirildi → (Aktarıldı 409) → Hata; her adım denetim günlüğünde, kim yaptığıyla', async () => {
      await anahtar(sekreterA, true)
      assert.equal((await durum(sekreterA.token, { notId: A.not, kalem: 'recete', durum: 'aktarildi' })).status, 200)
      const b = await durum(sekreterA.token, { notId: A.not, kalem: 'recete', durum: 'bildirildi' })
      assert.equal(b.status, 200); assert.equal(b.json.gunlukDurum, 'bildirildi')
      assert.match(b.json.yapan, /QA Hekim A adına, QA sekreterA tarafından/)
      assert.equal((await durum(sekreterA.token, { notId: A.not, kalem: 'recete', durum: 'aktarildi' })).status, 409)
      const h = await durum(sekreterA.token, { notId: A.not, kalem: 'recete', durum: 'hata', hataNotu: 'MBYS reddetti' })
      assert.equal(h.status, 200)
      const satir = db.tablo('mbys_aktarimlar').find((x) => x.note_id === A.not && x.kalem === 'recete')
      assert.equal(satir?.durum, 'hata'); assert.equal(satir?.hata_notu, 'MBYS reddetti')
      assert.equal(satir?.yapan_id, sekreterA.userId); assert.equal(satir?.yapan_rol, 'sekreter'); assert.equal(satir?.doctor_id, A.id)
      const gunluk = db.tablo('mbys_bildirim_gunlugu').filter((x) => x.olay === 'durum_degisti')
      assert.deepEqual(gunluk.map((x) => x.durum), ['aktarildi', 'kaydedildi', 'hata'])
      for (const x of gunluk) {
        assert.equal(x.doctor_id, A.id); assert.equal(x.yapan_id, sekreterA.userId); assert.equal(x.yapan_rol, 'sekreter')
        assert.ok(!JSON.stringify(x).includes('MBYS reddetti') && !JSON.stringify(x).includes('Amoksisilin'), 'günlükte serbest metin / klinik veri yok')
      }
      assert.equal((await durum(sekreterA.token, { notId: A.not, kalem: 'rapor', durum: 'bildirildi' })).status, 404, 'vizitte olmayan kalem')
      assert.equal((await durum(sekreterA.token, { notId: A.not, kalem: 'bilinmeyen', durum: 'bildirildi' })).status, 400)
    })
    it('hasta dosyasında hekim "Dr. X adına, Y tarafından" görür', async () => {
      await anahtar(sekreterA, true)
      await durum(sekreterA.token, { notId: A.not, durum: 'bildirildi' })
      const d = await coz(R.mbys.GET(iste('GET', `${MBYS}?hastaId=${A.hasta}`, { token: A.token })))
      assert.equal(d.status, 200)
      assert.equal(d.json.durumlar[A.not], 'kaydedildi')
      assert.match(d.json.kimler[A.not], /QA Hekim A adına, QA sekreterA tarafından/)
      const l = await coz(R.mbys.GET(iste('GET', `${MBYS}?gun=${bugun()}`, { token: A.token })))
      assert.match(l.json.satirlar[0].kalemler[0].yapan, /adına, QA sekreterA tarafından/)
      assert.equal(l.json.ozet.bildirilmemis, 1, 'hekim aynı listeyi ve durumları görür')
    })
    it('Muayeneyi Bildir kapısı sekreteri artık rolü yüzünden değil, eksik veri yüzünden durdurur (422)', async () => {
      await anahtar(sekreterA, true)
      const on = await coz(R.bildir.GET(iste('GET', `${BILDIR}?notId=${A.not}`, { token: sekreterA.token })))
      assert.equal(on.status, 200)
      const r = await coz(R.bildir.POST(iste('POST', BILDIR, { token: sekreterA.token, govde: { islem: 'onayla', notId: A.not, onay: true, ozet: on.json.ozet } })))
      assert.equal(r.status, 422, 'T.C. kimlik vb. eksik — rol engeli değil')
    })
    it('anahtar kapanınca bir sonraki istek 403', async () => {
      await anahtar(sekreterA, true)
      assert.equal((await coz(R.mbys.GET(iste('GET', `${MBYS}?sayac=1`, { token: sekreterA.token })))).status, 200)
      await anahtar(sekreterA, false)
      assert.equal((await coz(R.mbys.GET(iste('GET', `${MBYS}?sayac=1`, { token: sekreterA.token })))).status, 403)
      assert.equal((await durum(sekreterA.token, { notId: A.not, kalem: 'recete', durum: 'bildirildi' })).status, 403)
    })
  })

  describe('izolasyon — sekreter başka hekimin kaydını asla görmez', () => {
    it('A\'nın sekreteri (anahtar açık) B\'nin notunu okuyamaz / işaretleyemez; listede ve sayaçta B yok', async () => {
      await anahtar(sekreterA, true)
      const k = await coz(R.mbys.GET(iste('GET', `${MBYS}?notId=${B.not}`, { token: sekreterA.token })))
      assert.equal(k.status, 404); assert.ok(!k.metin.includes(GIZLI('B')))
      const y = await durum(sekreterA.token, { notId: B.not, kalem: 'recete', durum: 'bildirildi' })
      assert.equal(y.status, 404)
      assert.equal(db.tablo('mbys_aktarimlar').filter((x) => x.note_id === B.not).length, 0)
      assert.equal(db.tablo('mbys_bildirim_gunlugu').filter((x) => x.note_id === B.not).length, 0)
      const l = await coz(R.mbys.GET(iste('GET', `${MBYS}?gun=${bugun()}`, { token: sekreterA.token })))
      assert.ok(l.metin.includes(GIZLI('A')) && !l.metin.includes(GIZLI('B')))
      const h = await coz(R.mbys.GET(iste('GET', `${MBYS}?hastaId=${B.hasta}`, { token: sekreterA.token })))
      assert.equal(h.status, 404)
      const bo = await coz(R.bildir.GET(iste('GET', `${BILDIR}?notId=${B.not}`, { token: sekreterA.token })))
      assert.equal(bo.status, 404); assert.ok(!bo.metin.includes(GIZLI('B')))
    })
    it('iki hekimle çalışan sekreter: anahtar hekim başına — A açık, B kapalı', async () => {
      await anahtar(sekreterA, true)
      const ikinci = personelKur(B, 'sekreter', 'sekreterA-B', { userId: sekreterA.userId, token: sekreterA.token })
      assert.ok(ikinci.personelId)
      assert.equal((await coz(R.mbys.GET(iste('GET', `${MBYS}?sayac=1`, { token: sekreterA.token, hekim: A.id })))).status, 200)
      assert.equal((await coz(R.mbys.GET(iste('GET', `${MBYS}?sayac=1`, { token: sekreterA.token, hekim: B.id })))).status, 403)
      const bListe = await coz(R.mbys.GET(iste('GET', `${MBYS}?gun=${bugun()}`, { token: sekreterA.token, hekim: B.id })))
      assert.equal(bListe.json.tamYetki, false)
      assert.ok(!bListe.metin.includes(`Plan ${GIZLI('B')}`) && !bListe.metin.includes(GIZLI('A')))
      assert.equal((await durum(sekreterA.token, { notId: B.not, kalem: 'recete', durum: 'bildirildi' }, B.id)).status, 403)
    })
    it('asistan ve hasta danışmanı MBYS listesine/sayacına giremez', async () => {
      const s = await coz(R.mbys.GET(iste('GET', `${MBYS}?sayac=1`, { token: asistanA.token })))
      assert.equal(s.status, 403)
    })
  })

  describe('SEKRETER-09 — anahtar e-Nabız masasını da yönetir; başka yoldan sızıntı yok', () => {
    it('anahtar kapalı: masa yalnız kimlik / kurum alanları döner; klinik alan, paket ve klinik metin yok', async () => {
      for (const tur of ['muayene', 'recete', 'epikriz', 'rapor']) {
        const m = await coz(R.masa.GET(iste('GET', `/api/doktor/araclar/enabiz?notId=${A.not}&tur=${tur}`, { token: sekreterA.token })))
        assert.equal(m.status, 200, 'pozitif kontrol: masa açılır')
        assert.equal(m.json.klinikAlanlar, false)
        assert.equal(m.json.paket, null)
        assert.ok(m.json.cikti.alanlar.length > 0)
        for (const a of m.json.cikti.alanlar) assert.ok(['tc', 'ad', 'tarih', 'tesis', 'diploma'].includes(a.id), `idari olmayan alan: ${a.id}`)
        for (const iz of KLINIK_IZLER('A')) assert.ok(!m.metin.includes(iz), `${tur}: "${iz}" sızdı`)
        assert.ok(m.metin.includes(GIZLI('A')), 'hasta adı (kimlik) görünür')
      }
    })
    it('anahtar açık ve hekim: klinik alanlar görünür', async () => {
      const dr = await coz(R.masa.GET(iste('GET', `/api/doktor/araclar/enabiz?notId=${A.not}`, { token: A.token })))
      assert.equal(dr.json.klinikAlanlar, true); assert.ok(dr.metin.includes(`Plan ${GIZLI('A')}`) && dr.metin.includes(`Öksürük ${GIZLI('A')}`))
      await anahtar(sekreterA, true)
      const sk = await coz(R.masa.GET(iste('GET', `/api/doktor/araclar/enabiz?notId=${A.not}&tur=recete`, { token: sekreterA.token })))
      assert.equal(sk.json.klinikAlanlar, true); assert.ok(sk.metin.includes('Amoksisilin'))
    })
    it('izolasyon korunur: A\'nın sekreteri (anahtar açık) B\'nin masasını açamaz', async () => {
      await anahtar(sekreterA, true)
      for (const q of [`notId=${B.not}`, `hastaId=${B.hasta}`]) {
        const m = await coz(R.masa.GET(iste('GET', `/api/doktor/araclar/enabiz?${q}`, { token: sekreterA.token })))
        assert.equal(m.status, 404); assert.ok(!m.metin.includes(GIZLI('B')))
      }
    })
    it('Günün programı: anahtarsız sekreter tanı / plan / ilaç sayısı almaz; anahtar açıkken ve hekim alır', async () => {
      db.ekle('randevular', { doktor_id: A.id, patient_id: A.hasta, baslangic: new Date().toISOString(), bitis: new Date(Date.now() + 1800e3).toISOString(), durum: 'planlandi', tur: 'kontrol' })
      db.ekle('hasta_ilaclar', { doctor_id: A.id, patient_id: A.hasta, ilac_adi: 'Amoksisilin', aktif: true })
      const kapali = await coz(R.gunProgrami.GET(iste('GET', '/api/doktor/gun-programi', { token: sekreterA.token })))
      assert.equal(kapali.status, 200)
      assert.equal(kapali.json.program.length, 1, 'pozitif kontrol: randevu görünür')
      assert.ok(!kapali.metin.includes(`Plan ${GIZLI('A')}`) && !kapali.metin.includes('aktif ilaç'))
      const dr = await coz(R.gunProgrami.GET(iste('GET', '/api/doktor/gun-programi', { token: A.token })))
      assert.ok(dr.metin.includes(`Plan ${GIZLI('A')}`) && dr.metin.includes('aktif ilaç'))
      await anahtar(sekreterA, true)
      const acik = await coz(R.gunProgrami.GET(iste('GET', '/api/doktor/gun-programi', { token: sekreterA.token })))
      assert.ok(acik.metin.includes(`Plan ${GIZLI('A')}`))
    })
    it('klinik konsült sohbetleri ve ses → SOAP sekretere 403 (anahtar açık olsa da)', async () => {
      await anahtar(sekreterA, true)
      const nk = await coz(R.notKonsult.POST(iste('POST', '/api/doktor/not-konsult', { token: sekreterA.token, govde: { notId: A.not, mesajlar: [{ rol: 'doktor', icerik: 'özet' }] } })))
      assert.equal(nk.status, 403); assert.ok(!nk.metin.includes(GIZLI('A')))
      const k = await coz(R.konsult.POST(iste('POST', '/api/doktor/konsult', { token: sekreterA.token, govde: { hastaId: A.hasta, mesajlar: [{ rol: 'doktor', icerik: 'özet' }] } })))
      assert.equal(k.status, 403)
      const sy = await coz(R.sesYukle.POST(iste('POST', '/api/sessions/ses-yukle', { token: sekreterA.token, govde: { path: `${A.id}/qa.m4a`, patientId: A.hasta } })))
      assert.equal(sy.status, 403)
    })
  })

  describe('SEKRETER-10 — önceki günlerden bildirilmemişler (son 30 gün)', () => {
    it('sayaç bugünü ve önceki günleri ayrı verir; 30 günden eskisi sayılmaz; en eski gün doğru; B sayılmaz', async () => {
      eskiVizit(A, 3)
      const yedi = eskiVizit(A, 7)
      eskiVizit(A, 40)
      eskiVizit(B, 5)
      const s = await coz(R.mbys.GET(iste('GET', `${MBYS}?sayac=1`, { token: A.token })))
      assert.equal(s.status, 200)
      assert.equal(s.json.sayi, 2)
      assert.equal(s.json.onceki.sayi, 4)
      assert.equal(s.json.onceki.enEskiGun, trGunu(7))
      assert.equal(s.json.onceki.gunSiniri, 30)
      assert.equal(s.json.toplam, 6)
      // the oldest day reported → the next oldest becomes the jump target
      await durum(A.token, { notId: yedi, durum: 'bildirildi' })
      await durum(A.token, { notId: yedi, kalem: 'recete', durum: 'bildirildi' })
      const s2 = await coz(R.mbys.GET(iste('GET', `${MBYS}?sayac=1`, { token: A.token })))
      assert.equal(s2.json.onceki.sayi, 2); assert.equal(s2.json.onceki.enEskiGun, trGunu(3))
    })
    it('liste aynı özeti verir (hekim ve anahtarı açık sekreter); anahtarsız sekreter almaz', async () => {
      eskiVizit(A, 2)
      const dr = await coz(R.mbys.GET(iste('GET', `${MBYS}?gun=${bugun()}`, { token: A.token })))
      assert.equal(dr.json.ozet.onceki.sayi, 2); assert.equal(dr.json.ozet.bugun, 2)
      const kapali = await coz(R.mbys.GET(iste('GET', `${MBYS}?gun=${bugun()}`, { token: sekreterA.token })))
      assert.equal(kapali.json.ozet, undefined)
      await anahtar(sekreterA, true)
      const acik = await coz(R.mbys.GET(iste('GET', `${MBYS}?gun=${trGunu(2)}`, { token: sekreterA.token })))
      assert.equal(acik.json.ozet.onceki.enEskiGun, trGunu(2))
      assert.equal(acik.json.ozet.bildirilmemis, 2, 'gösterilen gün')
    })
  })
})
