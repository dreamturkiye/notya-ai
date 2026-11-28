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
import { DOZ_DESENI, kayitDegerlendir, paketModulu } from './bransPaketi'
import { belgeBul, turkKaynakYigini } from '@/lib/kaynaklar/protokolKutuphanesi'

const v = (kod: string) => paketModulu(kod)!.varsayilan
const ilk = (kod: string, veri: Record<string, unknown>) => kayitDegerlendir(v(kod), veri)[0]
const flag = (kod: string, id: string) => v(kod).bayraklar!.find((b) => b.id === id)!
const alan = (kod: string, id: string) => v(kod).alanlar!.find((a) => a.id === id)!

describe('registry: both HSGM 2026 guides are confirmed SB entries', () => {
  it('Birinci Basamak 2026 — edition from the imprint, official HSGM page watched, branşlar it serves, not KD', () => {
    const b = belgeBul('sb-birinci-basamak-tani-tedavi-2026')!
    assert.equal(b.durum, 'guncel')
    assert.equal(b.yayinciKodu, 'SB-HSGM')
    assert.equal(b.yil, 2026)
    assert.equal(b.yayinNo, 1395)
    assert.equal(b.isbn, '978-625-93191-2-4')
    assert.equal(b.surum, '1. Baskı (Ankara, 2026)')
    assert.deepEqual(b.takipUrl, ['https://hsgm.saglik.gov.tr/tr/ah-egitim-izleme-db.html'])
    for (const br of ['aile-hekimligi', 'dahiliye', 'pediatri', 'kardiyoloji', 'endokrinoloji', 'gogus-hastaliklari', 'noroloji', 'nefroloji', 'gastroenteroloji'] as const) assert.ok(b.branslar.includes(br), br)
    assert.ok(!b.branslar.includes('kadin-hastaliklari-dogum'), 'KD sources stay with the KD owner (OPEN-COMMITMENTS)')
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
    assert.ok(!turkKaynakYigini('kadin-hastaliklari-dogum').some((s) => s.includes('Birinci Basamağa')))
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
