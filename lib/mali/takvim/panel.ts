/**
 * MALI-TAKVIM-01 — Takvim panosu: PURE aggregation + bucketing (Bugün · Bu Hafta · Bu Ay).
 *
 * Read-only over facts the office already holds — it invents nothing and stores nothing. The server
 * (app/api/mali/takvim-pano) gathers the rows under müşavir isolation and hands them here; this unifies
 * them into one ordered, color-coded, date-bucketed model. No I/O (unit-tested). Türkiye only.
 *
 * Sources: beyan son günleri (per-mükellef durum Hazır/Eksik/Onay Bekliyor/Gönderildi), eksik belgeler,
 * onay bekleyenler (mali_onay_kuyrugu), personel görevleri (mali_gorevler), mevzuat hatırlatmaları,
 * Türkiye resmî tatilleri. Click targets are mali console paths (Müşteri Dosyası / onay / görev).
 */

export type TakvimKaynak = 'beyan' | 'belge' | 'onay' | 'gorev' | 'mevzuat' | 'tatil'
export type TakvimRenk = 'kritik' | 'uyari' | 'normal' | 'bilgi'
export type BeyanDurum = 'hazir' | 'eksik' | 'onay_bekliyor' | 'gonderildi'

export const BEYAN_DURUM_ETIKETI: Record<BeyanDurum, string> = {
  hazir: 'Hazır',
  eksik: 'Eksik',
  onay_bekliyor: 'Onay Bekliyor',
  gonderildi: 'Gönderildi',
}

export interface TakvimOge {
  id: string
  kaynak: TakvimKaynak
  /** yyyy-mm-dd anchor; null for dateless attention items (eksik belge, mevzuat). */
  tarih: string | null
  baslik: string
  altBaslik?: string
  musteriId: string | null
  durum?: string
  renk: TakvimRenk
  /** lower = more urgent (sort key within a bucket). */
  oncelik: number
  gun?: number
  hedefYol: string
}

export interface TakvimPano {
  bugun: TakvimOge[]
  buHafta: TakvimOge[]
  buAy: TakvimOge[]
  toplam: number
  ozet: string
}

const GUN = 86_400_000

function gunFarki(tarih: string, bugun: string): number {
  return Math.ceil((Date.parse(tarih.slice(0, 10)) - Date.parse(bugun)) / GUN)
}

/** Per-mükellef beyan durum from the office's state (pending approval wins over missing docs). */
export function beyanDurumu(opts: { gonderildi: boolean; onayBekliyor: boolean; eksikBelge: boolean }): BeyanDurum {
  if (opts.gonderildi) return 'gonderildi'
  if (opts.onayBekliyor) return 'onay_bekliyor'
  if (opts.eksikBelge) return 'eksik'
  return 'hazir'
}

function riskRengi(gun: number): TakvimRenk {
  if (gun < 0 || gun <= 3) return 'kritik'
  if (gun <= 7) return 'uyari'
  return 'normal'
}

// ─── Source row shapes (what the server gathers) ────────────────────────────────────────────────────
export interface BeyanGirdi { id: string; musteriId: string; musteriAd: string; beyanTuru: string; sonGun: string; tamamlandi: boolean; onayBekliyor: boolean; eksikBelge: boolean }
export interface BelgeGirdi { musteriId: string; musteriAd: string; eksikAdlari: string[] }
export interface OnayGirdi { id: string; musteriId: string; musteriAd: string; ozet: string }
export interface GorevGirdi { id: string; musteriId: string | null; musteriAd: string; baslik: string; durum: string; sonTarih: string | null; oncelik: number }
export interface MevzuatGirdi { id: string; baslik: string; ozet?: string; tarih: string }
export interface TatilGirdi { tarih: string; ad: string; tahmini?: boolean }

export interface TakvimGirdi {
  bugun: string // yyyy-mm-dd (Europe/Istanbul)
  beyan: BeyanGirdi[]
  belge: BelgeGirdi[]
  onay: OnayGirdi[]
  gorev: GorevGirdi[]
  mevzuat: MevzuatGirdi[]
  tatil: TatilGirdi[]
}

export function takvimOgeleri(g: TakvimGirdi): TakvimOge[] {
  const out: TakvimOge[] = []

  for (const b of g.beyan) {
    const gun = gunFarki(b.sonGun, g.bugun)
    const durum = beyanDurumu({ gonderildi: b.tamamlandi, onayBekliyor: b.onayBekliyor, eksikBelge: b.eksikBelge })
    out.push({
      id: `beyan:${b.id}`, kaynak: 'beyan', tarih: b.sonGun.slice(0, 10),
      baslik: b.beyanTuru, altBaslik: b.musteriAd, musteriId: b.musteriId,
      durum: BEYAN_DURUM_ETIKETI[durum], renk: b.tamamlandi ? 'bilgi' : riskRengi(gun),
      oncelik: b.tamamlandi ? 80 : gun < 0 ? 5 : 10 + gun, gun, hedefYol: `/dashboard/mali/musteri/${b.musteriId}`,
    })
  }
  for (const e of g.belge) {
    if (!e.eksikAdlari.length) continue
    out.push({
      id: `belge:${e.musteriId}`, kaynak: 'belge', tarih: null,
      baslik: `Eksik belge (${e.eksikAdlari.length})`, altBaslik: e.musteriAd, musteriId: e.musteriId,
      durum: e.eksikAdlari.slice(0, 3).join(', '), renk: 'uyari', oncelik: 40, hedefYol: `/dashboard/mali/musteri/${e.musteriId}`,
    })
  }
  for (const o of g.onay) {
    out.push({
      id: `onay:${o.id}`, kaynak: 'onay', tarih: null,
      baslik: 'Onay bekleyen işlem', altBaslik: o.musteriAd, musteriId: o.musteriId,
      durum: o.ozet, renk: 'uyari', oncelik: 30, hedefYol: `/dashboard/mali/review`,
    })
  }
  for (const t of g.gorev) {
    const gun = t.sonTarih ? gunFarki(t.sonTarih, g.bugun) : null
    const gecikti = t.durum === 'gecikti' || (gun !== null && gun < 0)
    out.push({
      id: `gorev:${t.id}`, kaynak: 'gorev', tarih: t.sonTarih ? t.sonTarih.slice(0, 10) : null,
      baslik: t.baslik, altBaslik: t.musteriAd || undefined, musteriId: t.musteriId,
      durum: 'Görev', renk: gecikti ? 'kritik' : gun !== null && gun <= 3 ? 'uyari' : 'normal',
      oncelik: t.oncelik, gun: gun ?? undefined, hedefYol: '/dashboard/mali/gorevler',
    })
  }
  for (const m of g.mevzuat) {
    out.push({
      id: `mevzuat:${m.id}`, kaynak: 'mevzuat', tarih: null,
      baslik: m.baslik || 'Mevzuat değişikliği', altBaslik: m.ozet, musteriId: null,
      renk: 'bilgi', oncelik: 60, hedefYol: '/dashboard/mali/mevzuat-takip',
    })
  }
  for (const t of g.tatil) {
    out.push({
      id: `tatil:${t.tarih}`, kaynak: 'tatil', tarih: t.tarih.slice(0, 10),
      baslik: t.ad + (t.tahmini ? ' (teyit edilmeli)' : ''), musteriId: null,
      durum: 'Resmî tatil', renk: 'bilgi', oncelik: 70, hedefYol: '/dashboard/mali/takvim',
    })
  }
  return out
}

function ayinSonu(bugun: string): string {
  const d = new Date(bugun + 'T00:00:00Z')
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).toISOString().slice(0, 10)
}

/** Bucket into Bugün / Bu Hafta / Bu Ay. Dateless attention items (eksik belge, mevzuat) → Bugün. */
export function takvimPano(g: TakvimGirdi): TakvimPano {
  const ogeler = takvimOgeleri(g)
  const bugun = g.bugun
  const hafta = new Date(Date.parse(bugun) + 7 * GUN).toISOString().slice(0, 10)
  const aySon = ayinSonu(bugun)
  const bugunB: TakvimOge[] = [], buHafta: TakvimOge[] = [], buAy: TakvimOge[] = []

  for (const o of ogeler) {
    const t = o.tarih
    if (!t) { bugunB.push(o); continue }           // dateless → needs attention now
    if (t <= bugun) bugunB.push(o)                 // today or overdue
    else if (t <= hafta) buHafta.push(o)           // within 7 days
    else if (t <= aySon) buAy.push(o)              // rest of this month
    // beyond this month: dropped from the three-bucket view (surfaced as the month rolls forward)
  }
  const sirala = (a: TakvimOge[]) => a.sort((x, y) => x.oncelik - y.oncelik)
  sirala(bugunB); sirala(buHafta); sirala(buAy)

  const toplam = bugunB.length + buHafta.length + buAy.length
  const kritik = [...bugunB, ...buHafta, ...buAy].filter((o) => o.renk === 'kritik').length
  const ozet = toplam === 0
    ? 'Takviminiz temiz — bugün, bu hafta ve bu ay için bekleyen bir şey yok.'
    : `${toplam} kalem: bugün ${bugunB.length}, bu hafta ${buHafta.length}, bu ay ${buAy.length}${kritik ? ` · ${kritik} kritik` : ''}.`

  return { bugun: bugunB, buHafta, buAy, toplam, ozet }
}
