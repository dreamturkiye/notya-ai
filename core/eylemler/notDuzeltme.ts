/**
 * AYSE-KAYIT-DUZENLEME-01 (Dr. Gökhan Mamur via Kaan, 2026-12-04) — Ayşe, hekimin AÇIK talimatı ve
 * ONAYI ile bir muayene notunun ICD-10 kodunu ekler / düzeltir.
 *
 * Mevcut mekanizmalar yeniden kullanılır — YENİ bir yazma yolu icat edilmez:
 *   • Araç/eylem defteri: bir tool_use → taslak → onay kartı → hekim dokununca calistir (core/eylemler/*).
 *   • Onaylı not güvenliği (spec §4): onaylı not SESSİZCE değişmez. Bu eylem T2'dir ve not'u yeniden
 *     İMZALAMAZ (not_onayla T3, yasaktır); yalnız icd10_codes alanını düzeltir, önceki değeri hem
 *     eylem_kayitlari.once'a (hazırlayan Ayşe / onaylayan hekim / zaman damgası) hem de
 *     not_duzenlemeleri'ne (alan bazlı önceki/sonraki) yazarak izlenebilir bırakır. approved_at'a
 *     dokunulmaz — onay korunur, değişiklik bir düzeltme/ektir.
 *
 * GUARDRAIL (spec §1/§2): kod YALNIZ hekimin Tanı (değerlendirme) bölümüne AÇIKÇA yazdığı tanı için
 * üretilir (`taniNotMetnindeVarMi`). Tanı notta yoksa hiçbir şey değişmez — Ayşe sorar. Hasta/muayene
 * belirsizse (aynı tanı birden çok muayenede, ya da tarih verilmemiş) disambiguate edilir; onaya kadar
 * hiçbir şey yazılmaz. Kod geçerli ICD-10 katalogundan (icd10Ara) seçilir; model vermediyse sunucu bulur,
 * bulamazsa sorar (uydurma yok).
 *
 * Yüzey kapsamı: METİN/konsült yüzeyleri (`danis`, `not`, `sohbet`) ve — AYSE-KAYIT-DUZENLEME-SES-01
 * (Kaan GO 2026-12-05) — gerçek zamanlı SESLİ asistan (`ses`). Sesli yüzeyde de yazma yalnız bir taslak
 * hazırlar; hekimin SESLİ onayı (lib/asistan/sesliOnay.ts) `eylemOnayla` ile aynı omurgadan commit eder.
 * Yanıt üretimi / model / TTS davranışı değişmedi; yalnız araç bu yüzeyde de sunulur. Kilitli ses yolu
 * (lib/asistan/ayseCevapla.ts) artık AracSuzgeci'ye `yuzey:'ses'` geçirir.
 */
import { semaYap } from './sema'
import type { AlanTanimi, EylemBaglami, EylemTanimi, HazirlikSonucu } from './types'
import { icd10Ara } from '@/lib/doktor/icd10Katalog'
import { icdKodlariBirlestir, taniKoduileEslesirMi, taniNotMetnindeVarMi, type IcdKodu } from '@/lib/doktor/icdTani'

function eylem<V = Record<string, unknown>>(t: Omit<EylemTanimi<V>, 'sema'>): EylemTanimi<V> {
  return { ...t, sema: semaYap<V>(t.alanlar) } as EylemTanimi<V>
}

const ICD_RE = /^[A-TV-Z]\d{1,2}(?:\.\d{1,4})?[A-Za-z]?$/

interface NotSatiri {
  id: string
  content_degerlendirme: string | null
  content_tani: string | null
  icd10_codes: unknown
  approved_at: string | null
  created_at: string | null
}

/** Bu hekimin, bu hastaya ait (arşivlenmemiş) muayene notları — en yeni önce. doctor_id VE patient_id
 *  aynı sorguda (HASTA-IZOLASYON-01: sessions!inner embed + eq patient_id). */
async function hastaNotlari(ctx: EylemBaglami): Promise<NotSatiri[]> {
  const { data } = await ctx.supabase
    .from('notes')
    .select('id, content_degerlendirme, content_tani, icd10_codes, approved_at, created_at, sess:sessions!inner(patient_id, archived_at)')
    .eq('doctor_id', ctx.doktorId)
    .eq('sess.patient_id', ctx.hasta.id)
    .is('sess.archived_at', null)
    .order('created_at', { ascending: false })
    .limit(10)
  return ((data || []) as unknown[]).map((r) => {
    const o = r as Record<string, unknown>
    return {
      id: String(o.id),
      content_degerlendirme: (o.content_degerlendirme as string | null) ?? null,
      content_tani: (o.content_tani as string | null) ?? null,
      icd10_codes: o.icd10_codes,
      approved_at: (o.approved_at as string | null) ?? null,
      created_at: (o.created_at as string | null) ?? null,
    }
  })
}

const taniBolumu = (n: NotSatiri) => `${n.content_degerlendirme || ''}\n${n.content_tani || ''}`
const mevcutKodlar = (n: NotSatiri): IcdKodu[] => (Array.isArray(n.icd10_codes) ? (n.icd10_codes as IcdKodu[]) : [])

const ALANLAR: AlanTanimi[] = [
  { anahtar: 'tani', etiket: 'Tanı', tip: 'metin', zorunlu: true, aciklama: 'The diagnosis EXACTLY as the doctor wrote it in the note\'s Tanı (değerlendirme) section. Do NOT call this tool for a diagnosis that is only inferred from an exam finding or that the doctor did not actually write in Tanı.' },
  { anahtar: 'icd_kodu', etiket: 'ICD-10 kodu', tip: 'metin', aciklama: 'The correct ICD-10 code for this diagnosis, from the valid ICD-10 catalogue (e.g. "J18.9"). If you are not sure, leave empty — the system looks it up and asks the doctor.' },
  { anahtar: 'icd_aciklama', etiket: 'ICD açıklaması', tip: 'metin', aciklama: 'Turkish description of the code (e.g. "Pnömoni, tanımlanmamış"). Leave empty if unsure.' },
  { anahtar: 'muayene_tarihi', etiket: 'Muayene tarihi', tip: 'tarih', aciklama: 'The exam date, ONLY if the doctor named one — used to pick which exam when the diagnosis appears in more than one.' },
  // Sunucuda çözülür — modele ve karta verilmez.
  { anahtar: 'not_id', etiket: 'Muayene kaydı', tip: 'metin', sunucu: true, gizli: true },
  { anahtar: 'onceki_kod', etiket: 'Düzeltilen kod', tip: 'metin', sunucu: true, gizli: true },
]

export const ICD_EKLE = eylem({
  anahtar: 'icd_ekle',
  etiket: 'ICD kodu ekle / düzelt',
  aciklama:
    'Bir muayene notuna, Tanı (değerlendirme) bölümünde YAZILI bir tanı için eksik ICD-10 kodunu ekler ya da yanlış kodu düzeltir. Tanı o notun Tanı bölümünde yazılı değilse çalışmaz. Onaylı notu yeniden imzalamaz; düzeltmeyi önceki/sonraki olarak izlenebilir biçimde işler.',
  alanlar: ALANLAR,
  zorunlu: ['tani'],
  kademe: 'T2',
  branslar: 'hepsi',
  // AYSE-KAYIT-DUZENLEME-01 + -SES-01: metin/konsült yüzeyleri ve sesli asistan (sesli onaydan sonra yazar).
  yuzeyler: ['danis', 'not', 'sohbet', 'ses'],
  basariSozu: 'Eklendi Hocam — ICD kodu muayene notuna işlendi.',
  makullukKontrol: (_ctx, v) => {
    const kod = String(v.icd_kodu || '').trim()
    if (kod && !ICD_RE.test(kod)) return `ICD kodu geçerli görünmüyor (${kod}). Lütfen kontrol edin.`
    return null
  },
  hazirla: async (ctx, v): Promise<HazirlikSonucu> => {
    const tani = String(v.tani || '').trim()
    if (!tani) return { soru: 'Hangi tanının ICD kodunu ekleyeyim Hocam?' }

    const notlar = await hastaNotlari(ctx)
    if (!notlar.length) return { soru: `${ctx.hasta.ad} için bir muayene notu bulamadım Hocam.` }

    let havuz = notlar
    if (v.muayene_tarihi) {
      const g = String(v.muayene_tarihi).slice(0, 10)
      havuz = notlar.filter((n) => String(n.created_at || '').slice(0, 10) === g)
      if (!havuz.length) return { soru: `${g} tarihli bir muayene bulamadım Hocam; hangi muayene?` }
    }

    // GUARDRAIL §2: tanı, notun Tanı bölümünde AÇIKÇA yazılı olmalı — yoksa hiçbir şey değiştirme, sor.
    const taniliOlanlar = havuz.filter((n) => taniNotMetnindeVarMi(tani, taniBolumu(n)))
    if (!taniliOlanlar.length) {
      return { soru: `"${tani}" tanısını ${ctx.hasta.ad} için muayene notlarının Tanı bölümünde göremedim Hocam — bu tanıyı yazmış mıydınız, yoksa başka bir ifadeyle mi geçiyor?` }
    }
    if (taniliOlanlar.length > 1) {
      const liste = taniliOlanlar.slice(0, 5).map((n, i) => `${i + 1}. ${String(n.created_at || '').slice(0, 10)}`).join(', ')
      return { soru: `"${tani}" birden çok muayenede var Hocam: ${liste}. Hangisine ekleyeyim? (tarihi söyleyin)` }
    }

    const hedef = taniliOlanlar[0]
    const mevcut = mevcutKodlar(hedef)

    let kod = String(v.icd_kodu || '').trim()
    let aciklama = String(v.icd_aciklama || '').trim()
    if (!kod) {
      // Katalogdan (icd10) bul — model kodu vermediyse. Bulunamazsa uydurma; hekime sor.
      try {
        const sonuclar = await icd10Ara(tani)
        if (sonuclar[0]?.kod) { kod = String(sonuclar[0].kod).trim(); aciklama = aciklama || String(sonuclar[0].turkceAciklama || '').trim() }
      } catch { /* arama başarısız → aşağıda sorulur */ }
      if (!kod) return { soru: `"${tani}" için uygun bir ICD-10 kodu bulamadım Hocam; kodu söyler misiniz?` }
    }

    // Bu tanı için zaten FARKLI bir kod varsa, bu bir düzeltmedir — onu değiştirilecek kod olarak işaretle.
    const eslesen = mevcut.find((k) => taniKoduileEslesirMi(tani, k))
    const onceki_kod = eslesen && String(eslesen.code || '').toUpperCase() !== kod.toUpperCase() ? String(eslesen.code || '') : ''

    return { veri: { ...v, tani, icd_kodu: kod, icd_aciklama: aciklama, not_id: hedef.id, onceki_kod } }
  },
  mukerrerKontrol: async (ctx, v) => {
    const notId = String(v.not_id || '')
    const kod = String(v.icd_kodu || '').trim()
    if (!notId || !kod) return null
    const { data } = await ctx.supabase
      .from('notes')
      .select('icd10_codes, sess:sessions!inner(patient_id)')
      .eq('id', notId).eq('doctor_id', ctx.doktorId).eq('sess.patient_id', ctx.hasta.id)
      .maybeSingle()
    const mevcut = Array.isArray(data?.icd10_codes) ? (data!.icd10_codes as IcdKodu[]) : []
    if (!String(v.onceki_kod || '') && mevcut.some((k) => String(k.code || '').toUpperCase() === kod.toUpperCase())) {
      return `Bu ICD kodu (${kod}) bu muayene notunda zaten var.`
    }
    return null
  },
  calistir: async (ctx, v) => {
    const notId = String(v.not_id || '')
    const kod = String(v.icd_kodu || '').trim()
    if (!notId || !kod) throw new Error('ICD kodu ya da muayene kaydı eksik.')

    // HASTA-IZOLASYON-01: not id + doctor_id + patient (sessions!inner) aynı sorguda.
    const { data } = await ctx.supabase
      .from('notes')
      .select('id, icd10_codes, approved_at, sess:sessions!inner(patient_id, archived_at)')
      .eq('id', notId).eq('doctor_id', ctx.doktorId).eq('sess.patient_id', ctx.hasta.id).is('sess.archived_at', null)
      .maybeSingle()
    if (!data) throw new Error('Muayene bulunamadı.')

    const once = Array.isArray((data as Record<string, unknown>).icd10_codes) ? ((data as Record<string, unknown>).icd10_codes as IcdKodu[]) : []
    const temizlenmis = v.onceki_kod
      ? once.filter((k) => String(k.code || '').toUpperCase() !== String(v.onceki_kod).toUpperCase())
      : once
    const yeni: IcdKodu = { code: kod, description_tr: String(v.icd_aciklama || '').trim(), is_primary: temizlenmis.length === 0 }
    const sonra = icdKodlariBirlestir(temizlenmis, [yeni])
      .map((k) => ({ code: String(k.code || '').trim(), description_tr: String(k.description_tr || k.description || '').trim(), is_primary: !!k.is_primary }))
      .filter((k) => k.code)
      .slice(0, 15)

    // approved_at'a DOKUNULMAZ: onaylı not imzalı kalır, bu bir düzeltme/ektir (spec §4).
    const { error } = await ctx.supabase.from('notes').update({ icd10_codes: sonra }).eq('id', notId).eq('doctor_id', ctx.doktorId)
    if (error) {
      console.error('[eylem] icd_ekle yazılamadı', error.message)
      throw new Error('ICD kodu nota işlenemedi.')
    }

    // İzlenebilirlik: alan bazlı önceki/sonraki (eylem_kayitlari ayrıca hazırlayan/onaylayan/zaman tutar).
    await ctx.supabase.from('not_duzenlemeleri').insert({
      note_id: notId, doctor_id: ctx.doktorId, alan: 'icd10_codes',
      onceki: JSON.stringify(once).slice(0, 2000), sonraki: JSON.stringify(sonra).slice(0, 2000),
    }).then(() => {}, () => { /* öğrenme/denetim logu kritik değil */ })

    return {
      hedefTablo: 'notes',
      hedefId: notId,
      once: { icd10_codes: once },
      sonra: { icd10_codes: sonra },
      ilgiliSekme: { etiket: 'Muayene notunda gör', yol: `/dashboard/doktor/notlar/${notId}` },
    }
  },
})

export const NOT_DUZELTME_EYLEMLERI: EylemTanimi[] = [ICD_EKLE] as EylemTanimi[]
