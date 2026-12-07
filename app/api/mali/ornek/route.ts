/**
 * MALI-ORNEK-01 — "Örnek Müşteri" seed endpoint for the Notya Mali beta.
 *
 *   POST   /api/mali/ornek  → create the sample client (idempotent: one örnek per müşavir).
 *   DELETE /api/mali/ornek  → remove it and every child row (clean, by the örnek müşteri id).
 *   GET    /api/mali/ornek  → whether an örnek müşteri currently exists (+ its id).
 *
 * Owner-only (müşavir): mirrors the mükellef-delete gate — office staff may not seed/remove it.
 */
import { NextRequest, NextResponse } from 'next/server'
import { servisSupabase, maliEkipKullanici } from '@/lib/mali/musteri-dosyasi/sunucu'
import { ornekMusteriId } from '@/lib/mali/ornek/kimlik'
import { ornekMusteriPlani, ORNEK_COCUK_TABLOLAR } from '@/lib/mali/ornek/veri'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const sb = servisSupabase()
  const ekip = await maliEkipKullanici(req, sb)
  if (!ekip) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
  const musteriId = ornekMusteriId(ekip.musavirId)
  const { data } = await sb.from('mali_musteriler').select('id, is_active').eq('id', musteriId).eq('musavir_id', ekip.musavirId).maybeSingle()
  return NextResponse.json({ success: true, mevcut: !!(data && (data as { is_active?: boolean }).is_active !== false), musteriId })
}

export async function POST(req: NextRequest) {
  const sb = servisSupabase()
  const ekip = await maliEkipKullanici(req, sb)
  if (!ekip) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
  if (ekip.rol !== 'musavir') return NextResponse.json({ error: 'Örnek müşteri ekleme yetkisi yalnızca müşavire aittir.' }, { status: 403 })

  const plan = ornekMusteriPlani(ekip.musavirId)

  // Idempotent: one örnek per müşavir.
  const { data: mevcut } = await sb.from('mali_musteriler').select('id').eq('id', plan.musteriId).eq('musavir_id', ekip.musavirId).maybeSingle()
  if (mevcut) return NextResponse.json({ success: true, zatenVar: true, musteriId: plan.musteriId, mesaj: 'Örnek müşteri zaten mevcut.' })

  // Temel müşteri kaydı (zorunlu alanlar)
  const temel = {
    id: plan.musteri.id,
    musavir_id: plan.musteri.musavir_id,
    sirket_adi: plan.musteri.sirket_adi,
    vergi_no: plan.musteri.vergi_no,
    yetkili_kisi: plan.musteri.yetkili_kisi,
    telefon: plan.musteri.telefon,
    email: plan.musteri.email,
    faaliyet_alani: plan.musteri.faaliyet_alani,
    sirket_turu: plan.musteri.sirket_turu,
    is_active: true,
    notlar: plan.musteri.notlar,
  }

  let { error: me } = await sb.from('mali_musteriler').insert(plan.musteri)
  if (me) {
    // Bazı opsiyonel kolonlar yoksa temel kayıtla tekrar dene
    const retry = await sb.from('mali_musteriler').insert(temel)
    me = retry.error
  }
  if (me) return NextResponse.json({ error: 'Örnek müşteri oluşturulamadı: ' + me.message }, { status: 500 })

  const sayim: Record<string, number> = {}
  const ekle = async (tablo: string, rows: Record<string, unknown>[]) => {
    if (!rows.length) { sayim[tablo] = 0; return null }
    const { error } = await sb.from(tablo).insert(rows)
    sayim[tablo] = error ? 0 : rows.length
    return error ? `${tablo}: ${error.message}` : null
  }

  const hatalar = (await Promise.all([
    ekle('mali_musteri_yetki', [plan.yetki]),
    ekle('normalized_transactions', plan.transactions),
    ekle('mali_belgeler', plan.belgeler),
    ekle('mali_beyan_takvimi', plan.beyanTakvimi),
    ekle('mali_gorevler', plan.gorevler),
    ekle('mali_onay_kuyrugu', plan.onayKuyrugu),
    ekle('mali_worker_isleri', plan.workerIsleri),
    ekle('mali_ekstre_satirlari', plan.ekstreSatirlari),
    ekle('mali_hesap_kodu_ogrenme', plan.hesapKoduOgrenme),
  ])).filter(Boolean)

  return NextResponse.json({
    success: true, musteriId: plan.musteriId, sayim, bordro: plan.bordroOzet,
    uyarilar: hatalar, mesaj: 'Örnek müşteri eklendi.',
  })
}

export async function DELETE(req: NextRequest) {
  const sb = servisSupabase()
  const ekip = await maliEkipKullanici(req, sb)
  if (!ekip) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
  if (ekip.rol !== 'musavir') return NextResponse.json({ error: 'Örnek müşteri kaldırma yetkisi yalnızca müşavire aittir.' }, { status: 403 })

  const musteriId = ornekMusteriId(ekip.musavirId)

  for (const tablo of ORNEK_COCUK_TABLOLAR) {
    try { await sb.from(tablo).delete().eq('musavir_id', ekip.musavirId).eq('musteri_id', musteriId) } catch { /* ignore */ }
  }
  const { error } = await sb.from('mali_musteriler').delete().eq('id', musteriId).eq('musavir_id', ekip.musavirId)
  if (error) return NextResponse.json({ error: 'Örnek müşteri kaldırılamadı: ' + error.message }, { status: 500 })

  return NextResponse.json({ success: true, musteriId, mesaj: 'Örnek müşteri ve tüm örnek kayıtları kaldırıldı.' })
}
