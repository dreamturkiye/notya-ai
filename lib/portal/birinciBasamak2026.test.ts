/**
 * Portal branş packages re-checked against T.C. SB *Birinci Basamağa Yönelik Tanı ve Tedavi Rehberleri 2026* (HSGM, Yayın No
 * 1395, ISBN 978-625-93191-2-4) and the HSGM *Kritik Doğuştan Kalp Hastalıkları Tarama Programı Rehberi* (26.11.2026).
 * Turkish text wins over the international source the template rested on. Page numbers are the printed ones.
 * Source rows: docs/kaynak/TIBBI-BRANS-PAKETI-ARASTIRMA.md § SB Birinci Basamak 2026 + KKKH 2026.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DOZ_DESENI, hastaPaketiCoz, kayitDegerlendir, paketModulu, pencereDegerlendir, type PaketIcerik } from './bransPaketi'
import { SahteVeritabani } from '@/lib/security/testing/sahteSupabase'
import { encrypt } from '@/lib/security/encryption'
import { kayitEkle, hekimPaketOzeti } from './bransPaketiSunucu'

process.env.ENCRYPTION_MASTER_KEY = process.env.ENCRYPTION_MASTER_KEY || 'qa-sentetik-birinci-basamak-anahtari'
import { belgeBul, turkKaynakYigini } from '@/lib/kaynaklar/protokolKutuphanesi'

const v = (kod: string) => paketModulu(kod)!.varsayilan
const ilk = (kod: string, veri: Record<string, unknown>) => kayitDegerlendir(v(kod), veri)[0]
const flag = (kod: string, id: string) => v(kod).bayraklar!.find((b) => b.id === id)!
const alan = (kod: string, id: string) => v(kod).alanlar!.find((a) => a.id === id)!

describe('registry: both HSGM 2026 guides are confirmed SB entries', () => {
  it('Birinci Basamak 2026 — edition from the imprint, official HSGM page watched, branşlar it serves (KD since the KD pass)', () => {
    const b = belgeBul('sb-birinci-basamak-tani-tedavi-2026')!
    assert.equal(b.durum, 'guncel')
    assert.equal(b.yayinciKodu, 'SB-HSGM')
    assert.equal(b.yil, 2026)
    assert.equal(b.yayinNo, 1395)
    assert.equal(b.isbn, '978-625-93191-2-4')
    assert.equal(b.surum, '1. Baskı (Ankara, 2026)')
    assert.deepEqual(b.takipUrl, ['https://hsgm.saglik.gov.tr/tr/ah-egitim-izleme-db.html'])
    for (const br of ['aile-hekimligi', 'dahiliye', 'pediatri', 'kardiyoloji', 'endokrinoloji', 'gogus-hastaliklari', 'noroloji', 'nefroloji', 'gastroenteroloji'] as const) assert.ok(b.branslar.includes(br), br)
    assert.ok(b.branslar.includes('kadin-hastaliklari-dogum'), 'KD chapters compared 2026-11-28 (BIRINCI-BASAMAK-2026 KD part)')
    for (const [id, sayfa] of [['genital-semptomlar', 82], ['vajinal-kanama', 88], ['cybh', 591], ['pms', 601], ['dismenore', 607], ['menopoz', 613], ['auk', 619], ['gebelik-yakinmalari', 625], ['obstetrik-aciller', 637], ['prekonsepsiyonel', 931], ['kontrasepsiyon', 935]] as const)
      assert.equal(b.bolumler!.find((x) => x.id === id)?.sayfa, sayfa, id)
    assert.ok(!b.branslar.includes('sac-ekimi'))
    assert.equal(b.bolumler!.find((x) => x.id === 'atesli-cocuk')!.sayfa, 2)
    assert.equal(b.bolumler!.find((x) => x.id === 'antikoagulan')!.sayfa, 443)
  })

  it('KKKH guide — title and update date as printed; no Yayın No invented', () => {
    const k = belgeBul('hsgm-kkkh-tarama-2026')!
    assert.equal(k.baslik, 'Kritik Doğuştan Kalp Hastalıkları Tarama Programı Rehberi')
    assert.equal(k.yil, 2026)
    assert.equal(k.yayinNo, undefined)
    assert.equal(k.isbn, undefined)
    assert.match(k.surum!, /26\.11\.2026/)
    assert.deepEqual([...k.branslar].sort(), ['aile-hekimligi', 'pediatri'])
  })

  it('both reach Ayşe’s Turkish source stack through the registry', () => {
    for (const br of ['aile-hekimligi', 'dahiliye', 'pediatri'] as const) assert.ok(turkKaynakYigini(br).some((s) => s.startsWith('SB Birinci Basamağa Yönelik Tanı ve Tedavi Rehberleri — 1. Baskı (Ankara, 2026)')), br)
    assert.ok(turkKaynakYigini('pediatri').some((s) => s.startsWith('HSGM Kritik Doğuştan Kalp Hastalıkları Tarama Programı Rehberi')))
    assert.ok(turkKaynakYigini('kadin-hastaliklari-dogum').some((s) => s.includes('Birinci Basamağa')), 'KD since the KD pass')
    assert.ok(!turkKaynakYigini('goz-hastaliklari').some((s) => s.includes('Birinci Basamağa')))
  })
})

describe('pediatri — 1.1 Ateşli Bebek/Çocuk, sevk kriterleri (s. 7)', () => {
  it('meningitis signs and cyanosis / poor perfusion are acil (112)', () => {
    for (const id of ['ense', 'morarma']) { const b = ilk('ped-hasta-gun', { [id]: true }); assert.equal(b.duzey, 'acil', id); assert.match(b.bayrak.hasta, /112/) }
  })
  it('> 40 °C, insufficient fluids alone, repeated vomiting alone, bloody diarrhoea → same-day care', () => {
    for (const id of ['ates40', 'sivi', 'kusma', 'kanliIshal']) { const b = ilk('ped-hasta-gun', { [id]: true }); assert.equal(b.duzey, 'hekime_bildir', id); assert.match(b.bayrak.hasta, /bugün beklemeden/, id) }
    assert.match(alan('ped-hasta-gun', 'ates40').etiket, /40 °C/)
  })
  it('dehydration copy names sunken eyes (1.11.2 İshal / Çocuk, s. 132)', () => {
    assert.match(flag('ped-hasta-gun', 'susuz').hasta, /gözlerde çökme/)
  })
  it('Turkish source listed first', () => {
    assert.equal(paketModulu('ped-hasta-gun')!.kaynaklar[0], 'SB-BIRINCI-BASAMAK-2026')
  })
})

describe('pediatri — ilk üç ay: KKKH aile bilgilendirmesi (s. 26) + uzamış sarılık (1.25.2, s. 248–249)', () => {
  it('cyanosis and breathing difficulty are acil even after a passed heart screen', () => {
    for (const id of ['morarma', 'nefes']) { const b = ilk('ped-yenidogan', { [id]: true }); assert.equal(b.duzey, 'acil', id); assert.match(b.bayrak.hasta, /112/) }
    assert.match(flag('ped-yenidogan', 'morarma').hasta, /kalp taraması normal çıkmış olsa da/)
  })
  it('jaundice lasting more than two weeks is a field wording; level stays same-day doctor', () => {
    assert.match(alan('ped-yenidogan', 'sarilik').etiket, /iki haftadan uzun/)
    assert.equal(ilk('ped-yenidogan', { sarilik: true }).duzey, 'hekime_bildir')
    assert.deepEqual(paketModulu('ped-yenidogan')!.kaynaklar.slice(0, 2), ['SB-BIRINCI-BASAMAK-2026', 'HSGM-KKKH-2026'])
  })
})

describe('kardiyoloji — 2.2.2 Antikoagülan Tedavi, s. 444', () => {
  it('bloody sputum and abnormal vaginal bleeding are fields → same-day care', () => {
    for (const id of ['balgam', 'vajinal']) { const b = ilk('kar-antikoag', { [id]: true }); assert.equal(b.duzey, 'hekime_bildir', id); assert.match(b.bayrak.hasta, /bugün beklemeden/) }
  })
  it('bruising after a minor knock / petechiae → the patient goes to the doctor (was "show at next visit")', () => {
    assert.match(alan('kar-antikoag', 'morluk').etiket, /küçük kırmızı-mor noktalar/)
    const b = ilk('kar-antikoag', { morluk: true })
    assert.equal(b.duzey, 'hekime_bildir')
    assert.doesNotMatch(b.bayrak.hasta, /bir sonraki kontrolde/)
  })
  it('after trauma: tell the treating doctor about the anticoagulant', () => {
    assert.match(flag('kar-antikoag', 'dusme').hasta, /kan sulandırıcı kullandığınızı mutlaka söyleyin/)
  })
})

describe('diyabet — 2.1.2.1, s. 345, 347–348: severe hypo needs help; glucagon at home (no dose)', () => {
  it('both hypo diaries (dahiliye + endokrinoloji) carry the glucagon line, no dose', () => {
    for (const kod of ['dah-hipo', 'end-hipo']) {
      const b = flag(kod, 'bilinc')
      assert.equal(b.duzey, 'acil')
      assert.match(b.hasta, /Evde glukagon varsa yakınınız hekiminizin öğrettiği şekilde uygulasın/)
      assert.doesNotMatch(b.hasta, DOZ_DESENI)
    }
  })
})

describe('endokrinoloji — 2.1.5.1 Hipotiroidi, s. 399: levothyroxine 30 min before food with water, iron / calcium ≥ 4 h', () => {
  it('end-tiroid note says four hours (was two)', () => {
    const not = v('end-tiroid').not!
    assert.match(not, /en az dört saat ara/)
    assert.doesNotMatch(not, /iki saat/)
    assert.match(not, /yarım saat önce/)
  })
})

describe('nöroloji — 1.2 Baş Ağrısı / Erişkin, s. 18 alarm bulguları', () => {
  it('new / changed / exertional headache → doctor; thunderclap stays acil', () => {
    assert.equal(ilk('nor-bas-agrisi', { degisti: true }).duzey, 'hekime_bildir')
    assert.equal(ilk('nor-bas-agrisi', { ani: true }).duzey, 'acil')
    assert.match(alan('nor-bas-agrisi', 'degisti').etiket, /eforla/)
  })
  it('status epilepticus 5 min is confirmed by the SB text (2.11.3, s. 850) — unchanged', () => {
    assert.equal(ilk('nor-nobet', { sure: 5 }).duzey, 'acil')
    assert.ok(paketModulu('nor-nobet')!.kaynaklar.includes('SB-BIRINCI-BASAMAK-2026'))
  })
})

describe('göğüs — 2.3.7 Astım, s. 522: any night waking is a control criterion', () => {
  it('night waking alone → dikkat; with sputum change still hekime_bildir', () => {
    assert.equal(ilk('gog-semptom', { gece: true }).duzey, 'dikkat')
    assert.equal(ilk('gog-semptom', { gece: true, balgam: true }).duzey, 'hekime_bildir')
  })
})

// ─── göğüs: 7-day roll-up (s. 522 "haftada ikiden fazla") ────────────────────────────────────────────────────────────
const GUN0 = '2026-11-28'
const gun = (n: number) => new Date(Date.parse(`${GUN0}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)
const astimIcerik = (): PaketIcerik => v('gog-semptom')

describe('göğüs — 2.3.7 Astım, s. 522: > 2 days in the last 7 with reliever use / daytime symptoms → hekime_bildir (pure)', () => {
  it('two reliever days do not trip; the third day inside 7 days does', () => {
    const k = [{ gun: gun(-5), veri: { rahatlatici: 1 } }, { gun: gun(-2), veri: { rahatlatici: 2 } }]
    assert.equal(pencereDegerlendir(astimIcerik(), [...k], gun(-2)).length, 0)
    const p = pencereDegerlendir(astimIcerik(), [...k, { gun: GUN0, veri: { rahatlatici: 1 } }], GUN0)
    assert.equal(p[0].duzey, 'hekime_bildir')
    assert.equal(p[0].bayrak.id, 'astim-rahatlatici-7g')
    assert.equal(p[0].gunSayisi, 3)
    assert.equal(p[0].yeni, true)
    assert.match(p[0].bayrak.hasta, /tam kontrol altında olmadığını/)
    assert.match(p[0].bayrak.hasta, /hekiminize başvurun/)
    assert.match(p[0].bayrak.hasta, /112/)
    assert.match(p[0].bayrak.hekim, /s\. 522/)
  })
  it('the window is 7 calendar days ending today; several entries on one day count once; 0 puffs never counts', () => {
    const disarda = [{ gun: gun(-7), veri: { rahatlatici: 1 } }, { gun: gun(-3), veri: { rahatlatici: 1 } }, { gun: GUN0, veri: { rahatlatici: 1 } }]
    assert.equal(pencereDegerlendir(astimIcerik(), disarda, GUN0).length, 0, 'day −7 is outside the 7-day window')
    const ayniGun = [{ gun: gun(-1), veri: { rahatlatici: 1 } }, { gun: gun(-1), veri: { rahatlatici: 1 } }, { gun: GUN0, veri: { rahatlatici: 1 } }]
    assert.equal(pencereDegerlendir(astimIcerik(), ayniGun, GUN0).length, 0)
    const sifir = [{ gun: gun(-2), veri: { rahatlatici: 0 } }, { gun: gun(-1), veri: { rahatlatici: 0 } }, { gun: GUN0, veri: { rahatlatici: 1 } }]
    assert.equal(pencereDegerlendir(astimIcerik(), sifir, GUN0).length, 0)
  })
  it('daytime symptoms (breathlessness or cough > 0) count as their own criterion', () => {
    const k = [{ gun: gun(-4), veri: { nefes: 2 } }, { gun: gun(-1), veri: { oksuruk: 1 } }, { gun: GUN0, veri: { nefes: 3 } }]
    const p = pencereDegerlendir(astimIcerik(), k, GUN0)
    assert.deepEqual(p.map((x) => x.bayrak.id), ['astim-gunduz-7g'])
  })
  it('only trips on a counted day; already tripped earlier in the window → not new (the doctor was told once)', () => {
    const k = [{ gun: gun(-3), veri: { rahatlatici: 1 } }, { gun: gun(-2), veri: { rahatlatici: 1 } }, { gun: gun(-1), veri: { rahatlatici: 1 } }]
    assert.equal(pencereDegerlendir(astimIcerik(), [...k, { gun: GUN0, veri: { nefes: 0 } }], GUN0).filter((x) => x.bayrak.id === 'astim-rahatlatici-7g').length, 0, 'quiet day: no re-raise')
    const p = pencereDegerlendir(astimIcerik(), [...k, { gun: GUN0, veri: { rahatlatici: 1 } }], GUN0)[0]
    assert.equal(p.gunSayisi, 4)
    assert.equal(p.yeni, false)
  })
  it('rules apply only to asthma (not COPD) in the shared breathing diary; patient payload never carries them', () => {
    const tanim = paketModulu('gog-semptom')!
    const coz = (tanilar: string[], icd: string[] = []) => hastaPaketiCoz({ doktorBransi: 'gogus-hastaliklari', sablonlar: { 'gog-semptom': { icerik: null, kabulAt: '2026-11-28T00:00:00Z' } }, hastaAyar: {}, tanilar, icdKodlari: icd, ilaclar: [], hastaYasYil: 40, bugun: GUN0 }).moduller.find((m) => m.tanim.kod === tanim.kod)!
    assert.equal(coz(['Astım']).icerik.pencereKurallari?.length, 2)
    assert.equal(coz(['KOAH']).icerik.pencereKurallari, undefined)
    assert.equal(coz([], ['J45.9']).icerik.pencereKurallari?.length, 2)
    assert.equal(coz([], ['J44.1']).icerik.pencereKurallari, undefined)
    const src = readFileSync(join(__dirname, 'bransPaketiYuk.ts'), 'utf8')
    assert.match(src, /bayraklar: _b, pencereKurallari: _p, \.\.\.icerik/)
  })
  it('per-entry flags unchanged: ≥ 4 puffs a day still hekime_bildir', () => {
    assert.equal(ilk('gog-semptom', { rahatlatici: 4 }).duzey, 'hekime_bildir')
  })
})

describe('göğüs — 7-day roll-up server-side on the entries the module read already loads (no extra round trip)', () => {
  function sahne(tani: string) {
    const db = new SahteVeritabani()
    const doktor = '00000000-0000-4000-8000-0000000000a1'
    db.ekle('users', { id: doktor, specialty: 'gogus-hastaliklari' })
    const hasta = db.ekle('patients', { doctor_id: doktor, notes_encrypted: encrypt(JSON.stringify({ kronikHastaliklar: tani })), dob_encrypted: encrypt('1980-01-01') }).id
    db.ekle('brans_paket_sablon', { doctor_id: doktor, brans: 'gogus-hastaliklari', modul: 'gog-semptom', icerik: {}, kabul_at: new Date().toISOString(), duzenlendi: false, kabul_gecmisi: [] })
    db.ekle('ev_tercihler', { doctor_id: doktor, patient_id: hasta, paylasim_onayi: true })
    // a foreign patient of the same doctor with reliever days — must never count (hasta-izolasyon)
    const baska = db.ekle('patients', { doctor_id: doktor, notes_encrypted: encrypt(JSON.stringify({ kronikHastaliklar: 'Astım' })) }).id
    return { db, k: { doktorId: doktor, patientId: hasta }, baska }
  }
  const simdi = (n: number) => Date.parse(`${gun(n)}T09:00:00Z`)
  const say = (db: SahteVeritabani) => { const sayac = { n: 0 }; const ic = db.istemci(); return { sayac, sb: { ...ic, from: (t: string) => { sayac.n++; return ic.from(t) } } as never } }

  it('third reliever day → hekime_bildir tepki, ONE doctor alert; fourth day → patient sees it again, no second alert', async () => {
    const { db, k, baska } = sahne('Astım')
    db.ekle('brans_paket_kayit', { doctor_id: k.doktorId, patient_id: baska, modul: 'gog-semptom', gun: gun(-1), veri: { rahatlatici: 3 }, seviye: null, created_at: new Date(simdi(-1)).toISOString() })
    db.ekle('brans_paket_kayit', { doctor_id: k.doktorId, patient_id: baska, modul: 'gog-semptom', gun: gun(-2), veri: { rahatlatici: 3 }, seviye: null, created_at: new Date(simdi(-2)).toISOString() })
    const sb = db.istemci() as never
    assert.equal(((await kayitEkle(sb, k, { modul: 'gog-semptom', veri: { rahatlatici: 1 } }, simdi(-4))) as any).tepki.duzey, null)
    const iki = (await kayitEkle(sb, k, { modul: 'gog-semptom', veri: { rahatlatici: 2 } }, simdi(-2))) as any
    assert.equal(iki.tepki.duzey, null, 'two days, and the foreign patient’s entries do not count')
    const { sayac, sb: sayan } = say(db)
    const uc = (await kayitEkle(sayan, k, { modul: 'gog-semptom', veri: { rahatlatici: 1 } }, simdi(0))) as any
    assert.equal(uc.tepki.duzey, 'hekime_bildir')
    assert.match(uc.tepki.metin, /tam kontrol altında olmadığını/)
    const uyarilar = () => db.tablo('ev_uyarilar').filter((u: any) => u.patient_id === k.patientId)
    assert.equal(uyarilar().length, 1)
    assert.equal(uyarilar()[0].kural, 'paket:gog-semptom:astim-rahatlatici-7g')
    assert.equal(uyarilar()[0].duzey, 'hekime_bildir')
    // same round trips as an entry without the rule (module read batch + day count + insert + alert) — no window query
    const { db: db2, k: k2 } = sahne('KOAH')
    const { sayac: s2, sb: sayan2 } = say(db2)
    await kayitEkle(sayan2, k2, { modul: 'gog-semptom', veri: { rahatlatici: 1 } }, simdi(0))
    assert.equal(sayac.n, s2.n + 1, 'only the alert insert is extra')
    const dort = (await kayitEkle(sb, k, { modul: 'gog-semptom', veri: { rahatlatici: 1 } }, simdi(1))) as any
    assert.equal(dort.tepki.duzey, 'hekime_bildir')
    assert.equal(uyarilar().length, 1, 'told once per window')
    const ozet = await hekimPaketOzeti(sb, k, simdi(1))
    assert.ok(ozet.bayraklar.some((b: any) => /s\. 522/.test(String(b.metin))), 'doctor tile shows the rule text')
  })
  it('COPD patient: same entries never trip the asthma criterion', async () => {
    const { db, k } = sahne('KOAH')
    const sb = db.istemci() as never
    for (const n of [-3, -1]) await kayitEkle(sb, k, { modul: 'gog-semptom', veri: { rahatlatici: 1 } }, simdi(n))
    const r = (await kayitEkle(sb, k, { modul: 'gog-semptom', veri: { rahatlatici: 1 } }, simdi(0))) as any
    assert.equal(r.tepki.duzey, null)
    assert.equal(db.tablo('ev_uyarilar').length, 0)
  })
})

// ─── kadın hastalıkları ve doğum (KD part) ───────────────────────────────────────────────────────────────────────────
describe('KD — kd-adet vs 2.5.6 AUK (s. 620–624), 1.8.2 (s. 90), 2.5.4 Dismenore (s. 608–610), 2.5.5 Menopoz (s. 616)', () => {
  it('post-menopausal bleeding, period pain limiting daily life / unresponsive, fever + pelvic pain / discharge → doctor', () => {
    for (const id of ['menopozSonrasi', 'agriIs', 'atesAgri']) assert.equal(ilk('kd-adet', { [id]: true }).duzey, 'hekime_bildir', id)
    assert.match(flag('kd-adet', 'menopozSonrasi').hekim, /malignite dışlanmalı/)
    assert.match(flag('kd-adet', 'atesAgri').hasta, /bugün beklemeden/)
    assert.match(alan('kd-adet', 'agriIs').etiket, /okula \/ işe/)
  })
  it('the note states Tablo 187 normal limits (24–38 days, 4,5–8 days, 90 days amenorrhoea); SB source first', () => {
    const n = v('kd-adet').not!
    assert.match(n, /24–38 gün/); assert.match(n, /4,5–8 gün/); assert.match(n, /90 gün/)
    assert.deepEqual(paketModulu('kd-adet')!.kaynaklar, ['SB-BIRINCI-BASAMAK-2026', 'TJOD-AUK'])
  })
  it('existing heavy-bleeding / intermenstrual flags unchanged', () => {
    assert.equal(ilk('kd-adet', { yogun: true }).duzey, 'hekime_bildir')
    assert.match(flag('kd-adet', 'yogun').hasta, /baş dönmesi, bayılma hissi ya da çarpıntı/i)
    assert.equal(ilk('kd-adet', { ara: true }).duzey, 'hekime_bildir')
  })
})

describe('KD — kd-gebelik-belirti vs 2.5.8 Obstetrik Aciller (s. 638–640) and 2.5.7 (s. 625)', () => {
  it('abdominal trauma / fall / accident and calf pain-swelling are acil (112)', () => {
    for (const id of ['travma', 'baldir']) { const b = ilk('kd-gebelik-belirti', { [id]: true }); assert.equal(b.duzey, 'acil', id); assert.match(b.bayrak.hasta, /112/, id) }
    assert.match(flag('kd-gebelik-belirti', 'travma').hasta, /yakınma olmasa da/)
  })
  it('severe bleeding = pad soaked in < 5 min (s. 640) stays; SB Birinci Basamak listed', () => {
    assert.match(flag('kd-gebelik-belirti', 'kanama').hasta, /5 dakikadan kısa/)
    assert.ok(paketModulu('kd-gebelik-belirti')!.kaynaklar.includes('SB-BIRINCI-BASAMAK-2026'))
  })
  it('timeline: nausea first starting after week 16 → tell the doctor (s. 625)', () => {
    assert.match(v('kd-gebelik-zaman').adimlar!.find((a) => a.gun === 112)!.ayrinti, /16\. haftadan sonra başlarsa/)
  })
  it('no dose in any KD template', () => {
    for (const kod of ['kd-adet', 'kd-gebelik-belirti', 'kd-gebelik-zaman']) {
      const m = v(kod)
      const t = [m.not || '', ...(m.adimlar || []).map((a) => a.ayrinti), ...(m.alanlar || []).map((a) => a.etiket), ...(m.bayraklar || []).map((b) => b.hasta)].join(' ')
      assert.doesNotMatch(t, DOZ_DESENI, kod)
    }
  })
})

describe('FTR — 1.15 Kas İskelet Sistemi Ağrıları, s. 168 kırmızı bayraklar', () => {
  it('pain after a fall / knock (fracture) joins the red-flag field', () => {
    assert.match(alan('ftr-agri', 'gece').etiket, /düşme \/ darbe sonrası/)
    assert.equal(ilk('ftr-agri', { gece: true }).duzey, 'hekime_bildir')
  })
})

describe('sources documented, no dose anywhere in changed templates', () => {
  it('every new source id has a row in the research doc; no dose', () => {
    const doc = readFileSync(join(__dirname, '..', '..', 'docs', 'kaynak', 'TIBBI-BRANS-PAKETI-ARASTIRMA.md'), 'utf8')
    for (const id of ['SB-BIRINCI-BASAMAK-2026', 'HSGM-KKKH-2026']) assert.ok(doc.includes(`| ${id} |`), id)
    for (const kod of ['ped-hasta-gun', 'ped-yenidogan', 'kar-antikoag', 'dah-hipo', 'end-tiroid', 'nor-bas-agrisi', 'gog-semptom', 'ftr-agri']) {
      const m = v(kod)
      const t = [m.not || '', ...(m.alanlar || []).map((a) => a.etiket), ...(m.bayraklar || []).map((b) => b.hasta)].join(' ')
      assert.doesNotMatch(t, DOZ_DESENI, kod)
    }
  })
})
