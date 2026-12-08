/**
 * NOTYA-MEDULA — GET: nota bağlı onaylı reçeteyi Medula'ya hazır taslak olarak döndürür (P1).
 *                POST {noteId, test:true}: yalnız MEDULA_ORTAM=test iken SGK test ortamına imzasız
 *                ereceteGiris sözleşme denemesi (P3 transport kanıtı; sentetik kimlikler, gerçek TC yok).
 * Notya hastanın TC'sini tutmaz; gerçek gönderim (P3) doktorun e-imzasıyla cihazında yapılır.
 */
import { NextRequest, NextResponse } from 'next/server'
import { pratikOturum, sadeceDoktor } from '@/lib/doktor/pratikOturum'
import { assertReceteYetkili } from '@/lib/doktor/receteYetkisi'
import { decrypt } from '@/lib/security/encryption'
import { medulaTaslagiHazirla, ereceteXml } from '@/lib/medula/receteHazirla'
import { enabizErecete } from '@/lib/enabiz/paket'
import { medulaOrtami, ereceteGiris } from '@/lib/medula/soapIstemci'
import { BRANS_SGK } from '@/lib/medula/brans'
import { ayarBransKodu } from '@/lib/medula/ayar'
import { TEST_ORTAMI, SGK_BRANS_KODU } from '@/lib/medula/tipler'
import { arsivsizIlaclar, seansArsivdeMi } from '@/lib/doktor/arsiv'
import { cinsiyetKanonik } from '@/lib/utils/cinsiyet'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

function coz(v: string | null | undefined): string { if (!v) return ''; try { return decrypt(v) } catch { return '' } }

// Kaan (2026-09-10): 30 branş — SGK kodu kılavuzda doğrulanmış olanlar; diğerleri null → Medula'da doktor seçer

async function taslakUret(supabase: ReturnType<typeof Object>, doktorId: string, noteId: string) {
  const sb = supabase as any
  // NOTYA-ARSIV-01: by-id open stays allowed for an archived muayene; `arsivde` drives the page banner.
  const { data: not } = await sb.from('notes').select('id, icd10_codes, created_at, approved_at, content_ilaclar, recete_onerisi, sessions!inner(patient_id, archived_at, protokol_no)').eq('id', noteId).eq('doctor_id', doktorId).maybeSingle()
  if (!not) return null
  const notSeans = Array.isArray(not.sessions) ? not.sessions[0] : not.sessions
  const pid = notSeans?.patient_id
  // NOTYA-PROTOKOL-NO-01: the muayenenin own protokol numarası — replaces the old noteId-slice
  // placeholder below. '—' when the linked session predates the migration (not backfilled).
  const protokolNo: string = notSeans?.protokol_no ? String(notSeans.protokol_no) : '—'
  const [{ data: ilaclar }, { data: hasta }, { data: doktor }] = await Promise.all([
    arsivsizIlaclar(sb, 'ilac_adi, etken_madde, doz, kullanim_sikli, notlar, baslangic_tarihi, bitis_tarihi').eq('kaynak_note_id', noteId).eq('onay_durumu', 'onayli'),
    pid ? sb.from('patients').select('name_encrypted, dob_encrypted, gender_encrypted').eq('id', pid).eq('doctor_id', doktorId).maybeSingle() : Promise.resolve({ data: null }),
    sb.from('users').select('first_name, last_name, full_name, specialty, title, clinic_name, recete_baslik, erecete_ayar').eq('id', doktorId).maybeSingle(),
  ])
  // Kaan (2026-09-10): not henüz onaylanmadıysa ilaç satırları hasta_ilaclar'da yoktur → nottaki
  // reçete taslağını (content_ilaclar + recete_onerisi) göster; onaylanınca gerçek satırlar gelir.
  const onayli = !!not.approved_at && Array.isArray(ilaclar) && ilaclar.length > 0
  let ilacKaynagi: typeof ilaclar = ilaclar || []
  let taslakMi = false
  if (!onayli) {
    const { nottanIlaclariCikar } = await import('@/lib/doktor/receteAktarim')
    const cikan = nottanIlaclariCikar({ content_ilaclar: not.content_ilaclar, recete_onerisi: not.recete_onerisi })
    if (cikan.length) { ilacKaynagi = cikan.map((c) => ({ ilac_adi: c.ilac_adi, etken_madde: c.etken_madde, doz: c.doz, kullanim_sikli: c.kullanim_sikli, notlar: c.notlar, baslangic_tarihi: null, bitis_tarihi: null })); taslakMi = true }
  }
  let ad = '', soyad = ''
  try { const n = JSON.parse(coz(hasta?.name_encrypted)); ad = n.ad || ''; soyad = n.soyad || '' } catch { /* ad yok */ }
  const cins = coz(hasta?.gender_encrypted)
  const kodlar = Array.isArray(not.icd10_codes) ? not.icd10_codes : []
  const taslak = medulaTaslagiHazirla({
    ilaclar: ilacKaynagi,
    tanilar: kodlar,
    hasta: { ad, soyad, dogumTarihi: coz(hasta?.dob_encrypted) || null, cinsiyet: cinsiyetKanonik(cins) },
    doktor: { ad: doktor?.first_name || '', soyad: doktor?.last_name || '', bransKodu: ayarBransKodu(doktor?.erecete_ayar) ?? BRANS_SGK[String(doktor?.specialty || '')] ?? null },
    // NOTYA-PROTOKOL-NO-01: the muayenenin REAL protokol numarası (was a fake `NOTYA-<noteId
    // slice>` placeholder) — this is exactly the clinic protokol numarası Medula's own
    // <protokolNo> field expects. '' (not '—') when the linked session predates the
    // migration, so the XML <protokolNo> tag is correctly omitted (lib/medula/receteHazirla.ts
    // opt()) instead of carrying a literal em dash.
    protokolNo: protokolNo === '—' ? '' : protokolNo,
    receteTarihi: new Date(not.created_at),
  })
  // Kâğıt reçete başlığı için (NOTYA-MEDULA P1b)
  const UNVAN = /^(?:prof|doç|doc|uzm|op|dr|dt)\.?$/i
  const adSoyad = [doktor?.first_name, doktor?.last_name].map((x: unknown) => String(x || '').trim()).filter((x: string) => x && !UNVAN.test(x)).join(' ')
    || String(doktor?.full_name || '').trim().split(/\s+/).filter((x: string) => !UNVAN.test(x)).join(' ')
  const rb = (doktor?.recete_baslik && typeof doktor.recete_baslik === 'object' ? doktor.recete_baslik : {}) as { satirlar?: string[]; diplomaNo?: string; logoDataUrl?: string }
  const baslik = {
    doktor: { unvan: doktor?.title || 'Dr.', ad: adSoyad, brans: doktor?.specialty || '', klinik: doktor?.clinic_name || '' },
    ozel: { satirlar: Array.isArray(rb.satirlar) ? rb.satirlar.map(String) : [], diplomaNo: String(rb.diplomaNo || ''), logoDataUrl: String(rb.logoDataUrl || '') },
    taslakMi,
    hasta: { ad: `${ad} ${soyad}`.trim(), dogum: coz(hasta?.dob_encrypted) || null, cinsiyet: cins || null },
    tarih: not.created_at,
    // NOTYA-PROTOKOL-NO-01: for display on the kâğıt reçete (recete/page.tsx) — always '—' or a real number, never ''.
    protokolNo,
  }
  return { ...taslak, baslik, arsivde: seansArsivdeMi(not.sessions) }
}

export async function GET(req: NextRequest) {
  const oturum = await pratikOturum(req)
  if ('hata' in oturum) return oturum.hata
  const engel = sadeceDoktor(oturum)
  if (engel) return engel
  // OZELBRANS-RECETE-ROUTE-LOCK: Medula e-reçete müttefik için kapalı (29.03.2025 md.16).
  const receteEngel = await assertReceteYetkili(oturum.supabase, oturum.doktorId)
  if (receteEngel) return receteEngel
  const noteId = new URL(req.url).searchParams.get('noteId')
  if (!noteId) return NextResponse.json({ error: 'noteId zorunludur.' }, { status: 400 })
  const t = await taslakUret(oturum.supabase, oturum.doktorId, noteId)
  if (!t) return NextResponse.json({ error: 'Not bulunamadı.' }, { status: 404 })
  const xml = ereceteXml(t.erecete)
  const enabiz = enabizErecete({ xml, metin: t.metin, eksikler: t.eksikler, erecete: t.erecete as unknown as Record<string, unknown> })
  let kopyaKilit = false
  try {
    const { data: paket, error: pHata } = await oturum.supabase.from('seans_paketleri').select('json_encrypted, uyari_gecildi').eq('doctor_id', oturum.doktorId).eq('note_id', noteId).maybeSingle()
    if (!pHata && paket && !paket.uyari_gecildi) {
      const { decryptPII } = await import('@/lib/security/encryption')
      const { sutKurallari, kopyaKilitliMi, kapiModu } = await import('@/lib/seansPaketi/sutKurallari')
      const govde = JSON.parse(decryptPII(String(paket.json_encrypted || '')))
      const sut = sutKurallari(govde, { onayli: true })
      const { data: plan } = await oturum.supabase.from('users').select('subscription_tier').eq('id', oturum.doktorId).maybeSingle()
      const tier = plan?.subscription_tier ? String(plan.subscription_tier) : null
      kopyaKilit = kapiModu(tier) === 'tam' && kopyaKilitliMi(tier, sut, false)
    }
  } catch { /* tablo yoksa eski kopya durur */ }
  return NextResponse.json({ metin: kopyaKilit ? '' : t.metin, uyarilar: t.uyarilar, eksikler: t.eksikler, satirlar: t.satirlar, tanilar: t.erecete.ereceteTaniBilgisi, baslik: t.baslik, arsivde: t.arsivde, xml, enabiz, ortam: medulaOrtami(), kopyaKilit })
}

export async function POST(req: NextRequest) {
  const oturum = await pratikOturum(req)
  if ('hata' in oturum) return oturum.hata
  const engel = sadeceDoktor(oturum)
  if (engel) return engel
  // OZELBRANS-RECETE-ROUTE-LOCK: Medula e-reçete müttefik için kapalı (29.03.2025 md.16).
  const receteEngel = await assertReceteYetkili(oturum.supabase, oturum.doktorId)
  if (receteEngel) return receteEngel
  if (medulaOrtami() !== 'test') return NextResponse.json({ error: 'Medula gönderimi bu ortamda kapalı (MEDULA_ORTAM=test değil).' }, { status: 403 })
  const body = await req.json().catch(() => ({})) as { noteId?: string }
  if (!body.noteId) return NextResponse.json({ error: 'noteId zorunludur.' }, { status: 400 })
  const t = await taslakUret(oturum.supabase, oturum.doktorId, body.noteId)
  if (!t) return NextResponse.json({ error: 'Not bulunamadı.' }, { status: 404 })
  t.erecete.tcKimlikNo = TEST_ORTAMI.hastaTc
  const sonuc = await ereceteGiris('test', { kullanici: TEST_ORTAMI.kullanici, sifre: TEST_ORTAMI.sifre, tesisKodu: TEST_ORTAMI.tesisKodu, doktorTc: TEST_ORTAMI.doktorTc }, t.erecete)
  return NextResponse.json({ ortam: 'test', sonucKodu: sonuc.sonucKodu, sonucMesaji: sonuc.sonucMesaji, uyariMesaji: sonuc.uyariMesaji, ereceteNo: sonuc.ereceteNo })
}
