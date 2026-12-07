/**
 * MALI-GOREV-01 — ekip-aware görev operations (list / status / assign). The write-core
 * (gorevSatiriEkle) and the sekreter otomasyonu (sekreterGorevleriOlustur) live in yaz.ts (next/server
 * free, reused by Derya's eylem layer); this module adds the role + mükellef-scope checks on top.
 *
 * Isolation spine: every query scoped by musavir_id; a mükellef-bound görev is verified with
 * musteriSahibiMi before write; a staff member sees/acts only on görevler assigned to them within their
 * mükellef scope (lib/mali/personel). Lifecycle events go to mali_islem_log via denetimKaydi.ts.
 * Türkiye only.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { musteriSahibiMi, musteriKapsamindaMi } from '@/lib/mali/musteri-dosyasi/sunucu'
import type { MaliEkipKullanici } from '@/lib/mali/musteri-dosyasi/sunucu'
import { denetimKaydiOlustur } from '@/lib/mali/musteri-dosyasi/denetimKaydi'
import {
  ACIK_DURUMLAR, gorevGecikmisMi, gorevGecisiGecerliMi, gorevSirala,
  type GorevDurum, type GorevGirdisi, type MaliGorev,
} from './tipler'
import { bugunTR, gorevSatiriEkle, type GorevYazSonuc } from './yaz'

// Re-export so routes have a single görev server surface.
export { sekreterGorevleriOlustur } from './yaz'
export type { GorevYazSonuc } from './yaz'

/** A staff member filter: only görevler assigned to them. The müşavir sees everything in the office. */
function personelKisidi(ekip: MaliEkipKullanici): string | null {
  return ekip.rol === 'musavir' ? null : (ekip.personelId ?? '__yok__')
}

export interface GorevListeSecenek {
  musteriId?: string | null
  durum?: GorevDurum | null
  /** Include done/cancelled too (default false = open görevler only). */
  hepsi?: boolean
}

/**
 * List görevler for the resolved caller. Müşavir: the whole office. Staff: only görevler assigned to
 * them, and only within their mükellef scope. Open görevler whose son_tarih has passed are returned as
 * 'gecikti' (lazy) so the UI and the overdue filter stay correct without a cron.
 */
export async function gorevleriListele(
  sb: SupabaseClient,
  ekip: MaliEkipKullanici,
  opts: GorevListeSecenek = {},
): Promise<MaliGorev[]> {
  let q = sb.from('mali_gorevler').select('*').eq('musavir_id', ekip.musavirId)

  if (opts.musteriId) q = q.eq('musteri_id', opts.musteriId)
  if (opts.durum) q = q.eq('durum', opts.durum)
  else if (!opts.hepsi) q = q.in('durum', ACIK_DURUMLAR as unknown as string[])

  const kisit = personelKisidi(ekip)
  if (kisit) q = q.eq('atanan_personel_id', kisit)
  if (!ekip.tumMusteriler) {
    const izinli = ekip.musteriKapsami.length ? ekip.musteriKapsami : ['00000000-0000-0000-0000-000000000000']
    q = q.or(`musteri_id.is.null,musteri_id.in.(${izinli.join(',')})`)
  }

  const { data } = await q.order('oncelik', { ascending: true }).order('son_tarih', { ascending: true, nullsFirst: false }).limit(500)
  const bugun = bugunTR()
  const satirlar = (data || []).map((r) => {
    const g = r as MaliGorev
    if (gorevGecikmisMi(g, bugun) && g.durum === 'bekliyor') g.durum = 'gecikti'
    return g
  })
  return gorevSirala(satirlar)
}

/**
 * Create a görev. A mükellef-bound görev is scope- and ownership-checked against the caller, then the
 * shared write-core (gorevSatiriEkle) inserts + audits.
 */
export async function gorevOlustur(
  sb: SupabaseClient,
  ekip: MaliEkipKullanici,
  girdi: GorevGirdisi,
): Promise<GorevYazSonuc> {
  if (girdi.musteri_id) {
    if (!musteriKapsamindaMi(ekip, girdi.musteri_id)) return { ok: false, durum: 404, hata: 'Müşteri bulunamadı.' }
    if (!(await musteriSahibiMi(sb, ekip.musavirId, girdi.musteri_id))) return { ok: false, durum: 404, hata: 'Müşteri bulunamadı.' }
  }
  return gorevSatiriEkle(sb, ekip.musavirId, girdi)
}

/**
 * Change a görev's status. Validates the transition; sets tamamlandi_at on completion ("görev bitince
 * otomatik kapanır"); audits. A staff member may only touch a görev assigned to them. Completing a
 * görev removes it from the open set, so the Fısıltı layer self-clears (the app-internal bildirim).
 */
export async function gorevDurumGuncelle(
  sb: SupabaseClient,
  ekip: MaliEkipKullanici,
  id: string,
  yeniDurum: GorevDurum,
): Promise<GorevYazSonuc> {
  const { data: mevcut } = await sb.from('mali_gorevler').select('*').eq('id', id).eq('musavir_id', ekip.musavirId).maybeSingle()
  if (!mevcut) return { ok: false, durum: 404, hata: 'Görev bulunamadı.' }
  const g = mevcut as MaliGorev

  const kisit = personelKisidi(ekip)
  if (kisit && g.atanan_personel_id !== kisit) return { ok: false, durum: 403, hata: 'Bu görev size atanmamış.' }
  if (g.musteri_id && !musteriKapsamindaMi(ekip, g.musteri_id)) return { ok: false, durum: 404, hata: 'Görev bulunamadı.' }

  const mevcutDurum: GorevDurum = gorevGecikmisMi(g, bugunTR()) && g.durum === 'bekliyor' ? 'gecikti' : g.durum
  if (!gorevGecisiGecerliMi(mevcutDurum, yeniDurum)) {
    return { ok: false, durum: 409, hata: `Görev "${mevcutDurum}" durumundan "${yeniDurum}" durumuna alınamaz.` }
  }

  const guncel: Record<string, unknown> = { durum: yeniDurum, updated_at: new Date().toISOString() }
  guncel.tamamlandi_at = yeniDurum === 'yapildi' ? new Date().toISOString() : null

  const { data, error } = await sb.from('mali_gorevler').update(guncel).eq('id', id).eq('musavir_id', ekip.musavirId).select().single()
  if (error) return { ok: false, durum: 500, hata: error.message }

  await sb.from('mali_islem_log').insert(denetimKaydiOlustur({
    musavir_id: ekip.musavirId, musteri_id: g.musteri_id,
    eylem: 'gorev_durum', detay: { tur: g.tur, once: mevcutDurum, sonra: yeniDurum },
  }))
  return { ok: true, gorev: data as MaliGorev }
}

/** Reassign a görev to a staff member (or back to the müşavir with null). Owner-only (route-enforced). */
export async function gorevAta(
  sb: SupabaseClient,
  musavirId: string,
  id: string,
  personelId: string | null,
): Promise<GorevYazSonuc> {
  const { data: mevcut } = await sb.from('mali_gorevler').select('id').eq('id', id).eq('musavir_id', musavirId).maybeSingle()
  if (!mevcut) return { ok: false, durum: 404, hata: 'Görev bulunamadı.' }

  if (personelId) {
    const { data: p } = await sb.from('mali_personel').select('id').eq('id', personelId).eq('musavir_id', musavirId).eq('aktif', true).maybeSingle()
    if (!p) return { ok: false, durum: 404, hata: 'Personel bulunamadı.' }
  }

  const { data, error } = await sb.from('mali_gorevler')
    .update({ atanan_personel_id: personelId, updated_at: new Date().toISOString() })
    .eq('id', id).eq('musavir_id', musavirId).select().single()
  if (error) return { ok: false, durum: 500, hata: error.message }

  await sb.from('mali_islem_log').insert(denetimKaydiOlustur({
    musavir_id: musavirId, eylem: 'gorev_ata', detay: { atandi: Boolean(personelId) },
  }))
  return { ok: true, gorev: data as MaliGorev }
}
