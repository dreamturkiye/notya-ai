/**
 * Regression suite for lib/doktor/hastaCozumleyici.ts, built directly from Dr. Gökhan Mamur's
 * real production complaints (screenshots, 2026-09-25 — 2026-09-30). Calls hastaninSozunuCoz
 * directly against a fake Supabase client — no HTTP route, no model.
 *
 * NOTYA-SUFFIX-TOLERANS-01 (#504): a Turkish possessive suffix glued straight onto a name with
 * no apostrophe ("Yeşilin") must still resolve the patient, and a name ASR splits into two words
 * ("Umutcan Türk oğlunun") must still resolve via the pair-joining + suffix-tolerant match.
 *
 * Yalnız sentetik QA verisi.
 */
import { describe, it, before, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { SahteVeritabani } from '../security/testing/sahteSupabase'
import { adIndeksParcalari, tokenOzeti } from './hastaAramaIndeksi'
import { cozumKonus, hastaninSozunuCoz, hitabiAracSozundenAyikla, mesajdakiAdParcalari } from './hastaCozumleyici'

process.env.ENCRYPTION_MASTER_KEY = 'qa-sentetik-cozumleyici-anahtari'

let encrypt: (s: string) => string
let db: SahteVeritabani

function indeksle(doctorId: string, patientId: string, adPlaintext: string) {
  for (const parca of adIndeksParcalari(adPlaintext)) db.ekle('patient_search_tokens', { patient_id: patientId, doctor_id: doctorId, token_hash: tokenOzeti(parca) })
}

before(async () => {
  ;({ encrypt } = await import('../security/encryption'))
})

function sahne() {
  db = new SahteVeritabani()
  const doktorId = randomUUID()
  db.ekle('users', { id: doktorId, full_name: 'QA Hekim', specialty: 'pediatri' })

  const ayseId = db.ekle('patients', {
    doctor_id: doktorId, is_active: true,
    name_encrypted: encrypt(JSON.stringify({ ad: 'Ayşe Yeşil' })), dob_encrypted: encrypt('2021-03-01'),
  }).id
  indeksle(doktorId, ayseId, 'Ayşe Yeşil')

  const umutcanId = db.ekle('patients', {
    doctor_id: doktorId, is_active: true,
    name_encrypted: encrypt(JSON.stringify({ ad: 'Umutcan Türkoğlu' })), dob_encrypted: encrypt('2019-04-10'),
  }).id
  indeksle(doktorId, umutcanId, 'Umutcan Türkoğlu')

  return { doktorId, ayseId, umutcanId }
}

describe('NOTYA-AYSE-GERI-01 — sayım cümlesi yalnız açık sayım / liste sorusuna (denetim §4.3)', () => {
  let s: ReturnType<typeof sahne>
  beforeEach(() => { s = sahne() })
  const coz = (mesaj: string, secenek: Parameters<typeof hastaninSozunuCoz>[3] = {}) => hastaninSozunuCoz(db.istemci() as never, s.doktorId, mesaj, secenek)

  it('dosya kelimesi geçen ama hasta sorusu olmayan cümle arama değildir: hasta yok, sayım cümlesi yok', async () => {
    for (const m of [
      'Ali Yılmaz için randevu oluştur', 'Randevu saatini değiştirmek istiyorum', 'Aşı karnesini tablo olarak göster',
      'İlaç etkileşimi var mı kontrol et', 'Epikriz hazırla', 'Otitte ilk seçenek tedavi nedir', 'Ateşli çocukta parasetamol dozu nedir',
      'Tanı koymama yardım eder misin', 'Annesine ilaç kullanımını anlatan WhatsApp mesajı yaz', 'Bir randevu yapmak istiyorum bir hasta için yardımcı olur musun?',
      'Bir hasta için ilaç yazmak istiyorum', 'Epikriz yazmama yardım et', 'Alerji testi nasıl istenir?', 'Bronşiolit yönetimini anlat',
    ]) {
      assert.deepEqual(await coz(m), { tur: 'yok' }, m)
    }
  })

  it('açık sayım sorusu sıfır sonuçta sayıyı söyler; örtük "son 90 gün" penceresi yok', async () => {
    const c = await coz('Astım tanılı hastalarım kimler?')
    assert.equal(c.tur, 'yok')
    assert.match(String((c as { sayiMetin?: string }).sayiMetin), /^Kayıtlarda 0 hasta\./)
    for (const m of ['Aşı yapılan hastalarım kimler?', 'İlaç alerjisi olan hastaları listele', 'Randevusu olan hastalar hangileri?']) {
      const r = await coz(m)
      assert.ok(!/son 90 gün/i.test(JSON.stringify(r)), `${m} → ${JSON.stringify(r)}`)
    }
  })

  it('NOTYA-ARAMA-PENCERE-VARSAYILAN-01: 90 günden eski aşı kaydı olan hasta "aşı kaydı olan hastalarım" sorusunda bulunur', async () => {
    db.ekle('asilar', { patient_id: s.umutcanId, doktor_id: s.doktorId, asi_adi: 'KKK', doz_no: 1, uygulama_tarihi: '2024-05-15', kaynak: 'kayit', kaynak_note_id: null })
    const c = await coz('Aşı kaydı olan hastalarım kimler?')
    assert.ok(JSON.stringify(c).includes('Umutcan Türkoğlu'), JSON.stringify(c))
  })

  it('NOTYA-KORPUS-KALAN-01 (G-21): dört ve daha çok muayenesi olan hastanın aşı kaydı da bulunur', async () => {
    for (let ay = 1; ay <= 5; ay++) db.ekle('sessions', { patient_id: s.umutcanId, doctor_id: s.doktorId, created_at: `2026-0${ay}-10T09:00:00Z`, status: 'completed', archived_at: null })
    db.ekle('asilar', { patient_id: s.umutcanId, doktor_id: s.doktorId, asi_adi: 'KKK', doz_no: 1, uygulama_tarihi: '2024-05-15', kaynak: 'kayit', kaynak_note_id: null })
    const c = await coz('aşı kaydı olan hastalarım kimler')
    const metin = cozumKonus(c) || ''
    assert.match(metin, /^Kayıtlarda 1 hasta\. Filtre: Aşı: 1\. Umutcan Türkoğlu/, metin)
    assert.match(metin, /aşı: KKK/, 'aşı satırı gösterim listesinde öne alınır')
    assert.ok(!metin.includes('Ayşe Yeşil'), metin)
  })

  it('NOTYA-KORPUS-KALAN-01 (G-22): "ilaç kullanan hastam var mı" ilaç kaydı olan hastayı adıyla söyler; "kullanan" arama terimi değildir', async () => {
    db.ekle('hasta_ilaclar', { patient_id: s.ayseId, doctor_id: s.doktorId, ilac_adi: 'Metformin 1000 mg tablet', etken_madde: 'metformin', aktif: true, kaynak_note_id: null, created_at: '2026-03-01T09:00:00Z' })
    const metin = cozumKonus(await coz('ilaç kullanan hastam var mı')) || ''
    assert.match(metin, /^Kayıtlarda 1 hasta\. Filtre: İlaç: 1\. Ayşe Yeşil/, metin)
    assert.match(metin, /ilaç: Metformin/, metin)
    assert.ok(!/Umutcan|Hangisini istiyorsunuz/.test(metin), metin)
  })

  it('NOTYA-ARAMA-DOGUM-NEGASYON-01 (G-24): "doğum tarihi kayıtlı olmayan hastam var mı" yalnız doğum tarihi olmayan dosyayı sayar, dosyayı açmaz', async () => {
    const olcay = db.ekle('patients', { doctor_id: s.doktorId, is_active: true, name_encrypted: encrypt(JSON.stringify({ ad: 'Olcay Santoro' })), dob_encrypted: null }).id
    indeksle(s.doktorId, olcay, 'Olcay Santoro')
    const c = await coz('doğum tarihi kayıtlı olmayan hastam var mı')
    assert.equal(c.tur, 'coklu', 'tek eşleşme bile dosya açmaz: soru "var mı"')
    const metin = cozumKonus(c) || ''
    assert.match(metin, /^Kayıtlarda 1 hasta\. Filtre: doğum tarihi yok: 1\. Olcay Santoro/, metin)
    assert.ok(!/Umutcan|Ayşe Yeşil|Hangisini istiyorsunuz/.test(metin), metin)
    // Nobody is missing a birth date: the count is said, nobody is listed.
    db.tablo('patients').find((p) => p.id === olcay)!.dob_encrypted = encrypt('2020-01-01')
    assert.match(String((await coz('doğum tarihi kayıtlı olmayan hastam var mı') as { sayiMetin?: string }).sayiMetin), /^Kayıtlarda 0 hasta\./)
  })

  it('NOTYA-KORPUS-KALAN-01 (Y-091): "dün gelen ateşli çocuk" — "gelen" ziyaret fiilidir, "Gelme nedeni" alanı değil; dünkü ateşli hasta bulunur', async () => {
    const dun = new Date(Date.now() - 24 * 3600_000).toISOString()
    const seans = db.ekle('sessions', { patient_id: s.umutcanId, doctor_id: s.doktorId, created_at: dun, status: 'completed', archived_at: null }).id
    db.ekle('notes', { session_id: seans, doctor_id: s.doktorId, patient_id: s.umutcanId, created_at: dun, approved_at: dun, basvuru_yakinmasi: 'Sol kulak ağrısı ve ateş', content_subjektif: 'Sol kulak ağrısı ve ateş, 2 gündür.', vitaller: { ates: 38.7 } })
    const c = await coz('dün gelen ateşli çocuk')
    assert.equal(c.tur, 'tek', JSON.stringify(c))
    assert.equal((c as { ad: string }).ad, 'Umutcan Türkoğlu')
    assert.ok(!/Gelme nedeni/.test(JSON.stringify(c)), JSON.stringify(c))
  })

  it('NOTYA-KORPUS-KALAN-01 (Y-080): mesajdakiAdParcalari yalnız bu doktorun hasta adlarını döndürür (ad parçaları; kimlik ya da dosya değil)', async () => {
    const digerDoktor = randomUUID()
    const yabanci = db.ekle('patients', { doctor_id: digerDoktor, is_active: true, name_encrypted: encrypt(JSON.stringify({ ad: 'Tarık Özdemir' })), dob_encrypted: null }).id
    indeksle(digerDoktor, yabanci, 'Tarık Özdemir')
    const parca = (m: string, doktor = s.doktorId) => mesajdakiAdParcalari(db.istemci() as never, doktor, m).then((x) => [...x].sort())
    assert.deepEqual(await parca('peki Umutcan Türkoğlu randevusu ne zaman?'), ['turkoglu', 'umutcan'])
    assert.deepEqual(await parca('Umutcanın randevusu ne zaman'), ['umutcan'])
    assert.deepEqual(await parca('Peki yanım var mı?'), [])
    // HASTA-IZOLASYON-01: another doctor's patient is not a name for this doctor.
    assert.deepEqual(await parca('peki Tarık Özdemir randevusu ne zaman?'), [])
    assert.deepEqual(await parca('peki Tarık Özdemir randevusu ne zaman?', digerDoktor), ['ozdemir', 'tarik'])
  })

  it('tarif edilen adsız hasta bulunamazsa sayım cümlesi değil, model turu (hasta yok)', async () => {
    assert.deepEqual(await coz('Dün gelen ateşli bebek'), { tur: 'yok' })
  })

  it('açık dosyadayken (kohortsuz) adsız soru arama çalıştırmaz; mesajdaki ad yine kazanır', async () => {
    assert.deepEqual(await coz('Toplam kaç aşısı var', { kohortsuz: true }), { tur: 'yok' })
    const c = await coz('Umutcan Türkoğlu toplam kaç aşı oldu', { kohortsuz: true })
    assert.equal(c.tur, 'tek')
  })
})

describe('NOTYA-AYSE-GERI-01 — persona adıyla aynı ilk adı taşıyan hasta (Ayşe Yeşil)', () => {
  let s: ReturnType<typeof sahne>
  beforeEach(() => { s = sahne() })
  const coz = (mesaj: string, hitapAdi: string | undefined = 'Ayşe') => hastaninSozunuCoz(db.istemci() as never, s.doktorId, mesaj, { hitapAdi })

  it('hal eki ya da "için / adlı hasta" ile anılan ad hastadır', async () => {
    for (const m of ['Ayşe’nin son aşı tarihi ne', "Ayşe'nin kilosu kaç", 'Ayşenin son muayenesi ne zamandı', 'Ayşe’ye en son ne yazmıştım', 'Ayşe için kontrol ne zaman', 'Ayşe adlı hastanın alerjisi var mı', 'Hastam Ayşe en son ne zaman geldi']) {
      const c = await coz(m)
      assert.equal(c.tur, 'tek', `${m} → ${JSON.stringify(c)}`)
      if (c.tur === 'tek') assert.equal(c.patientId, s.ayseId, m)
    }
  })

  it('hitap (yalın ad) hasta seçmez: canlı yanlış-dosya vakası kilitli (NOTYA-HASTA-ODAK-01)', async () => {
    for (const m of ['Merhaba Ayşe', 'Ayşe, aşı karnesini gösterir misin?', 'Biraz koy. Ayşe, benim spesifik arzum aşı karnesini gösterir misin', 'Ayşe Hanım otitte ilk seçenek ne', 'Ayşe bana aşı takvimini anlat', 'Teşekkürler Ayşe']) {
      const c = await coz(m)
      assert.notEqual(c.tur, 'tek', `${m} → ${JSON.stringify(c)}`)
    }
  })

  it('konuşulan meslektaş bilinirse diğer persona adları sıradan hasta adıdır (Mehmet, Deniz …)', async () => {
    const mehmet = db.ekle('patients', { doctor_id: s.doktorId, is_active: true, name_encrypted: encrypt(JSON.stringify({ ad: 'Mehmet Kara' })), dob_encrypted: encrypt('2020-01-01') }).id
    indeksle(s.doktorId, mehmet, 'Mehmet Kara')
    const acik = await coz('Mehmet kaç yaşında')
    assert.equal(acik.tur, 'tek', JSON.stringify(acik))
    // No caller hint: every persona first name stays guarded (the old rule).
    const kapali = await coz('Mehmet kaç yaşında', undefined as never)
    assert.equal((await hastaninSozunuCoz(db.istemci() as never, s.doktorId, 'Mehmet kaç yaşında')).tur, 'yok', JSON.stringify(kapali))
  })

  it('başka doktorun aynı adlı hastası çözülmez (HASTA-IZOLASYON-01)', async () => {
    const diger = randomUUID()
    const yabanci = db.ekle('patients', { doctor_id: diger, is_active: true, name_encrypted: encrypt(JSON.stringify({ ad: 'Selin Öz' })) }).id
    indeksle(diger, yabanci, 'Selin Öz')
    assert.deepEqual(await coz('Selin’in aşıları tam mı'), { tur: 'yok' })
  })
})

describe('NOTYA-KORPUS-KALAN-01 (L-ODAK-HITAP-1) — hekimin hitabı, modelin araç metninde hasta olamaz', () => {
  const ayikla = (arac: string, doktor: string) => hitabiAracSozundenAyikla(arac, doktor, 'Ayşe')

  it('hekim yalnız seslendiyse: modelin yazdığı "Ayşe" / "Ayşe\'nin" / "Ayşe için" araç metninden çıkarılır', () => {
    const HITAP = 'Ayşe, aşı karnesini gösterir misin?'
    assert.equal(ayikla('Ayşe’nin aşı karnesi', HITAP), 'aşı karnesi')
    assert.equal(ayikla("Ayşe'nin aşı karnesi", HITAP), 'aşı karnesi')
    assert.equal(ayikla('Ayşenin aşı karnesi', HITAP), 'aşı karnesi')
    assert.equal(ayikla('Ayşe aşı karnesi', HITAP), 'aşı karnesi')
    assert.equal(ayikla('Ayşe', HITAP), '')
    assert.equal(ayikla('Ayşe', 'Merhaba Ayşe, fıstık alerjisini ekle'), '')
    assert.equal(ayikla('Ayşe', 'Biraz koy. Ayşe, benim spesifik, eee, arzum şeydi, aşı karnesini göstermendi.'), '')
    assert.equal(ayikla('Ayşe Hanım', 'Ayşe Hanım otitte ilk seçenek ne?'), 'Hanım')
  })

  it('hekim o adı hasta olarak andıysa, başka bir ad söylediyse ya da yalnız adı söylediyse metne dokunulmaz', () => {
    for (const [arac, doktor] of [
      ['Ayşe’nin aşı karnesi', 'Ayşe’nin aşı karnesini göster'],
      ['Ayşe', 'Ayşe için randevu oluştur'],
      ['Ayşe Bozkurt', 'Ayşe, Ayşe Bozkurt’un aşı karnesini gösterir misin?'],
      ['Ayşe', 'hastam Ayşe kaç kilo'],
      // The answer to "Hangi hasta için Hocam?" is a name, not an address.
      ['Ayşe', 'Ayşe'],
      ['Ayşe', 'Ayşe.'],
      // The doctor did not say the persona's name at all: the model's text stands.
      ['Umutcan Türkoğlu', 'Umutcan Türkoğlu’nun aşı karnesi'],
      ['Ayşe Yeşil', 'son hastamın aşıları'],
    ] as const) assert.equal(ayikla(arac, doktor), arac, `${arac} ← ${doktor}`)
    assert.equal(hitabiAracSozundenAyikla('Ayşe', 'Ayşe, aşı karnesi', null), 'Ayşe')
    assert.equal(hitabiAracSozundenAyikla('Ayşe', null, 'Ayşe'), 'Ayşe')
    // Another colleague is being spoken to: "Ayşe" is an ordinary patient name there.
    assert.equal(hitabiAracSozundenAyikla('Ayşe', 'Mehmet, Ayşe’nin aşı karnesi', 'Mehmet'), 'Ayşe')
  })
})

describe('NOTYA-SES-YARIM-01 — yalnız ad söylendiğinde: birden çok hasta → Ayşe sorar, tek hasta → devam', () => {
  let s: ReturnType<typeof sahne>
  beforeEach(() => { s = sahne() })

  function hastaEkle(ad: string, dob = '2020-01-01'): string {
    const id = db.ekle('patients', { doctor_id: s.doktorId, is_active: true, name_encrypted: encrypt(JSON.stringify({ ad })), dob_encrypted: encrypt(dob) }).id
    indeksle(s.doktorId, id, ad)
    return id
  }
  const coz = (mesaj: string) => hastaninSozunuCoz(db.istemci() as never, s.doktorId, mesaj)

  it('tek Umutcan: "Umutcan\'ın aşılarını göster" → o hasta, soru sorulmaz', async () => {
    for (const mesaj of ['Umutcan\'ın aşılarını göster', 'Ayşe lütfen bana Umutcan\'ın aşı karnesini göster', 'Umutcanın aşıları']) {
      const c = await coz(mesaj)
      assert.equal(c.tur, 'tek', `${mesaj} → ${JSON.stringify(c)}`)
      if (c.tur === 'tek') assert.equal(c.patientId, s.umutcanId)
    }
  })

  it('iki Umutcan: aşı / dosya / muayene sorusu hiçbirini sessizce seçmez — iki aday döner ve Ayşe hangisi diye sorar', async () => {
    const ikinci = hastaEkle('Umutcan Demir', '2022-06-15')
    // Only ONE of them has a vaccine row and a visit: a clinical filter must not pick him for the doctor.
    db.ekle('asilar', { doktor_id: s.doktorId, patient_id: s.umutcanId, asi_adi: 'Hepatit B', doz_no: 1, uygulama_tarihi: '2019-04-10', kaynak: 'kayit' })
    for (const mesaj of ['Umutcan\'ın aşılarını göster', 'Umutcan\'ın aşı karnesi', 'Umutcan\'ın dosyasını aç', 'Umutcan\'ın son muayenesinin özetini verir misin?', 'Ayşe lütfen bana Umutcan\'ın aşılarını göster']) {
      const c = await coz(mesaj)
      assert.equal(c.tur, 'coklu', `${mesaj} → ${JSON.stringify(c)}`)
      if (c.tur !== 'coklu') continue
      assert.deepEqual(c.adaylar.map((a) => a.id).sort(), [s.umutcanId, ikinci].sort(), mesaj)
      const soz = cozumKonus(c) || ''
      assert.match(soz, /Hangisini istiyorsunuz/, mesaj)
      assert.ok(soz.includes('Umutcan Türkoğlu') && soz.includes('Umutcan Demir'), soz)
    }
  })

  it('iki Umutcan: soyadıyla ya da doğum tarihiyle söylenince tek hasta', async () => {
    const ikinci = hastaEkle('Umutcan Demir', '2022-06-15')
    const tam = await coz('Umutcan Demir\'in aşılarını göster')
    assert.equal(tam.tur === 'tek' && tam.patientId, ikinci, JSON.stringify(tam))
    const dob = await coz('Umutcan, 15.06.2022 doğumlu olan')
    assert.equal(dob.tur === 'tek' && dob.patientId, ikinci, JSON.stringify(dob))
  })

  it('altıdan çok aynı adlı hasta: sayı döner (cokAday) — liste okunmaz, açık hastaya da düşülmez', async () => {
    for (const soyad of ['Demir', 'Kaya', 'Çelik', 'Şahin', 'Yıldız', 'Aydın']) hastaEkle(`Umutcan ${soyad}`)
    const c = await coz('Umutcan\'ın aşılarını göster')
    assert.equal(c.tur, 'yok', JSON.stringify(c))
    assert.equal(c.tur === 'yok' && c.cokAday, 7)
    assert.match(cozumKonus(c) || '', /7 hasta var.*soyadını/)
    const tam = await coz('Umutcan Çelik\'in aşılarını göster')
    assert.equal(tam.tur, 'tek', JSON.stringify(tam))
  })
})

describe('hastaCozumleyici — Dr. Gökhan\'ın gerçek şikayetleri bir daha bozulmasın (regresyon)', () => {
  let s: ReturnType<typeof sahne>
  beforeEach(() => { s = sahne() })

  it('"Ayşe Yeşilin son muayenesinin özetini verir misin?" (apostrofsuz ek, canlı ASR biçimi) — #504', async () => {
    const c = await hastaninSozunuCoz(db.istemci() as never, s.doktorId, 'Ayşe Yeşilin son muayenesinin özetini verir misin?')
    assert.equal(c.tur, 'tek', JSON.stringify(c))
    if (c.tur === 'tek') {
      assert.equal(c.patientId, s.ayseId)
      assert.equal(c.ad, 'Ayşe Yeşil')
    }
  })

  it('"Ayşe Yeşil\'in son muayenesinin özetini verir misin?" (apostroflu, Dr. Gökhan\'ın cümlesi) — regresyon olarak kilitli', async () => {
    const c = await hastaninSozunuCoz(db.istemci() as never, s.doktorId, 'Ayşe Yeşil\'in son muayenesinin özetini verir misin?')
    assert.equal(c.tur, 'tek', JSON.stringify(c))
    if (c.tur === 'tek') assert.equal(c.patientId, s.ayseId)
  })

  it('"Umutcan Türkoğlu\'nun doğum tarihini verir misin?" — doğru yazım çözülür', async () => {
    const c = await hastaninSozunuCoz(db.istemci() as never, s.doktorId, 'Umutcan Türkoğlu\'nun doğum tarihini verir misin?')
    assert.equal(c.tur, 'tek', JSON.stringify(c))
    if (c.tur === 'tek') {
      assert.equal(c.patientId, s.umutcanId)
      assert.equal(c.ad, 'Umutcan Türkoğlu')
    }
  })

  it('"Umutcan Türk oğlunun doğum tarihini verir misin?" — ASR soyadı ikiye böldüğünde de çözülür (ekran görüntüsü, Fish ASR)', async () => {
    const c = await hastaninSozunuCoz(db.istemci() as never, s.doktorId, 'Umutcan Türk oğlunun doğum tarihini verir misin?')
    assert.equal(c.tur, 'tek', JSON.stringify(c))
    if (c.tur === 'tek') {
      assert.equal(c.patientId, s.umutcanId)
      assert.equal(c.ad, 'Umutcan Türkoğlu')
    }
  })
})

/**
 * NOTYA-HASTA-EKRAN-ONAY-01 (level-2 fix, RCA 2026-12-10): when a doctor asks about a patient BY NAME, the resolver
 * must NOT silently pick the newest same-named record. In the live demo two "Neşe Genç" records existed and Ayşe
 * answered from the wrong one, which was not the record open on screen. Rules proven here:
 *   (a) more than one patient matches the name → ask (coklu), on-screen patient notwithstanding;
 *   (b) the single match differs from the on-screen patient → confirm (onay), never a silent switch;
 *   (c) single match == on-screen patient → answer directly (tek), behaviour unchanged;
 *   (d) with no on-screen patient supplied the resolver is unchanged (never asks a confirmation).
 */
describe('NOTYA-HASTA-EKRAN-ONAY-01 — adla çözülen hasta ekrandakiyle çelişince onay sorulur', () => {
  let doktorId: string
  let nese1: string
  let nese2: string
  let umutcanId: string
  let ayseId: string

  beforeEach(() => {
    db = new SahteVeritabani()
    doktorId = randomUUID()
    db.ekle('users', { id: doktorId, full_name: 'QA Hekim', specialty: 'pediatri' })
    const mk = (ad: string, dob: string) => {
      const id = db.ekle('patients', { doctor_id: doktorId, is_active: true, name_encrypted: encrypt(JSON.stringify({ ad })), dob_encrypted: encrypt(dob) }).id
      indeksle(doktorId, id, ad)
      return id
    }
    // İki aynı isimli kayıt — demo arızasının birebir karşılığı.
    nese1 = mk('Neşe Genç', '2018-02-01')
    nese2 = mk('Neşe Genç', '2020-09-15')
    umutcanId = mk('Umutcan Türkoğlu', '2019-04-10')
    ayseId = mk('Ayşe Yeşil', '2021-03-01')
  })

  it('(a) aynı adla iki hasta → ekranda biri açık olsa da coklu (hangisi?) sorulur, sessiz seçim yok', async () => {
    const c = await hastaninSozunuCoz(db.istemci() as never, doktorId, 'Neşe Genç\'in aşıları neler?', { ekrandakiHastaId: nese1, ekrandakiHastaAd: 'Neşe Genç' })
    assert.equal(c.tur, 'coklu', JSON.stringify(c))
    if (c.tur === 'coklu') assert.equal(c.adaylar.length, 2)
  })

  it('(b) adla çözülen tek hasta ekrandakinden farklıysa onay sorulur (sessiz geçiş yok)', async () => {
    const c = await hastaninSozunuCoz(db.istemci() as never, doktorId, 'Umutcan Türkoğlu\'nun aşıları neler?', { ekrandakiHastaId: ayseId, ekrandakiHastaAd: 'Ayşe Yeşil' })
    assert.equal(c.tur, 'onay', JSON.stringify(c))
    if (c.tur === 'onay') {
      assert.equal(c.patientId, umutcanId)
      assert.equal(c.ad, 'Umutcan Türkoğlu')
      assert.equal(c.ekrandakiId, ayseId)
      assert.equal(c.ekrandakiAd, 'Ayşe Yeşil')
      const soru = cozumKonus(c)
      assert.ok(soru && soru.includes('Ayşe Yeşil') && soru.includes('Umutcan Türkoğlu'), soru || '(boş)')
    }
  })

  it('(c) adla çözülen hasta ekrandakiyle aynıysa doğrudan cevaplanır (tek) — davranış değişmez', async () => {
    const c = await hastaninSozunuCoz(db.istemci() as never, doktorId, 'Umutcan Türkoğlu\'nun aşıları neler?', { ekrandakiHastaId: umutcanId, ekrandakiHastaAd: 'Umutcan Türkoğlu' })
    assert.equal(c.tur, 'tek', JSON.stringify(c))
    if (c.tur === 'tek') assert.equal(c.patientId, umutcanId)
  })

  it('(d) ekrandaki hasta verilmezse çözücü değişmez — onay asla sorulmaz', async () => {
    const c = await hastaninSozunuCoz(db.istemci() as never, doktorId, 'Umutcan Türkoğlu\'nun aşıları neler?')
    assert.equal(c.tur, 'tek', JSON.stringify(c))
    if (c.tur === 'tek') assert.equal(c.patientId, umutcanId)
  })
})
