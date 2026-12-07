/**
 * MALI-GOREV-01 — office görev (human task) API.
 *   GET    ?musteri_id=&durum=&hepsi=1   list görevler, scoped by role + mükellef kapsamı (staff see
 *                                        only their assigned görevler); also runs the sekreter
 *                                        otomasyonu opportunistically (?otomasyon=0 to skip).
 *   POST   { tur, baslik, ... }          create a görev (manual).
 *   PATCH  { id, durum }                 change status (auto-closes on 'yapildi' + audit).
 *   PATCH  { id, atanan_personel_id }    reassign — müşavir (owner) only.
 * Everything is scoped by musavir_id (mali RLS: service-role + application isolation). Türkiye only.
 */
import { NextRequest, NextResponse } from 'next/server'
import { servisSupabase, maliEkipKullanici } from '@/lib/mali/musteri-dosyasi/sunucu'
import { gorevleriListele, gorevOlustur, gorevDurumGuncelle, gorevAta, sekreterGorevleriOlustur } from '@/lib/mali/gorev/sunucu'
import { gorevDurumuMu, gorevTuruMu, type GorevGirdisi } from '@/lib/mali/gorev/tipler'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const sb = servisSupabase()
  const ekip = await maliEkipKullanici(req, sb)
  if (!ekip) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })

  // Opportunistic sekreter otomasyonu — keep auto görevler current; idempotent (otomatik_anahtar).
  if (req.nextUrl.searchParams.get('otomasyon') !== '0') {
    try { await sekreterGorevleriOlustur(sb, ekip.musavirId) } catch { /* best effort; never block the list */ }
  }

  const durumParam = req.nextUrl.searchParams.get('durum')
  const gorevler = await gorevleriListele(sb, ekip, {
    musteriId: req.nextUrl.searchParams.get('musteri_id'),
    durum: gorevDurumuMu(durumParam) ? durumParam : null,
    hepsi: req.nextUrl.searchParams.get('hepsi') === '1',
  })
  return NextResponse.json({ success: true, data: gorevler, rol: ekip.rol })
}

export async function POST(req: NextRequest) {
  const sb = servisSupabase()
  const ekip = await maliEkipKullanici(req, sb)
  if (!ekip) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })

  const body = await req.json().catch(() => ({})) as Partial<GorevGirdisi> & Record<string, unknown>
  if (!gorevTuruMu(body.tur)) return NextResponse.json({ error: 'Geçersiz görev türü.' }, { status: 400 })

  const girdi: GorevGirdisi = {
    musteri_id: (body.musteri_id as string) || null,
    tur: body.tur,
    baslik: String(body.baslik || ''),
    aciklama: (body.aciklama as string) ?? null,
    atanan_personel_id: (body.atanan_personel_id as string) ?? null,
    kaynak: 'manual',
    oncelik: typeof body.oncelik === 'number' ? body.oncelik : undefined,
    son_tarih: (body.son_tarih as string) ?? null,
    taslak_mesaj: (body.taslak_mesaj as string) ?? null,
  }
  const r = await gorevOlustur(sb, ekip, girdi)
  return r.ok ? NextResponse.json({ success: true, data: r.gorev }) : NextResponse.json({ error: r.hata }, { status: r.durum ?? 500 })
}

export async function PATCH(req: NextRequest) {
  const sb = servisSupabase()
  const ekip = await maliEkipKullanici(req, sb)
  if (!ekip) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })

  const body = await req.json().catch(() => ({})) as { id?: string; durum?: string; atanan_personel_id?: string | null }
  if (!body.id) return NextResponse.json({ error: 'id zorunlu.' }, { status: 400 })

  // Reassignment is an owner-only action (staff cannot move work between people).
  if ('atanan_personel_id' in body && body.durum === undefined) {
    if (ekip.rol !== 'musavir') return NextResponse.json({ error: 'Görev atama yalnız müşavire açıktır.' }, { status: 403 })
    const r = await gorevAta(sb, ekip.musavirId, body.id, body.atanan_personel_id ?? null)
    return r.ok ? NextResponse.json({ success: true, data: r.gorev }) : NextResponse.json({ error: r.hata }, { status: r.durum ?? 500 })
  }

  if (!gorevDurumuMu(body.durum)) return NextResponse.json({ error: 'Geçersiz durum.' }, { status: 400 })
  const r = await gorevDurumGuncelle(sb, ekip, body.id, body.durum)
  return r.ok ? NextResponse.json({ success: true, data: r.gorev }) : NextResponse.json({ error: r.hata }, { status: r.durum ?? 500 })
}
