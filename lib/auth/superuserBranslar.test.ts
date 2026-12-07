/**
 * NOTYA-SUPERUSER-BRANS-01 — izin listesinin kendi testi.
 *
 * Buradaki asıl iddia: liste TAM OLARAK iki doğrulanmış kimlikten ibaret. Listeye üçüncü
 * bir kimlik sessizce eklenirse ya da kontrol gevşetilirse (e-posta metnine düşmek,
 * büyük/küçük harf ya da parça eşleşmesi) bu dosya kırmızıya döner.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  SUPERUSER_BRANS_IDS,
  bransDegistirebilir,
  bransSecebilir,
  betaBransSecimiAcikMi,
  gecerliBransMi,
  bransSecenekleri,
} from './superuserBranslar'
import { BRANS_ETIKETLERI } from '@/lib/intake/bransSorulari'
import { SPECIALTIES } from '@/lib/doktor/specialties'
import { KLINIK_YENI_SLUGS, KLINIK_ETIKET, KLINIK_MUTTEFIK_SLUGS, muttefikMeslekMi, OZEL_BRANS_KATEGORI } from '@/lib/specialties/klinikDikey'
import { TIP_BRANSLARI_BASLIGI } from '@/lib/onboarding/kayitBransi'

const KAAN = 'c4989e29-a219-45b6-bf17-18e260e3c7f9'   // kaanari@mac.com
const GOKHAN = '94c4db57-8b89-4880-80be-143f88f4bcc1' // dr.gokhanmamur@gmail.com
const GOKHAN2 = '9030fe09-0a5f-484b-9cc9-3e1e1b0b5178' // dr.gokhan@notya.ai (günlük hesabı)

test('izin listesi tam olarak üç doğrulanmış kimlik', () => {
  assert.equal(SUPERUSER_BRANS_IDS.length, 3)
  assert.deepEqual([...SUPERUSER_BRANS_IDS].sort(), [GOKHAN, GOKHAN2, KAAN].sort())
})

test('yalnız o iki kimlik geçer', () => {
  assert.equal(bransDegistirebilir(KAAN), true)
  assert.equal(bransDegistirebilir(GOKHAN), true)
  assert.equal(bransDegistirebilir(GOKHAN2), true)
})

test('başka her hekim reddedilir', () => {
  const baskalari = [
    '419386d9-88b6-455b-a12a-ac422b0cd296', // sentetik QA hekimi
    'aaaaaaaa-0000-4000-8000-00000000d002',
    '00000000-0000-0000-0000-000000000000',
  ]
  for (const id of baskalari) assert.equal(bransDegistirebilir(id), false, id)
})

test('boş / bozuk girdi reddedilir — açık kapı yok', () => {
  for (const kotu of [null, undefined, '', '   ', 'kaanari@mac.com', 'undefined', 'null']) {
    assert.equal(bransDegistirebilir(kotu as string | null | undefined), false, String(kotu))
  }
  for (const kotu of [0, 1, true, {}, [], { id: KAAN }]) {
    assert.equal(bransDegistirebilir(kotu as unknown as string), false, JSON.stringify(kotu))
  }
})

test('kimlik eşleşmesi tam — parça ya da harf değişimi geçmez', () => {
  assert.equal(bransDegistirebilir(KAAN.toUpperCase()), false)
  assert.equal(bransDegistirebilir(KAAN.slice(0, 8)), false)
  assert.equal(bransDegistirebilir(KAAN + 'x'), false)
  assert.equal(bransDegistirebilir(`${KAAN},${GOKHAN}`), false)
})

test('branş doğrulaması kanonik kayıttan — 30 tıp branşı + 10 Özel Branş = 40, ikinci liste yok', () => {
  const kanonik = Object.keys(BRANS_ETIKETLERI)
  assert.deepEqual(kanonik.sort(), SPECIALTIES.map((s) => s.key).sort())
  for (const anahtar of kanonik) assert.equal(gecerliBransMi(anahtar), true, anahtar)
  assert.equal(gecerliBransMi('pediatri'), true)
  assert.equal(gecerliBransMi('kadin-hastaliklari-dogum'), true)
  // NOTYA-SUPERUSER-BRANS-01 (2026-12-07): the 10 Özel Branş canonical slugs are now switchable too —
  // Dr. Gökhan can pick any of them on one account without re-onboarding as klinik-uzman.
  for (const slug of KLINIK_YENI_SLUGS) assert.equal(gecerliBransMi(slug), true, slug)
  assert.equal(gecerliBransMi('sac-ekimi'), true)
  assert.equal(gecerliBransMi('fizyoterapi'), true)
})

test('uydurma / tehlikeli branş değerleri reddedilir', () => {
  for (const kotu of ['genel', 'kadin-dogum', 'Pediatri', '', null, undefined, 42, {}, '__proto__', 'constructor', 'toString']) {
    assert.equal(gecerliBransMi(kotu), false, String(kotu))
  }
})

test('açılır liste iki grup verir: 30 Tıp Branşı + 10 Özel Branş = 40, Türkçe etiketiyle', () => {
  const gruplar = bransSecenekleri()
  // İki grup, bu sırada: önce Tıp Branşları, altında Özel Branşlar.
  assert.deepEqual(gruplar.map((g) => g.baslik), [TIP_BRANSLARI_BASLIGI, OZEL_BRANS_KATEGORI])

  const tip = gruplar[0].secenekler
  const ozel = gruplar[1].secenekler
  assert.equal(tip.length, Object.keys(BRANS_ETIKETLERI).length) // 30
  assert.equal(ozel.length, KLINIK_YENI_SLUGS.length)            // 10

  const hepsi = [...tip, ...ozel]
  assert.equal(hepsi.length, 40)
  for (const s of hepsi) assert.equal(gecerliBransMi(s.anahtar), true, s.anahtar)

  // Tıp branşı etiketleri kanonik kayıttan.
  for (const s of tip) assert.equal(s.etiket, BRANS_ETIKETLERI[s.anahtar as keyof typeof BRANS_ETIKETLERI], s.anahtar)
  // Özel Branş etiketleri KLINIK_ETIKET'ten; 10 kanonik slug'ın tamamı var.
  for (const slug of KLINIK_YENI_SLUGS) {
    assert.ok(ozel.some((s) => s.anahtar === slug && s.etiket === KLINIK_ETIKET[slug]), slug)
  }
  assert.ok(tip.some((s) => s.anahtar === 'pediatri' && s.etiket === 'Pediatri (Çocuk Sağlığı)'))
  assert.ok(tip.some((s) => s.anahtar === 'kadin-hastaliklari-dogum' && s.etiket === 'Kadın Hastalıkları ve Doğum'))
})

test('seçici Türkçe alfabetik sıralı — sabitlenmiş / pediatri-önce öğe YOK (Kaan, 2026-12-07)', () => {
  const coll = new Intl.Collator('tr', { usage: 'sort' })
  const [tipGrup, ozelGrup] = bransSecenekleri()

  // Tıp Branşları: tam tr-alfabetik, pediatri başta değil.
  const tipEtiket = tipGrup.secenekler.map((s) => s.etiket)
  assert.deepEqual(tipEtiket, [...tipEtiket].sort((a, b) => coll.compare(a, b)), 'Tıp Branşları tr-alfabetik değil')
  assert.notEqual(tipGrup.secenekler[0].anahtar, 'pediatri')
  assert.notEqual(tipEtiket[0], 'Pediatri (Çocuk Sağlığı)')
  assert.equal(tipEtiket[0], 'Acil Tıp') // Acil < Aile < Anesteziyoloji… — tr-alfabetik ilk

  // Özel Branşlar da tam tr-alfabetik.
  const ozelEtiket = ozelGrup.secenekler.map((s) => s.etiket)
  assert.deepEqual(ozelEtiket, [...ozelEtiket].sort((a, b) => coll.compare(a, b)), 'Özel Branşlar tr-alfabetik değil')
})

test('BETA-BRANS-SECIM-01 — bayrak kapalıyken yalnız 3 superuser; açıkken her kimlikli hekim', () => {
  const onceki = process.env.NEXT_PUBLIC_BETA_BRANS_SECIM
  const NORMAL = '419386d9-88b6-455b-a12a-ac422b0cd296' // superuser OLMAYAN gerçekçi hekim kimliği

  // Kapalı (varsayılan): eski davranış — yalnız allow-list.
  delete process.env.NEXT_PUBLIC_BETA_BRANS_SECIM
  assert.equal(betaBransSecimiAcikMi(), false)
  assert.equal(bransSecebilir(KAAN), true)
  assert.equal(bransSecebilir(GOKHAN2), true)
  assert.equal(bransSecebilir(NORMAL), false)

  // Açık: kimliği doğrulanmış her hekim; superuser yolu yine çalışır; boş/bozuk yine reddedilir.
  process.env.NEXT_PUBLIC_BETA_BRANS_SECIM = '1'
  assert.equal(betaBransSecimiAcikMi(), true)
  assert.equal(bransSecebilir(KAAN), true)
  assert.equal(bransSecebilir(NORMAL), true)
  for (const kotu of [null, undefined, '', '   ']) {
    assert.equal(bransSecebilir(kotu as string | null | undefined), false, String(kotu))
  }

  // Beta YALNIZ seçici kapısını açar — superuser allow-list büyümez, gecerliBransMi değişmez.
  assert.equal(bransDegistirebilir(NORMAL), false)
  assert.equal(SUPERUSER_BRANS_IDS.length, 3)

  if (onceki === undefined) delete process.env.NEXT_PUBLIC_BETA_BRANS_SECIM
  else process.env.NEXT_PUBLIC_BETA_BRANS_SECIM = onceki
})

test('Özel Branştan müttefik seçilince tanı/tetkik kilidi (muttefikMeslekMi) korunur', () => {
  // Switcher'dan gelen müttefik slug'ları hekim yetkisi KAZANMAZ — kilit aynen klinik-uzman yolundaki gibi.
  for (const slug of KLINIK_MUTTEFIK_SLUGS) assert.equal(muttefikMeslekMi(slug), true, slug)
  // Hekim-klinik (ör. sac-ekimi) ve tıp branşı müttefik DEĞİLDİR.
  assert.equal(muttefikMeslekMi('sac-ekimi'), false)
  assert.equal(muttefikMeslekMi('pediatri'), false)
})
