/**
 * MALI-DERYA-EYLEM-01 — single enqueue path for mali_worker_isleri.
 *
 * Extracted from the inline logic in /api/mali/musteri-dosyasi/is (POST) so that BOTH that route
 * and Derya's `is_kuyruguna_al` action enqueue a worker job identically, with the SAME consent gate
 * (yetkiKapisi), connector resolution and idempotency (AYSE-EYLEM-MIMARISI §2: no second write
 * path). Türkiye only. The caller MUST have already proven this müşavir owns this müşteri.
 */
import { randomUUID, createHash } from 'crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { connectorCoz } from '@/lib/mali/connectors/muhasebe'
import { oncelik } from '@/lib/mali/worker/isTipleri'
import { denetimKaydiOlustur } from '@/lib/mali/musteri-dosyasi/denetimKaydi'
import { yetkiKapisi } from '@/lib/mali/musteri-dosyasi/yetki'
import { IS_KAPSAM, type IsTuru, type Tetik, type YetkiKaydi } from '@/lib/mali/musteri-dosyasi/tipler'

export const IS_TURLERI = Object.keys(IS_KAPSAM) as IsTuru[]
const TETIKLER: Tetik[] = ['manual', 'scheduled', 'periodic']

export type IsKuyrukSonuc =
  | { ok: true; is: Record<string, unknown> | null; yol: string | null; mesaj: string }
  | { ok: false; durum: number; hata: string; kod?: string }

export interface IsKuyrukGirdi {
  musteriId: string
  tur: string
  tetik?: string
  params?: Record<string, unknown>
}

export async function isKuyrugaEkle(sb: SupabaseClient, musavirId: string, g: IsKuyrukGirdi): Promise<IsKuyrukSonuc> {
  if (!IS_TURLERI.includes(g.tur as IsTuru)) return { ok: false, durum: 400, hata: 'Geçersiz iş türü.' }
  const tur = g.tur as IsTuru
  const tetikDeger: Tetik = TETIKLER.includes(g.tetik as Tetik) ? (g.tetik as Tetik) : 'manual'

  const { data: musteri } = await sb
    .from('mali_musteriler')
    .select('muhasebe_sistemi, baglanti_tipi')
    .eq('id', g.musteriId)
    .eq('musavir_id', musavirId)
    .maybeSingle()
  if (!musteri?.muhasebe_sistemi) return { ok: false, durum: 400, hata: 'Müşterinin muhasebe sistemi tanımlı değil. Önce Ayarlar → Bağlantılar’dan tanımlayın.' }

  const coz = connectorCoz(musteri.muhasebe_sistemi, musteri.baglanti_tipi)
  if (!coz.gecerliMi) return { ok: false, durum: 400, hata: coz.mesaj }

  const { data: yetkiler } = await sb.from('mali_musteri_yetki').select('*').eq('musavir_id', musavirId).eq('musteri_id', g.musteriId)
  const kapi = yetkiKapisi((yetkiler || []) as YetkiKaydi[], tur)
  if (!kapi.izin) {
    await sb.from('mali_islem_log').insert(denetimKaydiOlustur({ musavir_id: musavirId, musteri_id: g.musteriId, eylem: 'yetki_dogrula', detay: { tur, izin: false, kod: kapi.kod } }))
    return { ok: false, durum: 403, hata: `Otomasyon yetkisi yok: ${kapi.mesaj}`, kod: kapi.kod }
  }

  const gun = new Date().toISOString().slice(0, 10)
  const idem = createHash('sha256').update([g.musteriId, tur, gun, JSON.stringify(g.params || {})].join('|')).digest('hex').slice(0, 32)
  const { data, error } = await sb
    .from('mali_worker_isleri')
    .upsert(
      { id: randomUUID(), musavir_id: musavirId, musteri_id: g.musteriId, tur, oncelik: oncelik(tur), durum: 'kuyrukta', tetik: tetikDeger, params: g.params || {}, idempotency_key: idem, deneme: 0 },
      { onConflict: 'musavir_id,idempotency_key', ignoreDuplicates: true }
    )
    .select()
    .maybeSingle()
  if (error) return { ok: false, durum: 500, hata: error.message }

  await sb.from('mali_islem_log').insert(denetimKaydiOlustur({ musavir_id: musavirId, musteri_id: g.musteriId, is_id: data?.id ?? null, eylem: 'is_kuyruga', detay: { tur, tetik: tetikDeger, yol: coz.baglantiTipi ?? '' } }))
  return { ok: true, is: (data as Record<string, unknown>) ?? null, yol: coz.baglantiTipi ?? null, mesaj: data ? 'İş kuyruğa alındı. İşlem özel worker tarafından yürütülecek.' : 'Aynı iş zaten kuyrukta.' }
}
