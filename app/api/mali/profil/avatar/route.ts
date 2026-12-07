/**
 * MALI-AYARLAR-PARITE-01 — müşavirin kendi profil fotoğrafı (yükle / getir / kaldır).
 *
 * Doktor tarafının (NOTYA-AVATAR-01, app/api/doktor/profil/avatar) BİREBİR mali karşılığı: aynı
 * doğrulama kuralı (lib/doktor/avatar), aynı AES-256-GCM kasa zarfı (lib/vault/crypto) ve aynı
 * data-URL dönüşü. Depoda yeni tablo/bucket AÇILMAZ — baytlar, zaten var olan
 * `mali_musavir_ayarlari.profil` jsonb'sine şifreli olarak (`avatar_mime` + `avatar_sifreli`)
 * yazılır; böylece göç (migration) gerekmeden bugün çalışır. Kapsam: yalnız oturumdaki müşavirin
 * kendi satırı (`musavir_id`). Mükellef verisi yok, PHI yok; herkese açık URL üretilmez.
 *
 * Türkiye only (mali ülke yapılarında yok).
 */
import { NextRequest, NextResponse } from 'next/server'
import { servisSupabase, maliMusavir } from '@/lib/mali/musteri-dosyasi/sunucu'
import { decryptBytes, encryptBytes } from '@/lib/vault/crypto'
import { AvatarGecersizError, avatarDataUrl, avatarDogrula } from '@/lib/doktor/avatar'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

type Profil = Record<string, unknown>

async function profilGetir(sb: ReturnType<typeof servisSupabase>, musavirId: string): Promise<Profil> {
  const { data } = await sb.from('mali_musavir_ayarlari').select('profil').eq('musavir_id', musavirId).maybeSingle()
  return (data?.profil as Profil) ?? {}
}

/** Profil jsonb'yi (yalnız avatar anahtarlarını değiştirerek) diğer bölümleri bozmadan kaydet. */
async function profilYaz(sb: ReturnType<typeof servisSupabase>, musavirId: string, yeniProfil: Profil): Promise<boolean> {
  const { data: mevcut } = await sb.from('mali_musavir_ayarlari').select('*').eq('musavir_id', musavirId).maybeSingle()
  const satir = {
    musavir_id: musavirId,
    profil: yeniProfil,
    asistan: mevcut?.asistan ?? {},
    bildirim: mevcut?.bildirim ?? {},
    kvkk: mevcut?.kvkk ?? {},
    updated_at: new Date().toISOString(),
  }
  const { error } = await sb.from('mali_musavir_ayarlari').upsert(satir, { onConflict: 'musavir_id' })
  return !error
}

/** GET — ana sayfa üst çubuğu ve Ayarlar önizlemesi için. Fotoğraf yoksa `avatar: null`. */
export async function GET(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })

  const profil = await profilGetir(sb, musavirId)
  const mime = typeof profil.avatar_mime === 'string' ? profil.avatar_mime : ''
  const sifreli = typeof profil.avatar_sifreli === 'string' ? profil.avatar_sifreli : ''
  if (!mime || !sifreli) return NextResponse.json({ avatar: null })
  try {
    const bytes = decryptBytes(Buffer.from(sifreli, 'base64'))
    return NextResponse.json({ avatar: { dataUrl: avatarDataUrl(mime, bytes.toString('base64')), mime } })
  } catch {
    // Çözülemeyen zarf (anahtar döndü vb.) ana sayfayı kırmasın — baş harfli avatara dön.
    return NextResponse.json({ avatar: null })
  }
}

/** POST multipart: file — mevcut fotoğrafın yerine geçer (müşavir başına tek fotoğraf). */
export async function POST(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })

  try {
    const form = await req.formData()
    const file = form.get('file')
    if (!(file instanceof File)) return NextResponse.json({ error: 'Fotoğraf zorunludur' }, { status: 400 })

    const bytes = Buffer.from(await file.arrayBuffer())
    avatarDogrula(file.type || '', bytes.length)

    const profil = await profilGetir(sb, musavirId)
    profil.avatar_mime = file.type
    profil.avatar_sifreli = encryptBytes(bytes).toString('base64')
    const ok = await profilYaz(sb, musavirId, profil)
    if (!ok) return NextResponse.json({ error: 'Fotoğraf kaydedilemedi' }, { status: 500 })

    return NextResponse.json({ avatar: { dataUrl: avatarDataUrl(file.type, bytes.toString('base64')), mime: file.type } }, { status: 201 })
  } catch (e) {
    if (e instanceof AvatarGecersizError) return NextResponse.json({ error: e.message }, { status: 400 })
    return NextResponse.json({ error: 'Fotoğraf yüklenemedi' }, { status: 500 })
  }
}

/** DELETE — fotoğrafı kaldır; ana sayfa baş harfli avatara döner. */
export async function DELETE(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })

  const profil = await profilGetir(sb, musavirId)
  delete profil.avatar_mime
  delete profil.avatar_sifreli
  const ok = await profilYaz(sb, musavirId, profil)
  if (!ok) return NextResponse.json({ error: 'Fotoğraf kaldırılamadı' }, { status: 500 })
  return NextResponse.json({ ok: true, avatar: null })
}
