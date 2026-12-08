/**
 * MALI-ORNEK-01 — "Örnek Müşteri" seed endpoint.
 * Normal müşteri oluşturma yolunu kullanır, sonra zengin veri eklemeyi dener.
 */
import { NextRequest, NextResponse } from 'next/server'
import { servisSupabase, maliEkipKullanici } from '@/lib/mali/musteri-dosyasi/sunucu'
import { ornekMusteriId } from '@/lib/mali/ornek/kimlik'
import { ornekMusteriPlani, ORNEK_COCUK_TABLOLAR } from '@/lib/mali/ornek/veri'
import { ORNEK_SIRKET_ADI, ORNEK_VKN, ORNEK_YETKILI, ORNEK_TELEFON, ORNEK_EMAIL, ORNEK_FAALIYET, ORNEK_SIRKET_TURU, ORNEK_SENTINEL } from '@/lib/mali/ornek/sabitler'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const sb = servisSupabase()
  const ekip = await maliEkipKullanici(req, sb)
  if (!ekip) return NextResponse.json({ error: 'Oturum bulunamadı.' }, { status: 401 })
  const musteriId = ornekMusteriId(ekip.musavirId)
  const { data } = await sb.from('mali_musteriler').select('id, is_active').eq('id', musteriId).eq('musavir_id', ekip.musavirId).maybeSingle()
  return NextResponse.json({ success: true, mevcut: !!(data && (data as any).is_active !== false), musteriId })
}

export async function POST(req: NextRequest) {
  const sb = servisSupabase()
  const ekip = await maliEkipKullanici(req, sb)
  if (!ekip) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
  if (ekip.rol !== 'musavir') return NextResponse.json({ error: 'Örnek müşteri ekleme yetkisi yalnızca müşavire aittir.' }, { status: 403 })

  const musteriId = ornekMusteriId(ekip.musavirId)

  // Zaten varsa dön
  const { data: mevcut } = await sb.from('mali_musteriler').select('id').eq('id', musteriId).eq('musavir_id', ekip.musavirId).maybeSingle()
  if (mevcut) {
    return NextResponse.json({ success: true, zatenVar: true, musteriId, mesaj: 'Örnek müşteri zaten mevcut.' })
  }

  // Normal müşteri oluşturma ile aynı minimal insert
  const temel = {
    id: musteriId,
    musavir_id: ekip.musavirId,
    sirket_adi: ORNEK_SIRKET_ADI,
    vergi_no: ORNEK_VKN,
    yetkili_kisi: ORNEK_YETKILI,
    telefon: ORNEK_TELEFON,
    email: ORNEK_EMAIL,
    faaliyet_alani: ORNEK_FAALIYET,
    sirket_turu: ORNEK_SIRKET_TURU,
    is_active: true,
    notlar: `${ORNEK_SENTINEL} Beta tanıtımı için otomatik oluşturulmuş örnek mükellef. Tamamı kurgusaldır.`,
  }

  const { data: inserted, error: insertErr } = await sb.from('mali_musteriler').insert(temel).select('id').single()
  if (insertErr || !inserted) {
    return NextResponse.json({ error: 'Örnek müşteri oluşturulamadı: ' + (insertErr?.message || 'bilinmeyen hata') }, { status: 500 })
  }

  // Zengin veri eklemeyi dene (başarısız olsa da müşteri oluşmuş olur)
  const uyarilar: string[] = []
  try {
    const plan = ornekMusteriPlani(ekip.musavirId)
    const ekle = async (tablo: string, rows: Record<string, unknown>[]) => {
      if (!rows.length) return
      const { error } = await sb.from(tablo).insert(rows)
      if (error) uyarilar.push(`${tablo}: ${error.message}`)
    }
    await ekle('mali_musteri_yetki', [plan.yetki])
    await ekle('normalized_transactions', plan.transactions)
    await ekle('mali_belgeler', plan.belgeler)
    await ekle('mali_beyan_takvimi', plan.beyanTakvimi)
    await ekle('mali_gorevler', plan.gorevler)
    await ekle('mali_onay_kuyrugu', plan.onayKuyrugu)
    await ekle('mali_worker_isleri', plan.workerIsleri)
    await ekle('mali_ekstre_satirlari', plan.ekstreSatirlari)
    await ekle('mali_hesap_kodu_ogrenme', plan.hesapKoduOgrenme)
  } catch (e: any) {
    uyarilar.push('Zengin veri eklenemedi: ' + (e?.message || 'hata'))
  }

  return NextResponse.json({
    success: true,
    musteriId,
    mesaj: 'Örnek müşteri eklendi.',
    uyarilar,
  })
}

export async function DELETE(req: NextRequest) {
  const sb = servisSupabase()
  const ekip = await maliEkipKullanici(req, sb)
  if (!ekip) return NextResponse.json({ error: 'Oturum bulunamadı.' }, { status: 401 })
  if (ekip.rol !== 'musavir') return NextResponse.json({ error: 'Yetki yok.' }, { status: 403 })

  const musteriId = ornekMusteriId(ekip.musavirId)
  for (const tablo of ORNEK_COCUK_TABLOLAR) {
    try { await sb.from(tablo).delete().eq('musavir_id', ekip.musavirId).eq('musteri_id', musteriId) } catch {}
  }
  const { error } = await sb.from('mali_musteriler').delete().eq('id', musteriId).eq('musavir_id', ekip.musavirId)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, musteriId, mesaj: 'Örnek müşteri kaldırıldı.' })
}
