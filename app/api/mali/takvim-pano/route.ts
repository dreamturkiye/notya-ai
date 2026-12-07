/**
 * MALI-TAKVIM-01 — GET /api/mali/takvim-pano. One READ-ONLY aggregation endpoint for the Takvim panosu
 * (Bugün · Bu Hafta · Bu Ay). Separate from /api/mali/takvim, which is the existing beyan-alert/Telegram
 * tool endpoint (mali-tools/takvim) — this does NOT replace it; it aggregates across every source.
 *
 * Unifies the office's existing facts under müşavir isolation (every query .eq('musavir_id')), bounded
 * by the staff member's role + mükellef scope like the rest of the vertical: beyan son günleri
 * (mali_beyan_takvimi, with per-mükellef durum), eksik belgeler (eksikBelgeBul), onay bekleyenler
 * (mali_onay_kuyrugu), personel görevleri (mali_gorevler via gorevleriListele), mevzuat (migration 229),
 * and Türkiye resmî tatilleri (in-repo static). Invents nothing, stores nothing. Türkiye only.
 */
import { NextRequest, NextResponse } from 'next/server'
import { servisSupabase, maliEkipKullanici, musteriKapsamindaMi } from '@/lib/mali/musteri-dosyasi/sunucu'
import { eksikBelgeBul, isletmeTipiCoz, type BelgeTuru } from '@/lib/mali/muhasebe/eksikBelge'
import { gorevleriListele } from '@/lib/mali/gorev/sunucu'
import { resmiTatiller } from '@/lib/mali/takvim/resmiTatiller'
import { takvimPano, type BeyanGirdi, type BelgeGirdi, type GorevGirdi, type MevzuatGirdi, type OnayGirdi } from '@/lib/mali/takvim/panel'

export const dynamic = 'force-dynamic'

const GUN = 86_400_000

export async function GET(req: NextRequest) {
  const sb = servisSupabase()
  const ekip = await maliEkipKullanici(req, sb)
  if (!ekip) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })

  const bugun = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' })
  const donem = bugun.slice(0, 7)
  const ayIleri = new Date(Date.parse(bugun) + 45 * GUN).toISOString().slice(0, 10)

  // Client roster, scoped (a staff member sees only their allow-list).
  const { data: musteriler } = await sb.from('mali_musteriler')
    .select('id, sirket_adi, yetkili_kisi, faaliyet_alani').eq('musavir_id', ekip.musavirId).eq('is_active', true)
  const kapsamli = (musteriler || []).filter((m) => musteriKapsamindaMi(ekip, String(m.id)))
  const adOf = new Map<string, string>()
  const faaliyetOf = new Map<string, string>()
  for (const m of kapsamli) { adOf.set(String(m.id), String(m.sirket_adi || m.yetkili_kisi || '')); faaliyetOf.set(String(m.id), String(m.faaliyet_alani || '')) }
  const izinliIdler = new Set(kapsamli.map((m) => String(m.id)))

  // Pending approvals → set of müşteri + onay list.
  const { data: onaylar } = await sb.from('mali_onay_kuyrugu')
    .select('id, musteri_id, ozet').eq('musavir_id', ekip.musavirId).eq('durum', 'bekliyor').limit(200)
  const onayMusteri = new Set<string>()
  const onay: OnayGirdi[] = []
  for (const o of onaylar || []) {
    const mid = String(o.musteri_id)
    if (!izinliIdler.has(mid)) continue
    onayMusteri.add(mid)
    onay.push({ id: String(o.id), musteriId: mid, musteriAd: adOf.get(mid) || '', ozet: String(o.ozet || '') })
  }

  // Missing documents per client (current period) → signal + set.
  const belge: BelgeGirdi[] = []
  const eksikMusteri = new Set<string>()
  for (const [musteriId, faaliyet] of faaliyetOf) {
    const { data: belgeler } = await sb.from('mali_belgeler').select('belge_turu').eq('musavir_id', ekip.musavirId).eq('musteri_id', musteriId).eq('donem', donem)
    const gelen = [...new Set((belgeler || []).map((x) => String(x.belge_turu)))] as BelgeTuru[]
    const rapor = eksikBelgeBul(isletmeTipiCoz(faaliyet), gelen, adOf.get(musteriId) || '')
    if (rapor.eksikler.length) { eksikMusteri.add(musteriId); belge.push({ musteriId, musteriAd: adOf.get(musteriId) || '', eksikAdlari: rapor.eksikler.map((e) => e.ad) }) }
  }

  // Beyan deadlines (incomplete + recently completed in window), with per-mükellef durum.
  const { data: beyanlar } = await sb.from('mali_beyan_takvimi')
    .select('id, musteri_id, beyan_turu, son_gun, tamamlandi').eq('musavir_id', ekip.musavirId)
    .lte('son_gun', ayIleri).order('son_gun', { ascending: true }).limit(500)
  const beyan: BeyanGirdi[] = (beyanlar || []).filter((b) => izinliIdler.has(String(b.musteri_id))).map((b) => {
    const mid = String(b.musteri_id)
    return { id: String(b.id), musteriId: mid, musteriAd: adOf.get(mid) || '', beyanTuru: String(b.beyan_turu), sonGun: String(b.son_gun), tamamlandi: Boolean(b.tamamlandi), onayBekliyor: onayMusteri.has(mid), eksikBelge: eksikMusteri.has(mid) }
  })

  // Open görevler (scoped by role inside gorevleriListele).
  const gorevRows = await gorevleriListele(sb, ekip, {})
  const gorev: GorevGirdi[] = gorevRows.map((t) => ({ id: t.id, musteriId: t.musteri_id, musteriAd: t.musteri_id ? (adOf.get(t.musteri_id) || '') : '', baslik: t.baslik, durum: t.durum, sonTarih: t.son_tarih, oncelik: t.oncelik }))

  // Mevzuat (müşavir-wide; best-effort).
  let mevzuat: MevzuatGirdi[] = []
  try {
    const { data: mv } = await sb.from('mali_mevzuat_kayit').select('id, baslik, ozet, created_at').order('created_at', { ascending: false }).limit(8)
    mevzuat = (mv || []).map((m) => ({ id: String(m.id), baslik: String(m.baslik || ''), ozet: m.ozet ? String(m.ozet) : undefined, tarih: String(m.created_at).slice(0, 10) }))
  } catch { /* table may be unapplied */ }

  const tatiller = resmiTatiller(bugun, ayIleri).map((t) => ({ tarih: t.tarih, ad: t.ad, tahmini: t.tahmini }))

  const pano = takvimPano({ bugun, beyan, belge, onay, gorev, mevzuat, tatil: tatiller })
  return NextResponse.json({ success: true, ...pano, rol: ekip.rol })
}
