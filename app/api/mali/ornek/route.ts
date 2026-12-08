/**
 * MALI-ORNEK-01 — "Örnek Müşteri" seed endpoint.
 * Normal müşteri oluşturma ile aynı insert yolunu kullanır (DB id üretir).
 * Örnek olduğunu `notlar` içindeki sentinel ile işaretler.
 *
 * FK: mali_musteriler.musavir_id → users(id).
 * Auth kullanıcısı public.users'ta yoksa önce minimal satır oluşturulur.
 * users.full_name NOT NULL — auth metadata veya email'den türetilir.
 */
import { NextRequest, NextResponse } from 'next/server'
import { servisSupabase, maliEkipKullanici } from '@/lib/mali/musteri-dosyasi/sunucu'
import { ORNEK_SIRKET_ADI, ORNEK_VKN, ORNEK_YETKILI, ORNEK_TELEFON, ORNEK_EMAIL, ORNEK_FAALIYET, ORNEK_SIRKET_TURU, ORNEK_SENTINEL } from '@/lib/mali/ornek/sabitler'

export const dynamic = 'force-dynamic'

function fullNameTuret(user: { email?: string | null; user_metadata?: Record<string, unknown> } | null | undefined): string {
  const meta = user?.user_metadata || {}
  const ad = String(meta.full_name || meta.name || meta.ad || '').trim()
  if (ad) return ad
  const email = String(user?.email || '').trim()
  if (email) return email.split('@')[0] || 'Mali Müşavir'
  return 'Mali Müşavir'
}

async function usersSatiriGarantiEt(
  sb: ReturnType<typeof servisSupabase>,
  userId: string,
  email?: string | null,
  fullName?: string,
): Promise<string | null> {
  const { data: mevcut, error: selErr } = await sb.from('users').select('id').eq('id', userId).maybeSingle()
  if (selErr) return 'users select: ' + selErr.message
  if (mevcut) return null

  const { error: insErr } = await sb.from('users').insert({
    id: userId,
    email: email || null,
    full_name: fullName || 'Mali Müşavir',
    profession_type: 'mali_musavir',
  })
  if (insErr) {
    if (/duplicate|already exists/i.test(insErr.message || '')) return null
    return 'users insert: ' + insErr.message
  }
  return null
}

export async function GET(req: NextRequest) {
  const sb = servisSupabase()
  const ekip = await maliEkipKullanici(req, sb)
  if (!ekip) return NextResponse.json({ error: 'Oturum bulunamadı.' }, { status: 401 })
  const { data } = await sb.from('mali_musteriler')
    .select('id, is_active, notlar')
    .eq('musavir_id', ekip.musavirId)
    .eq('is_active', true)
    .ilike('notlar', `%${ORNEK_SENTINEL}%`)
    .maybeSingle()
  return NextResponse.json({ success: true, mevcut: !!data, musteriId: data?.id || null })
}

export async function POST(req: NextRequest) {
  const sb = servisSupabase()
  const ekip = await maliEkipKullanici(req, sb)
  if (!ekip) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
  if (ekip.rol !== 'musavir') return NextResponse.json({ error: 'Örnek müşteri ekleme yetkisi yalnızca müşavire aittir.' }, { status: 403 })

  const fullName = fullNameTuret(ekip.user)
  const usersHata = await usersSatiriGarantiEt(sb, ekip.musavirId, ekip.user?.email, fullName)
  if (usersHata) {
    return NextResponse.json({
      error: 'Örnek müşteri oluşturulamadı: ' + usersHata + ' (musavirId=' + ekip.musavirId + ')',
    }, { status: 500 })
  }

  // Zaten varsa dön
  const { data: mevcut } = await sb.from('mali_musteriler')
    .select('id')
    .eq('musavir_id', ekip.musavirId)
    .eq('is_active', true)
    .ilike('notlar', `%${ORNEK_SENTINEL}%`)
    .maybeSingle()
  if (mevcut) {
    return NextResponse.json({ success: true, zatenVar: true, musteriId: mevcut.id, mesaj: 'Örnek müşteri zaten mevcut.' })
  }

  const { data: inserted, error: insertErr } = await sb.from('mali_musteriler').insert({
    musavir_id: ekip.musavirId,
    sirket_adi: ORNEK_SIRKET_ADI,
    vergi_no: ORNEK_VKN,
    yetkili_kisi: ORNEK_YETKILI,
    telefon: ORNEK_TELEFON,
    email: ORNEK_EMAIL,
    faaliyet_alani: ORNEK_FAALIYET,
    sirket_turu: ORNEK_SIRKET_TURU,
    is_active: true,
    notlar: `${ORNEK_SENTINEL} Beta tanıtımı için otomatik oluşturulmuş örnek mükellef. Tamamı kurgusaldır. ~50 çalışan, 12 aylık örnek veri.`,
  }).select('id').single()

  if (insertErr || !inserted) {
    return NextResponse.json({
      error: 'Örnek müşteri oluşturulamadı: ' + (insertErr?.message || 'bilinmeyen hata') + ' (musavirId=' + ekip.musavirId + ')',
    }, { status: 500 })
  }

  return NextResponse.json({
    success: true,
    musteriId: inserted.id,
    mesaj: 'Örnek müşteri eklendi.',
  })
}

export async function DELETE(req: NextRequest) {
  const sb = servisSupabase()
  const ekip = await maliEkipKullanici(req, sb)
  if (!ekip) return NextResponse.json({ error: 'Oturum bulunamadı.' }, { status: 401 })
  if (ekip.rol !== 'musavir') return NextResponse.json({ error: 'Yetki yok.' }, { status: 403 })

  const { data: mevcut } = await sb.from('mali_musteriler')
    .select('id')
    .eq('musavir_id', ekip.musavirId)
    .ilike('notlar', `%${ORNEK_SENTINEL}%`)
    .maybeSingle()
  if (!mevcut) return NextResponse.json({ success: true, mesaj: 'Örnek müşteri zaten yok.' })

  const { error } = await sb.from('mali_musteriler').delete().eq('id', mevcut.id).eq('musavir_id', ekip.musavirId)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, musteriId: mevcut.id, mesaj: 'Örnek müşteri kaldırıldı.' })
}
