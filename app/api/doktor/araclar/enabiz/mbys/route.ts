/**
 * MBYS-YARDIMCI-01 — Gün sonu MBYS kuyruğu; SEKRETER-01 (Kaan, 2026-11-30) — Günün MBYS listesi.
 * pratikOturum: the ön büro sees the list and may hand over identity (MBYS lets assistants register a waiting patient).
 * The muayene part, the per-item list and "Bildirildi / Hata" marks need the full MBYS right: the doctor, or a secretary
 * whose doctor turned on "MBYS bildirimini benim adıma yapabilir" (lib/enabiz/mbys/yetki.ts). Switch off = exactly the
 * behaviour before SEKRETER-01 (identity only; Aktarıldı / Kaydettim on the muayene).
 *
 *   GET  ?gun=YYYY-MM-DD   → the day's closed (approved) visits with status + what is missing (no identity numbers);
 *                            with the full right also every item of each visit (kalemler) with status and who set it
 *   GET  ?sayac=1          → number of today's items not yet Bildirildi (menu badge; full right only, else 403)
 *   GET  ?notId=…          → one visit's MBYS record for the helper + clipboard text + field groups in MBYS order
 *   GET  ?hastaId=…        → per-visit MBYS status of one patient (patient file) + who set it
 *   POST { islem: 'durum', notId, durum: 'aktarildi' | 'kaydedildi' | 'bildirildi' | 'hata', kalem?, hataNotu? }
 *   POST { islem: 'kimlik', hastaId, kimlik }
 *   POST { islem: 'ayar', muayeneTuru, vakaTuru }
 *
 * HASTA-IZOLASYON: every note / session / patient id is matched to the doctor before it is used. No request to any
 * Ministry address — the browser helper fills the form in the user's own browser on the user's click.
 * Audit: every status change is appended to mbys_bildirim_gunlugu ('durum_degisti') with who did it and for which doctor.
 */
import { NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { pratikOturum } from '@/lib/doktor/pratikOturum'
import { assertReceteYetkili } from '@/lib/doktor/receteYetkisi'
import { hastaSahibiMi, seansSahibi } from '@/lib/doktor/hastaSahipligi'
import { hastaAdiCoz } from '@/lib/doktor/hastaCozumleyici'
import { arsivsizNotlar, arsivsizSeanslar } from '@/lib/doktor/arsiv'
import { encrypt } from '@/lib/security/encryption'
import {
  mbysAyarCoz,
  mbysDurum,
  mbysDurumCoz,
  mbysDuzMetin,
  mbysKontrol,
  type MbysAyar,
} from '@/lib/enabiz/mbys/kontrol'
import { mbysKayitKur, mbysKayitTuruCoz, mbysCinsiyetCoz, mbysTarihCoz, type MbysKimlikEk } from '@/lib/enabiz/mbys/kayit'
import { NOT_ALANLARI, KILIT_EKSIK, ayarOku, hastaBilgileri, notKaydiHazirla, yapanEtiketleri } from '@/lib/enabiz/mbys/sunucu'
import { mbysTamYetki, MBYS_YETKI_YOK_MESAJI } from '@/lib/enabiz/mbys/yetki'
import {
  GUNLUK_DURUM_AD,
  MBYS_KALEM_AD,
  bildirilmemisSayisi,
  durumGecisi,
  gunlukDurum,
  kayitliDurumCoz,
  mbysAlanGruplari,
  mbysKalemCoz,
  vizitKalemleri,
  type GunlukDurum,
  type MbysKalem,
} from '@/lib/enabiz/mbys/gunlukListe'

export const dynamic = 'force-dynamic'

type Sb = SupabaseClient

const bulunamadi = () => NextResponse.json({ error: 'Hasta bulunamadı.' }, { status: 404 })
/** Turkey is UTC+3 all year. */
function trGunAraligi(gun: string): { bas: string; son: string; gun: string } {
  const simdiTr = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10)
  const g = /^\d{4}-\d{2}-\d{2}$/.test(gun) ? gun : simdiTr
  const bas = new Date(`${g}T00:00:00+03:00`)
  return { gun: g, bas: bas.toISOString(), son: new Date(bas.getTime() + 86400e3).toISOString() }
}

function saatTr(iso: unknown): string {
  const d = new Date(String(iso || ''))
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' })
}

type AktSatiri = { note_id: string; kalem?: string | null; durum: string; hata_notu?: string | null; yapan_id?: string | null; yapan_rol?: string | null; updated_at?: string | null }

const AKT_ALANLARI = 'note_id, kalem, durum, hata_notu, yapan_id, yapan_rol, updated_at'

/** A row written before migration 222 has no kalem: it is the muayene. */
const kalemi = (a: { kalem?: string | null }): MbysKalem => mbysKalemCoz(a.kalem) ?? 'muayene'

/** SEKRETER-10: how far back the "Önceki günlerden" reminder looks (days before today, Türkiye time). */
const ONCEKI_GUN_SINIRI = 30

const trGun = (iso: unknown): string => new Date(new Date(String(iso)).getTime() + 3 * 3600e3).toISOString().slice(0, 10)

/**
 * Approved visits of THIS doctor in [bas, son) and their items. Batched: notes → sessions → (patients, documents,
 * statuses) in parallel; no per-visit query (performans bütçesi). `hastalarTam` = also decrypt what the MBYS record
 * needs (the list); without it only ownership + e-Nabız refusal are read (badge, reminders).
 */
async function aralikVerisi(supabase: Sb, doktorId: string, bas: string, son: string, hastalarTam: boolean, sinir: number) {
  const { data: notlarHam } = await arsivsizNotlar(supabase, `${NOT_ALANLARI}, content_ilaclar`)
    .eq('doctor_id', doktorId)
    .not('approved_at', 'is', null)
    .gte('created_at', bas)
    .lt('created_at', son)
    .order('created_at', { ascending: true })
    .limit(sinir)
  const notlar = (notlarHam || []) as unknown as Record<string, unknown>[]
  const seansIds = [...new Set(notlar.map((n) => String(n.session_id)))]
  const { data: seanslar } = seansIds.length
    ? await arsivsizSeanslar(supabase, 'id, patient_id').eq('doctor_id', doktorId).in('id', seansIds)
    : { data: [] as Record<string, unknown>[] }
  const seansHasta = new Map(((seanslar || []) as unknown as { id: string; patient_id: string | null }[]).map((s) => [String(s.id), s.patient_id ? String(s.patient_id) : '']))
  const hastaIds = [...new Set([...seansHasta.values()].filter(Boolean))]
  const notIds = notlar.map((n) => String(n.id))
  const [hastalar, sahipler, belgeQ, aktQ] = await Promise.all([
    hastalarTam ? hastaBilgileri(supabase, doktorId, hastaIds) : Promise.resolve(null),
    // Light ownership read for the badge / reminders (no decryption).
    !hastalarTam && hastaIds.length
      ? supabase.from('patients').select('id, enabiz_gonderilmesin').eq('doctor_id', doktorId).in('id', hastaIds)
      : Promise.resolve({ data: [] as { id: string; enabiz_gonderilmesin?: boolean }[] }),
    hastaIds.length
      ? supabase.from('belgeler').select('patient_id, tur, created_at').eq('ulke', 'tr').eq('doctor_id', doktorId).in('patient_id', hastaIds).gte('created_at', bas).lt('created_at', son).limit(sinir * 3)
      : Promise.resolve({ data: [] as Record<string, unknown>[] }),
    notIds.length
      ? supabase.from('mbys_aktarimlar').select(AKT_ALANLARI).eq('doctor_id', doktorId).in('note_id', notIds)
      : Promise.resolve({ data: [] as AktSatiri[] }),
  ])
  // Owned patients who allow e-Nabız sharing (a refusing patient has nothing to report).
  const sahip = hastalar
    ? new Set([...hastalar.entries()].filter(([, h]) => !h.kilit).map(([id]) => id))
    : new Set(((sahipler.data || []) as { id: string; enabiz_gonderilmesin?: boolean }[]).filter((p) => p.enabiz_gonderilmesin !== true).map((p) => String(p.id)))
  // A document joins the patient's latest visit OF THAT DAY that started before it (else that day's first visit).
  const belgeTurleri = new Map<string, string[]>()
  for (const b of (belgeQ.data || []) as { patient_id: string; tur: string; created_at: string }[]) {
    const gunu = trGun(b.created_at)
    const adaylar = notlar.filter((n) => seansHasta.get(String(n.session_id)) === String(b.patient_id) && trGun(n.created_at) === gunu)
    if (!adaylar.length) continue
    const once = adaylar.filter((n) => String(n.created_at) <= String(b.created_at))
    const hedef = String((once.length ? once[once.length - 1] : adaylar[0]).id)
    belgeTurleri.set(hedef, [...(belgeTurleri.get(hedef) || []), String(b.tur)])
  }
  const akt = new Map<string, AktSatiri>()
  for (const a of (aktQ.data || []) as AktSatiri[]) akt.set(`${a.note_id}:${kalemi(a)}`, a)
  return { notlar, seansHasta, hastalar, sahip, belgeTurleri, akt }
}

/** One day's data (the list). */
async function gunVerisi(supabase: Sb, doktorId: string, gunQ: string, hastalarTam: boolean) {
  const { gun, bas, son } = trGunAraligi(gunQ)
  return { gun, ...(await aralikVerisi(supabase, doktorId, bas, son, hastalarTam, 200)) }
}

type Ozet = { bugun: number; onceki: { sayi: number; enEskiGun: string | null; gunSiniri: number } }

/**
 * SEKRETER-10: items not yet Bildirildi — today, and on the previous ONCEKI_GUN_SINIRI days with the oldest such day.
 * ONE batched read over the whole window (notes by the doctor_id index, then three parallel reads), no decryption.
 */
async function bildirilmemisOzeti(supabase: Sb, doktorId: string): Promise<Ozet> {
  const bugun = trGunAraligi('')
  const bas = new Date(new Date(bugun.bas).getTime() - ONCEKI_GUN_SINIRI * 86400e3).toISOString()
  const v = await aralikVerisi(supabase, doktorId, bas, bugun.son, false, 2000)
  const o: Ozet = { bugun: 0, onceki: { sayi: 0, enEskiGun: null, gunSiniri: ONCEKI_GUN_SINIRI } }
  for (const n of v.notlar) {
    const hastaId = v.seansHasta.get(String(n.session_id)) || ''
    if (!hastaId || !v.sahip.has(hastaId)) continue
    const kalemler = vizitKalemleri({ ilaclar: n.content_ilaclar, belgeTurleri: v.belgeTurleri.get(String(n.id)) || [] })
    const acik = bildirilmemisSayisi(kalemler.map((k) => ({ durum: gunlukDurum(v.akt.get(`${n.id}:${k}`)?.durum) })))
    if (!acik) continue
    const gun = trGun(n.created_at)
    if (gun === bugun.gun) { o.bugun += acik; continue }
    o.onceki.sayi += acik
    if (!o.onceki.enEskiGun || gun < o.onceki.enEskiGun) o.onceki.enEskiGun = gun
  }
  return o
}

export async function GET(req: NextRequest) {
  const oturum = await pratikOturum(req)
  if ('hata' in oturum) return oturum.hata
  const { supabase, doktorId, rol, personelId } = oturum
  // OZELBRANS-RECETE-ROUTE-LOCK: MBYS/e-Nabız müttefik için kapalı (29.03.2025 md.16).
  const receteEngel = await assertReceteYetkili(supabase, doktorId)
  if (receteEngel) return receteEngel
  const sp = req.nextUrl.searchParams
  const notIdQ = String(sp.get('notId') || '').trim()
  const hastaIdQ = String(sp.get('hastaId') || '').trim()
  // SEKRETER-01: the muayene part goes to the doctor and to a secretary whose switch is on — nobody else.
  const tamYetki = await mbysTamYetki(supabase, { rol, doktorId, personelId })
  const muayeneDahil = tamYetki

  // ── Menu badge / Ana Sayfa reminder: today's and earlier days' items not yet Bildirildi (SEKRETER-10) ──
  if (sp.get('sayac') === '1') {
    if (!tamYetki) return NextResponse.json({ error: MBYS_YETKI_YOK_MESAJI }, { status: 403 })
    const o = await bildirilmemisOzeti(supabase, doktorId)
    return NextResponse.json({ gun: trGunAraligi('').gun, sayi: o.bugun, onceki: o.onceki, toplam: o.bugun + o.onceki.sayi })
  }

  const ayar = await ayarOku(supabase, doktorId)

  // ── One visit's record (the helper's input) ──
  if (notIdQ) {
    const r = await notKaydiHazirla(supabase, doktorId, notIdQ, muayeneDahil)
    if (!r) return bulunamadi()
    return NextResponse.json({
      notId: notIdQ,
      hastaId: r.hastaId,
      hastaAd: r.hastaAd,
      durum: r.durum,
      eksikler: r.eksikler,
      // A patient who refused e-Nabız sharing gets no record at all.
      kayit: r.kayit,
      metin: r.metin,
      // SEKRETER-01: the same record split into MBYS screen groups for one-tap copies.
      gruplar: r.kayit ? mbysAlanGruplari(r.kayit) : [],
      rol,
      tamYetki,
    })
  }

  // ── One patient's per-visit status (patient file) ──
  if (hastaIdQ) {
    if (!(await hastaSahibiMi(supabase, doktorId, hastaIdQ))) return bulunamadi()
    const [{ data: hasta }, { data }] = await Promise.all([
      supabase.from('patients').select('name_encrypted').eq('id', hastaIdQ).eq('doctor_id', doktorId).maybeSingle(),
      supabase.from('mbys_aktarimlar').select(AKT_ALANLARI).eq('doctor_id', doktorId).eq('patient_id', hastaIdQ),
    ])
    const satirlar = ((data || []) as AktSatiri[]).filter((r) => kalemi(r) === 'muayene')
    const etiketler = await yapanEtiketleri(supabase, doktorId, satirlar)
    const durumlar: Record<string, string> = {}
    const kimler: Record<string, string> = {}
    for (const r of satirlar) {
      const d = mbysDurumCoz(r.durum)
      if (d) durumlar[String(r.note_id)] = d
      if (r.durum === 'hata') durumlar[String(r.note_id)] = 'hata'
      if (r.yapan_id && etiketler.get(String(r.yapan_id))) kimler[String(r.note_id)] = String(etiketler.get(String(r.yapan_id)))
    }
    return NextResponse.json({ hastaId: hastaIdQ, hastaAd: hastaAdiCoz(hasta?.name_encrypted as string), durumlar, kimler })
  }

  // ── The day's list ──
  const [v, ozet] = await Promise.all([
    gunVerisi(supabase, doktorId, String(sp.get('gun') || ''), true),
    tamYetki ? bildirilmemisOzeti(supabase, doktorId) : Promise.resolve(null),
  ])
  const etiketler = tamYetki ? await yapanEtiketleri(supabase, doktorId, [...v.akt.values()]) : new Map<string, string>()
  const satirlar = []
  let bildirilmemis = 0
  for (const n of v.notlar) {
    const hastaId = v.seansHasta.get(String(n.session_id)) || ''
    const h = hastaId ? v.hastalar?.get(hastaId) : undefined
    // A session whose patient is not this doctor's never reaches the list (HASTA-IZOLASYON).
    if (!h) continue
    const kayit = mbysKayitKur({ hastaAd: h.ad, dogum: h.dogum, cinsiyet: h.cinsiyet, kartTc: h.kartTc, form: h.form, ek: h.ek, not: n, ayar, muayeneDahil })
    const eksikler = [...(h.kilit ? [KILIT_EKSIK] : []), ...mbysKontrol(kayit)]
    const muayeneAkt = v.akt.get(`${n.id}:muayene`)
    const satir: Record<string, unknown> = {
      notId: String(n.id),
      hastaId,
      hastaAd: h.ad,
      saat: saatTr(n.created_at),
      durum: mbysDurum(eksikler, mbysDurumCoz(muayeneAkt?.durum)),
      eksikler,
      kilit: h.kilit,
      // The identity editor opens pre-filled; numbers are not sent in the list (only per record on demand).
      kimlik: { kayitTuru: kayit.kayitTuru, ad: kayit.kimlik.ad, soyad: kayit.kimlik.soyad, cinsiyet: kayit.kimlik.cinsiyet, dogumTarihi: kayit.kimlik.dogumTarihi, uyruk: kayit.kimlik.uyruk },
    }
    if (tamYetki) {
      const kalemler = vizitKalemleri({ ilaclar: n.content_ilaclar, belgeTurleri: v.belgeTurleri.get(String(n.id)) || [] }).map((k) => {
        const a = v.akt.get(`${n.id}:${k}`)
        const durum: GunlukDurum = gunlukDurum(a?.durum)
        return {
          kalem: k,
          ad: MBYS_KALEM_AD[k],
          durum,
          durumAd: GUNLUK_DURUM_AD[durum],
          hataNotu: durum === 'hata' ? String(a?.hata_notu || '') : '',
          yapan: a?.yapan_id ? etiketler.get(String(a.yapan_id)) || '' : '',
          zaman: a?.updated_at ? saatTr(a.updated_at) : '',
        }
      })
      // A patient who refused e-Nabız sharing has nothing to report: no open item for the reminder either.
      if (!h.kilit) bildirilmemis += bildirilmemisSayisi(kalemler)
      satir.kalemler = kalemler
    }
    satirlar.push(satir)
  }
  return NextResponse.json({
    gun: v.gun, ayar, rol, tamYetki, satirlar,
    // bildirilmemis = the shown day; bugun / onceki = relative to today (SEKRETER-10), whatever day is shown.
    ...(ozet ? { ozet: { bildirilmemis, bugun: ozet.bugun, onceki: ozet.onceki } } : {}),
  })
}

const KIMLIK_ALANLARI = ['tcKimlikNo', 'pasaportNo', 'sahisNo', 'ad', 'soyad', 'uyruk'] as const

export async function POST(req: NextRequest) {
  const oturum = await pratikOturum(req)
  if ('hata' in oturum) return oturum.hata
  const { supabase, doktorId, rol, personelId, user } = oturum
  // OZELBRANS-RECETE-ROUTE-LOCK: MBYS/e-Nabız müttefik için kapalı (29.03.2025 md.16).
  const receteEngel = await assertReceteYetkili(supabase, doktorId)
  if (receteEngel) return receteEngel
  const govde = (await req.json().catch(() => ({}))) as Record<string, unknown>
  const islem = String(govde.islem || '')
  const simdi = new Date().toISOString()

  if (islem === 'durum') {
    const notId = String(govde.notId || '').trim()
    const durum = kayitliDurumCoz(govde.durum)
    const kalem = govde.kalem === undefined ? 'muayene' : mbysKalemCoz(govde.kalem)
    if (!durum || !kalem) return NextResponse.json({ error: 'Geçersiz durum.' }, { status: 400 })
    // SEKRETER-01: without the full MBYS right only what existed before stays open (muayene: Aktarıldı / Kaydettim).
    const tamYetki = await mbysTamYetki(supabase, { rol, doktorId, personelId })
    if (!tamYetki && (kalem !== 'muayene' || durum === 'hata')) {
      return NextResponse.json({ error: MBYS_YETKI_YOK_MESAJI }, { status: 403 })
    }
    const { data: not } = await supabase.from('notes').select('id, session_id, content_ilaclar, created_at').eq('id', notId).eq('doctor_id', doktorId).maybeSingle()
    if (!not) return bulunamadi()
    const seans = await seansSahibi(supabase, doktorId, String(not.session_id))
    if (!seans?.patient_id) return bulunamadi()
    const hastaId = String(seans.patient_id)
    if (kalem !== 'muayene') {
      // The item must be one this visit really has (a reçete in the note, or a document registered that day).
      const g = new Date(new Date(String(not.created_at)).getTime() + 3 * 3600e3).toISOString().slice(0, 10)
      const { bas, son } = trGunAraligi(g)
      const { data: belgeler } = await supabase.from('belgeler').select('tur').eq('ulke', 'tr').eq('doctor_id', doktorId).eq('patient_id', hastaId).gte('created_at', bas).lt('created_at', son).limit(100)
      const var_ = vizitKalemleri({ ilaclar: not.content_ilaclar, belgeTurleri: ((belgeler || []) as { tur: string }[]).map((b) => String(b.tur)) })
      if (!var_.includes(kalem)) return NextResponse.json({ error: 'Bu vizitte böyle bir kayıt yok.' }, { status: 404 })
    }
    const { data: mevcut } = await supabase.from('mbys_aktarimlar').select('durum').eq('doctor_id', doktorId).eq('note_id', notId).eq('kalem', kalem).maybeSingle()
    if (!durumGecisi(gunlukDurum((mevcut as { durum?: string } | null)?.durum), durum)) {
      return NextResponse.json({ error: 'Bildirilmiş bir kayıt yalnız “Hata” olarak işaretlenebilir.' }, { status: 409 })
    }
    const hataNotu = durum === 'hata' ? String(govde.hataNotu ?? '').replace(/\s+/g, ' ').trim().slice(0, 200) : null
    const satir: Record<string, unknown> = {
      doctor_id: doktorId, patient_id: hastaId, note_id: notId, kalem, durum, updated_at: simdi,
      yapan_id: user.id, yapan_rol: rol, hata_notu: hataNotu, hata_at: durum === 'hata' ? simdi : null,
    }
    if (durum === 'aktarildi') satir.aktarildi_at = simdi
    else if (durum === 'kaydedildi') satir.kaydedildi_at = simdi
    // Audit first (append-only, fail closed): who, for which doctor, which visit and item, which status, when.
    // No free text and no clinical data in the trail.
    const { error: gunlukHatasi } = await supabase.from('mbys_bildirim_gunlugu').insert({
      doctor_id: doktorId, patient_id: hastaId, note_id: notId, olay: 'durum_degisti', kanal: null, payload_hash: null,
      onay_id: null, eksik_alanlar: [], gonderildi: false, yapan_id: user.id, yapan_rol: rol, kalem, durum,
    })
    if (gunlukHatasi) return NextResponse.json({ error: 'Denetim kaydı yazılamadı; durum değişmedi.' }, { status: 500 })
    const { error } = await supabase.from('mbys_aktarimlar').upsert(satir, { onConflict: 'doctor_id,note_id,kalem' })
    if (error) return NextResponse.json({ error: 'Durum kaydedilemedi.' }, { status: 500 })
    const yapan = (await yapanEtiketleri(supabase, doktorId, [{ yapan_id: user.id, yapan_rol: rol }])).get(user.id) || ''
    return NextResponse.json({ ok: true, notId, kalem, durum: mbysDurumCoz(durum) ?? durum, gunlukDurum: gunlukDurum(durum), yapan })
  }

  if (islem === 'kimlik') {
    const hastaId = String(govde.hastaId || '').trim()
    if (!(await hastaSahibiMi(supabase, doktorId, hastaId))) return bulunamadi()
    const g = (govde.kimlik && typeof govde.kimlik === 'object' ? govde.kimlik : {}) as Record<string, unknown>
    const ek: MbysKimlikEk = { kayitTuru: mbysKayitTuruCoz(g.kayitTuru) }
    for (const k of KIMLIK_ALANLARI) {
      const v = String(g[k] ?? '').trim().slice(0, 80)
      if (v) ek[k] = k === 'tcKimlikNo' ? v.replace(/\D/g, '') : v
    }
    const cins = mbysCinsiyetCoz(g.cinsiyet)
    if (cins) ek.cinsiyet = cins
    const dogum = mbysTarihCoz(g.dogumTarihi)
    if (dogum) ek.dogumTarihi = dogum
    const { error } = await supabase
      .from('mbys_hasta_kimlik')
      .upsert({ doctor_id: doktorId, patient_id: hastaId, kimlik_encrypted: encrypt(JSON.stringify(ek)), updated_at: simdi }, { onConflict: 'doctor_id,patient_id' })
    if (error) return NextResponse.json({ error: 'Kimlik kaydedilemedi.' }, { status: 500 })
    return NextResponse.json({ ok: true })
  }

  if (islem === 'ayar') {
    if (rol !== 'doktor') return NextResponse.json({ error: 'Bu ayarı yalnız hekim değiştirir.' }, { status: 403 })
    const ayar = mbysAyarCoz({ muayeneTuru: String(govde.muayeneTuru || '').slice(0, 80), vakaTuru: String(govde.vakaTuru || '').slice(0, 80) })
    const { error } = await supabase.from('users').update({ mbys_ayar: ayar }).eq('id', doktorId)
    if (error) return NextResponse.json({ error: 'Ayar kaydedilemedi.' }, { status: 500 })
    return NextResponse.json({ ok: true, ayar })
  }

  return NextResponse.json({ error: 'Bilinmeyen işlem.' }, { status: 400 })
}
