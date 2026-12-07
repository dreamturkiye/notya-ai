/**
 * MALI-MUSTERI-DOSYASI-01 — worker job control-plane API.
 * POST enqueues an automation job for a client; GET lists this client's jobs. Enqueue is GATED on an
 * active consent (yetkiKapisi) and a resolvable connector path (connectorCoz) — fail-closed: no
 * consent or no path → the job is NOT created (or recorded mudahale_gerekli). The actual run happens
 * on the VPS worker (Phase 2), which claims from mali_worker_isleri. Scoped by musavir_id + ownership.
 */
import { NextRequest, NextResponse } from 'next/server'
import { randomUUID, createHash } from 'crypto'
import { servisSupabase, maliMusavir, musteriSahibiMi } from '@/lib/mali/musteri-dosyasi/sunucu'
import { yetkiKapisi } from '@/lib/mali/musteri-dosyasi/yetki'
import { connectorCoz } from '@/lib/mali/connectors/muhasebe'
import { oncelik } from '@/lib/mali/worker/isTipleri'
import { denetimKaydiOlustur } from '@/lib/mali/musteri-dosyasi/denetimKaydi'
import { IS_KAPSAM, type IsTuru, type Tetik, type YetkiKaydi } from '@/lib/mali/musteri-dosyasi/tipler'

const IS_TURLERI = Object.keys(IS_KAPSAM) as IsTuru[]
const TETIKLER: Tetik[] = ['manual', 'scheduled', 'periodic']

export async function GET(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı.' }, { status: 401 })
  const musteriId = req.nextUrl.searchParams.get('musteri_id') || ''
  if (!(await musteriSahibiMi(sb, musavirId, musteriId))) return NextResponse.json({ error: 'Müşteri bulunamadı.' }, { status: 404 })
  const { data, error } = await sb.from('mali_worker_isleri')
    .select('id, tur, durum, tetik, oncelik, hata, deneme, created_at').eq('musavir_id', musavirId).eq('musteri_id', musteriId)
    .order('created_at', { ascending: false }).limit(50)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, data })
}

export async function POST(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı.' }, { status: 401 })
  const body = await req.json()
  const { musteri_id, tur, tetik, params } = body || {}
  if (!(await musteriSahibiMi(sb, musavirId, musteri_id))) return NextResponse.json({ error: 'Müşteri bulunamadı.' }, { status: 404 })
  if (!IS_TURLERI.includes(tur)) return NextResponse.json({ error: 'Geçersiz iş türü.' }, { status: 400 })
  const tetikDeger: Tetik = TETIKLER.includes(tetik) ? tetik : 'manual'

  // Load the client's connection config + active consent.
  const { data: musteri } = await sb.from('mali_musteriler').select('muhasebe_sistemi, baglanti_tipi').eq('id', musteri_id).eq('musavir_id', musavirId).maybeSingle()
  if (!musteri?.muhasebe_sistemi) return NextResponse.json({ error: 'Müşterinin muhasebe sistemi tanımlı değil.' }, { status: 400 })

  const coz = connectorCoz(musteri.muhasebe_sistemi, musteri.baglanti_tipi)
  if (!coz.gecerliMi) return NextResponse.json({ error: coz.mesaj }, { status: 400 })

  const { data: yetkiler } = await sb.from('mali_musteri_yetki').select('*').eq('musavir_id', musavirId).eq('musteri_id', musteri_id)
  const kapi = yetkiKapisi((yetkiler || []) as YetkiKaydi[], tur as IsTuru)
  if (!kapi.izin) {
    await sb.from('mali_islem_log').insert(denetimKaydiOlustur({ musavir_id: musavirId, musteri_id, eylem: 'yetki_dogrula', detay: { tur, izin: false, kod: kapi.kod } }))
    return NextResponse.json({ error: `Otomasyon yetkisi yok: ${kapi.mesaj}`, kod: kapi.kod }, { status: 403 })
  }

  // Idempotency: one pending/running job per (client, type, day) unless params differ.
  const gun = new Date().toISOString().slice(0, 10)
  const idem = createHash('sha256').update([musteri_id, tur, gun, JSON.stringify(params || {})].join('|')).digest('hex').slice(0, 32)
  const { data, error } = await sb.from('mali_worker_isleri').upsert({
    id: randomUUID(), musavir_id: musavirId, musteri_id, tur, oncelik: oncelik(tur as IsTuru),
    durum: 'kuyrukta', tetik: tetikDeger, params: params || {}, idempotency_key: idem, deneme: 0,
  }, { onConflict: 'musavir_id,idempotency_key', ignoreDuplicates: true }).select().maybeSingle()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await sb.from('mali_islem_log').insert(denetimKaydiOlustur({ musavir_id: musavirId, musteri_id, is_id: data?.id ?? null, eylem: 'is_kuyruga', detay: { tur, tetik: tetikDeger, yol: coz.baglantiTipi ?? '' } }))
  return NextResponse.json({ success: true, data, yol: coz.baglantiTipi, mesaj: data ? 'İş kuyruğa alındı. İşlem özel worker tarafından yürütülecek.' : 'Aynı iş zaten kuyrukta.' })
}
