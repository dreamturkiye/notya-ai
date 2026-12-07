/**
 * MALI-FISILTI-01 — pure engine: turn the mali source rows into ordered MaliFisiltiItem[], and apply
 * the reused hide logic. No I/O here (unit-tested). The server collector (topla.ts) gathers the rows
 * and the already-stored facts; this file decides what becomes a whisper, in what order, and which
 * are hidden — reusing the doctor engine's fact-bound hash + 7-gün window.
 */
import { fisiltiIcerikOzeti, type FisiltiGizlemeKaydi } from '@/lib/doktor/fisiltiGizle'
import type { MaliFisiltiItem, MaliKaynak } from './tipler'
import { SIRA } from './tipler'

const GUN = 86_400_000
/** A beyan within this many days (and not past) is an "upcoming" whisper. */
export const BEYAN_YAKLASAN_GUN = 15
/** A mevzuat change newer than this is still worth whispering. */
export const MEVZUAT_TAZE_GUN = 30

export interface BeyanSatiri { id: string; musteri_id: string; musteriAd: string; beyan_turu: string; son_gun: string; tamamlandi: boolean }
export interface BelgeEksik { musteri_id: string; musteriAd: string; eksikler: string[] }
export interface OnaySatiri { id: string; musteri_id: string; musteriAd: string; tur: string; ozet: string; created_at: string }
export interface IsSatiri { id: string; musteri_id: string; musteriAd: string; tur: string; durum: string; created_at: string }
export interface GorevSatiri { id: string; musteri_id: string | null; musteriAd: string; baslik: string; durum: string; son_tarih: string | null; created_at: string }
export interface MevzuatSatiri { id: string; baslik: string; ozet?: string; created_at: string }

function gun(a: string): number { return Date.parse(a) }

/** Build beyan whispers (overdue or upcoming, incomplete only). */
export function beyanOgeleri(satirlar: BeyanSatiri[], simdi: number = Date.now()): MaliFisiltiItem[] {
  const out: MaliFisiltiItem[] = []
  for (const b of satirlar) {
    if (b.tamamlandi) continue
    const son = gun(b.son_gun)
    if (Number.isNaN(son)) continue
    const gecti = son < simdi
    const yaklasan = !gecti && son <= simdi + BEYAN_YAKLASAN_GUN * GUN
    if (!gecti && !yaklasan) continue
    out.push({
      id: `beyan:${b.id}`,
      kaynak: 'beyan',
      musteriId: b.musteri_id,
      musteriAd: b.musteriAd,
      baslik: gecti ? `${b.beyan_turu} beyannamesi gecikti` : `${b.beyan_turu} beyannamesi son günü yaklaşıyor`,
      detay: [`Son gün: ${b.son_gun.slice(0, 10)}`],
      enErkenTarih: b.son_gun,
      oncelik: gecti ? SIRA.beyan_gecti : SIRA.beyan_yaklasan,
      hedefYol: `/dashboard/mali/musteri/${b.musteri_id}`,
      toplamBekleyen: 0,
    })
  }
  return out
}

export function belgeOgeleri(satirlar: BelgeEksik[]): MaliFisiltiItem[] {
  return satirlar
    .filter((b) => b.eksikler.length > 0)
    .map((b) => ({
      id: `belge:${b.musteri_id}`,
      kaynak: 'belge' as MaliKaynak,
      musteriId: b.musteri_id,
      musteriAd: b.musteriAd,
      baslik: 'Eksik belgeler var',
      detay: b.eksikler.slice(0, 6),
      enErkenTarih: null,
      oncelik: SIRA.belge,
      hedefYol: `/dashboard/mali/musteri/${b.musteri_id}`,
      toplamBekleyen: 0,
    }))
}

export function onayOgeleri(satirlar: OnaySatiri[]): MaliFisiltiItem[] {
  return satirlar.map((o) => ({
    id: `onay:${o.id}`,
    kaynak: 'onay' as MaliKaynak,
    musteriId: o.musteri_id,
    musteriAd: o.musteriAd,
    baslik: 'Onay bekleyen işlem',
    detay: [o.ozet],
    enErkenTarih: o.created_at,
    oncelik: SIRA.onay,
    hedefYol: `/dashboard/mali/musteri/${o.musteri_id}`,
    toplamBekleyen: 0,
  }))
}

/** Late/stuck worker jobs (hata or mudahale_gerekli) — the "geç kalan işler" bucket. */
export function isOgeleri(satirlar: IsSatiri[]): MaliFisiltiItem[] {
  return satirlar
    .filter((i) => i.durum === 'hata' || i.durum === 'mudahale_gerekli')
    .map((i) => ({
      id: `is:${i.id}`,
      kaynak: 'is' as MaliKaynak,
      musteriId: i.musteri_id,
      musteriAd: i.musteriAd,
      baslik: i.durum === 'mudahale_gerekli' ? 'İş müdahale bekliyor' : 'İş hatayla durdu',
      detay: [`İşlem: ${i.tur}`],
      enErkenTarih: i.created_at,
      oncelik: SIRA.is_mudahale,
      hedefYol: `/dashboard/mali/musteri/${i.musteri_id}`,
      toplamBekleyen: 0,
    }))
}

/**
 * Open office görevler (bekliyor / gecikti) — the "görev / gecikmiş görev" whisper bucket. Overdue
 * görevler (son_tarih past) outrank an upcoming beyan; everything self-clears the moment the görev is
 * completed, because a done görev is no longer in this set (the app-internal bildirim). Office-wide
 * görevler (no müşteri) are surfaced too; the hedefYol points at the Görevler screen.
 */
export function gorevOgeleri(satirlar: GorevSatiri[], simdi: number = Date.now()): MaliFisiltiItem[] {
  const out: MaliFisiltiItem[] = []
  for (const g of satirlar) {
    if (g.durum !== 'bekliyor' && g.durum !== 'gecikti') continue
    const son = g.son_tarih ? gun(g.son_tarih) : NaN
    const gecti = !Number.isNaN(son) ? son < simdi : g.durum === 'gecikti'
    out.push({
      id: `gorev:${g.id}`,
      kaynak: 'gorev',
      musteriId: g.musteri_id || '',
      musteriAd: g.musteriAd || (g.musteri_id ? '' : 'Ofis görevi'),
      baslik: gecti ? `Gecikmiş görev: ${g.baslik}` : g.baslik,
      detay: g.son_tarih ? [`Son tarih: ${g.son_tarih.slice(0, 10)}`] : [],
      enErkenTarih: g.son_tarih ?? g.created_at,
      oncelik: gecti ? SIRA.gorev_gecti : SIRA.gorev,
      hedefYol: '/dashboard/mali/gorevler',
      toplamBekleyen: 0,
    })
  }
  return out
}

export function mevzuatOgeleri(satirlar: MevzuatSatiri[], simdi: number = Date.now()): MaliFisiltiItem[] {
  const esik = simdi - MEVZUAT_TAZE_GUN * GUN
  return satirlar
    .filter((m) => { const t = gun(m.created_at); return !Number.isNaN(t) && t >= esik })
    .map((m) => ({
      id: `mevzuat:${m.id}`,
      kaynak: 'mevzuat' as MaliKaynak,
      musteriId: '',
      musteriAd: 'Tüm mükellefler',
      baslik: m.baslik || 'Mevzuat değişikliği',
      detay: m.ozet ? [m.ozet] : [],
      enErkenTarih: m.created_at,
      oncelik: SIRA.mevzuat,
      hedefYol: '/dashboard/mali/mevzuat-takip',
      toplamBekleyen: 0,
    }))
}

/** Merge + order: by urgency bucket, then oldest enErkenTarih first (nulls last). */
export function sirala(ogeler: MaliFisiltiItem[]): MaliFisiltiItem[] {
  return [...ogeler].sort((a, b) => {
    if (a.oncelik !== b.oncelik) return a.oncelik - b.oncelik
    const at = a.enErkenTarih ? Date.parse(a.enErkenTarih) : Infinity
    const bt = b.enErkenTarih ? Date.parse(b.enErkenTarih) : Infinity
    return at - bt
  })
}

/**
 * Hide filter — reuses the doctor engine's fact-bound hash + window (fisiltiIcerikOzeti). A hide is
 * bound to the item's FACTS (baslik + detay + id): when a fact changes (deadline moves, a doc arrives)
 * the hash no longer matches and the item returns by itself; a '7gun' hide also expires via `until`.
 * Mali gizleme rows are mali-scoped (mali_fisilti_gizlenen) — never mixed with the doctor store.
 */
export function maliFisiltiAyir(
  ogeler: MaliFisiltiItem[],
  kayitlar: FisiltiGizlemeKaydi[],
  simdi: Date,
): { gorunen: MaliFisiltiItem[]; gizli: MaliFisiltiItem[] } {
  const gorunen: MaliFisiltiItem[] = []
  const gizli: MaliFisiltiItem[] = []
  for (const item of ogeler) {
    const ozet = fisiltiIcerikOzeti({ id: item.id, baslik: item.baslik, detay: item.detay })
    const kayit = kayitlar.find((k) =>
      k.tur === item.id &&
      k.patient_id === (item.musteriId || '-') &&
      !(k.until && new Date(k.until).getTime() <= simdi.getTime()) &&
      k.icerik_ozeti === ozet,
    )
    if (kayit) gizli.push(item)
    else gorunen.push(item)
  }
  return { gorunen, gizli }
}

export function hepsiniTopla(input: {
  beyan: BeyanSatiri[]; belge: BelgeEksik[]; onay: OnaySatiri[]; is: IsSatiri[]; gorev?: GorevSatiri[]; mevzuat: MevzuatSatiri[]
}, simdi: number = Date.now()): MaliFisiltiItem[] {
  return sirala([
    ...beyanOgeleri(input.beyan, simdi),
    ...belgeOgeleri(input.belge),
    ...onayOgeleri(input.onay),
    ...isOgeleri(input.is),
    ...gorevOgeleri(input.gorev ?? [], simdi),
    ...mevzuatOgeleri(input.mevzuat, simdi),
  ])
}
