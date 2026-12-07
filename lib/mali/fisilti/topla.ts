/**
 * MALI-FISILTI-01 — server collector. Gathers, UNDER müşavir isolation (every query .eq('musavir_id')),
 * the facts the proactive layer surfaces, and feeds them to the pure engine (motor.ts). It UNIFIES the
 * SAME sources the existing mali reminders already use — beyan takvimi, eksikBelge (the hatırlatma
 * cron's own engine), the onay queue, worker jobs, and the mevzuat snapshot — so there is ONE set of
 * facts, surfaced inbound to the müşavir here and sent outbound to the mükellef by the cron.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { eksikBelgeBul, isletmeTipiCoz, type BelgeTuru } from '@/lib/mali/muhasebe/eksikBelge'
import { hepsiniTopla, type BeyanSatiri, type BelgeEksik, type OnaySatiri, type IsSatiri, type GorevSatiri, type MevzuatSatiri } from './motor'
import type { MaliFisiltiItem } from './tipler'

export async function maliFisiltiOgeleri(sb: SupabaseClient, musavirId: string): Promise<MaliFisiltiItem[]> {
  const bugun = new Date().toISOString().slice(0, 10)
  const donem = bugun.slice(0, 7)

  // Client name map (+ faaliyet for eksikBelge), scoped to this müşavir.
  const { data: musteriler } = await sb.from('mali_musteriler')
    .select('id, sirket_adi, yetkili_kisi, faaliyet_alani').eq('musavir_id', musavirId).eq('is_active', true)
  const adOf = new Map<string, string>()
  const faaliyetOf = new Map<string, string>()
  for (const m of musteriler || []) {
    adOf.set(String(m.id), String(m.sirket_adi || m.yetkili_kisi || ''))
    faaliyetOf.set(String(m.id), String(m.faaliyet_alani || ''))
  }

  // ── beyan takvimi (incomplete; the engine picks overdue + upcoming) ──
  const { data: beyanlar } = await sb.from('mali_beyan_takvimi')
    .select('id, musteri_id, beyan_turu, son_gun, tamamlandi').eq('musavir_id', musavirId).eq('tamamlandi', false)
    .order('son_gun', { ascending: true }).limit(400)
  const beyan: BeyanSatiri[] = (beyanlar || []).map((b) => ({
    id: String(b.id), musteri_id: String(b.musteri_id), musteriAd: adOf.get(String(b.musteri_id)) || '',
    beyan_turu: String(b.beyan_turu), son_gun: String(b.son_gun), tamamlandi: Boolean(b.tamamlandi),
  }))

  // ── eksik belgeler (reuse the hatırlatma cron's engine, per client, current period) ──
  const belge: BelgeEksik[] = []
  for (const [musteriId, faaliyet] of faaliyetOf) {
    const { data: belgeler } = await sb.from('mali_belgeler').select('belge_turu').eq('musavir_id', musavirId).eq('musteri_id', musteriId).eq('donem', donem)
    const gelen = [...new Set((belgeler || []).map((x) => String(x.belge_turu)))] as BelgeTuru[]
    const ad = adOf.get(musteriId) || ''
    const eksik = eksikBelgeBul(isletmeTipiCoz(faaliyet), gelen, ad)
    if (eksik.eksikler.length) belge.push({ musteri_id: musteriId, musteriAd: ad, eksikler: eksik.eksikler.map((e) => e.ad) })
  }

  // ── onay bekleyen işlemler ──
  const { data: onaylar } = await sb.from('mali_onay_kuyrugu')
    .select('id, musteri_id, tur, ozet, created_at').eq('musavir_id', musavirId).eq('durum', 'bekliyor')
    .order('created_at', { ascending: true }).limit(200)
  const onay: OnaySatiri[] = (onaylar || []).map((o) => ({
    id: String(o.id), musteri_id: String(o.musteri_id), musteriAd: adOf.get(String(o.musteri_id)) || '',
    tur: String(o.tur), ozet: String(o.ozet), created_at: String(o.created_at),
  }))

  // ── geç kalan / takılan işler ──
  const { data: isler } = await sb.from('mali_worker_isleri')
    .select('id, musteri_id, tur, durum, created_at').eq('musavir_id', musavirId).in('durum', ['hata', 'mudahale_gerekli'])
    .order('created_at', { ascending: true }).limit(200)
  const is: IsSatiri[] = (isler || []).map((i) => ({
    id: String(i.id), musteri_id: String(i.musteri_id), musteriAd: adOf.get(String(i.musteri_id)) || '',
    tur: String(i.tur), durum: String(i.durum), created_at: String(i.created_at),
  }))

  // ── açık ofis görevleri (bekliyor/gecikti; MALI-GOREV-01) — görev/gecikmiş-görev sinyalleri ──
  let gorev: GorevSatiri[] = []
  try {
    const { data: gorevler } = await sb.from('mali_gorevler')
      .select('id, musteri_id, baslik, durum, son_tarih, created_at').eq('musavir_id', musavirId)
      .in('durum', ['bekliyor', 'gecikti']).order('son_tarih', { ascending: true, nullsFirst: false }).limit(200)
    gorev = (gorevler || []).map((g) => ({
      id: String(g.id), musteri_id: g.musteri_id ? String(g.musteri_id) : null,
      musteriAd: g.musteri_id ? (adOf.get(String(g.musteri_id)) || '') : '',
      baslik: String(g.baslik || ''), durum: String(g.durum), son_tarih: g.son_tarih ? String(g.son_tarih) : null, created_at: String(g.created_at),
    }))
  } catch { /* table may not be applied yet (migration 237); görevler are optional */ }

  // ── mevzuat uyarıları (migration 229 snapshot; müşavir-wide) — best-effort ──
  let mevzuat: MevzuatSatiri[] = []
  try {
    const { data: mv } = await sb.from('mali_mevzuat_kayit').select('id, baslik, ozet, created_at').order('created_at', { ascending: false }).limit(10)
    mevzuat = (mv || []).map((m) => ({ id: String(m.id), baslik: String(m.baslik || ''), ozet: m.ozet ? String(m.ozet) : undefined, created_at: String(m.created_at) }))
  } catch { /* table may not be applied yet; mevzuat is optional */ }

  return hepsiniTopla({ beyan, belge, onay, is, gorev, mevzuat })
}
