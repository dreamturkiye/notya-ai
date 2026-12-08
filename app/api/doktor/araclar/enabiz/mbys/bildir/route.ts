/**
 * MBYS-BILDIR-01 — "Muayeneyi Bildir": one click on an approved muayene, behind a mandatory confirmation.
 * The doctor; SEKRETER-01 (Kaan, 2026-11-30): also a secretary whose doctor turned on "MBYS bildirimini benim adıma
 * yapabilir" (personel.mbys_bildirim) — for that doctor only. Everyone else (switch off, asistan, danışman) gets 403.
 * Every audit row carries who did it (yapan_id, yapan_rol) next to the responsible doctor (doctor_id).
 *
 *   GET  ?notId=…                                  → preview: the record the doctor will confirm + its fingerprint
 *   POST { islem: 'onayla', notId, onay, ozet }    → gate (approved note, no missing data, patient allows e-Nabız,
 *                                                    explicit confirmation of THIS fingerprint) → audit row → record
 *   POST { islem: 'sonuc', onayId, sonuc }         → the browser reports the hand-over (helper / clipboard / failed)
 *
 * NOT a submission: there is no Ministry API in this repo. The server-side adapter is a stub that reports
 * `gonderildi: false`; the record is handed to the doctor's own browser helper, which fills MBYS fields (see
 * docs/MBYS-YARDIMCI.md). No request to any Ministry address leaves Notya from here.
 *
 * HASTA-IZOLASYON: the note is read by id AND doctor_id, its session through seansSahibi (notKaydiHazirla), and the
 * audit row an 'onayId' refers to must carry this doctor's id.
 */
import { NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { pratikOturum } from '@/lib/doktor/pratikOturum'
import { assertReceteYetkili } from '@/lib/doktor/receteYetkisi'
import { notKaydiHazirla } from '@/lib/enabiz/mbys/sunucu'
import { adaptorSec, devirSonucuCoz, type GunlukSatiri } from '@/lib/enabiz/mbys/bildir'
import { bildirimOnayla, bildirimOnizle, devirKaydet, type BildirimDeposu, type Yapan } from '@/lib/enabiz/mbys/bildirAkis'
import { bildirebilir, MBYS_BILDIR_YETKI_MESAJI } from '@/lib/enabiz/mbys/bildir'
import { mbysTamYetki } from '@/lib/enabiz/mbys/yetki'
import { yapanEtiketleri } from '@/lib/enabiz/mbys/sunucu'

export const dynamic = 'force-dynamic'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function depoKur(supabase: SupabaseClient): BildirimDeposu {
  return {
    async notKaydi(doktorId, notId) {
      const r = await notKaydiHazirla(supabase, doktorId, notId, true)
      return r && { hastaId: r.hastaId, hastaAd: r.hastaAd, onayli: r.onayli, kilit: r.kilit, eksikler: r.eksikler, kayit: r.kayit }
    },
    async gunlukEkle(satir: GunlukSatiri) {
      const { data, error } = await supabase.from('mbys_bildirim_gunlugu').insert(satir).select('id').single()
      return error || !data ? null : { id: String((data as { id: string }).id) }
    },
    async onayBul(doktorId, onayId) {
      const { data } = await supabase
        .from('mbys_bildirim_gunlugu')
        .select('id, note_id, patient_id, payload_hash')
        .eq('id', onayId)
        .eq('doctor_id', doktorId)
        .eq('olay', 'onaylandi')
        .maybeSingle()
      return (data as { id: string; note_id: string; patient_id: string; payload_hash: string } | null) ?? null
    },
    async aktarildiIsaretle(doktorId, hastaId, notId, yapan?: Yapan) {
      const { data: mevcut } = await supabase.from('mbys_aktarimlar').select('durum').eq('doctor_id', doktorId).eq('note_id', notId).eq('kalem', 'muayene').maybeSingle()
      if ((mevcut as { durum?: string } | null)?.durum === 'kaydedildi') return // never downgrade the doctor's own "Kaydettim"
      const simdi = new Date().toISOString()
      await supabase
        .from('mbys_aktarimlar')
        .upsert(
          { doctor_id: doktorId, patient_id: hastaId, note_id: notId, kalem: 'muayene', durum: 'aktarildi', aktarildi_at: simdi, updated_at: simdi, yapan_id: yapan?.id ?? null, yapan_rol: yapan?.rol ?? null, hata_notu: null, hata_at: null },
          { onConflict: 'doctor_id,note_id,kalem' },
        )
    },
  }
}

const hata = (h: { durum: number; mesaj: string; kod?: string }) => NextResponse.json({ error: h.mesaj, kod: h.kod }, { status: h.durum })

export async function GET(req: NextRequest) {
  const oturum = await pratikOturum(req)
  if ('hata' in oturum) return oturum.hata
  const { supabase, doktorId, rol, personelId } = oturum
  // OZELBRANS-RECETE-ROUTE-LOCK: MBYS bildirimi müttefik için kapalı (29.03.2025 md.16).
  const receteEngel = await assertReceteYetkili(supabase, doktorId)
  if (receteEngel) return receteEngel
  const yetkili = await mbysTamYetki(supabase, { rol, doktorId, personelId })
  if (!bildirebilir(rol, yetkili)) return hata({ durum: 403, mesaj: MBYS_BILDIR_YETKI_MESAJI })
  const notId = String(req.nextUrl.searchParams.get('notId') || '').trim()
  if (!UUID.test(notId)) return hata({ durum: 400, mesaj: 'Geçersiz not.' })
  const r = await bildirimOnizle(depoKur(supabase), { doktorId, notId })
  if (!r.ok) return hata(r)
  // Recent audit rows of this visit (ids and outcomes only).
  const { data: gecmis } = await supabase
    .from('mbys_bildirim_gunlugu')
    .select('olay, kanal, created_at, yapan_id, yapan_rol')
    .eq('doctor_id', doktorId)
    .eq('note_id', notId)
    .order('created_at', { ascending: false })
    .limit(10)
  const etiketler = await yapanEtiketleri(supabase, doktorId, (gecmis || []) as { yapan_id?: unknown; yapan_rol?: unknown }[])
  const ad = adaptorSec()
  return NextResponse.json({
    notId,
    hastaAd: r.hastaAd,
    onayli: r.onayli,
    kilit: r.kilit,
    eksikler: r.eksikler,
    kayit: r.kayit,
    metin: r.metin,
    ozet: r.ozet,
    adaptor: { ad: ad.ad, gercek: ad.gercek },
    gecmis: ((gecmis || []) as { olay: string; kanal: string | null; created_at: string; yapan_id?: string | null }[]).map((g) => ({
      olay: g.olay, kanal: g.kanal, created_at: g.created_at, yapan: g.yapan_id ? etiketler.get(String(g.yapan_id)) || '' : '',
    })),
  })
}

export async function POST(req: NextRequest) {
  const oturum = await pratikOturum(req)
  if ('hata' in oturum) return oturum.hata
  const { supabase, doktorId, rol, personelId, user } = oturum
  // OZELBRANS-RECETE-ROUTE-LOCK: MBYS bildirimi müttefik için kapalı (29.03.2025 md.16).
  const receteEngel = await assertReceteYetkili(supabase, doktorId)
  if (receteEngel) return receteEngel
  const sekreterYetkili = await mbysTamYetki(supabase, { rol, doktorId, personelId })
  const govde = (await req.json().catch(() => ({}))) as Record<string, unknown>
  const islem = String(govde.islem || '')
  const depo = depoKur(supabase)

  if (islem === 'onayla') {
    const notId = String(govde.notId || '').trim()
    if (!UUID.test(notId)) return hata({ durum: 400, mesaj: 'Geçersiz not.' })
    const r = await bildirimOnayla(depo, { doktorId, rol, notId, onay: govde.onay === true, gonderilenOzet: String(govde.ozet || ''), yapanId: user.id, sekreterYetkili })
    if (!r.ok) return hata(r)
    return NextResponse.json({ ok: true, onayId: r.onayId, hastaAd: r.hastaAd, kayit: r.kayit, metin: r.metin, adaptor: r.adaptor })
  }

  if (islem === 'sonuc') {
    const onayId = String(govde.onayId || '').trim()
    const sonuc = devirSonucuCoz(govde.sonuc)
    if (!UUID.test(onayId) || !sonuc) return hata({ durum: 400, mesaj: 'Geçersiz istek.' })
    const r = await devirKaydet(depo, { doktorId, rol, onayId, sonuc, yapanId: user.id, sekreterYetkili })
    if (!r.ok) return hata(r)
    return NextResponse.json({ ok: true, durum: r.durum })
  }

  return hata({ durum: 400, mesaj: 'Bilinmeyen işlem.' })
}
