/**
 * MALI-GOREV-01 — shared types + pure helpers for the office GÖREV (human task) system (migration 237).
 *
 * Türkiye-only mali vertical. A görev is a thing a PERSON in the müşavirlik office does — distinct from
 * the AGENT job queue mali_worker_isleri (which a worker claims and runs) but linkable to it. Müşavir
 * (tenant) = musavir_id; mükellef (client) = musteri_id (nullable for a genel task). A görev may be
 * assigned to a staff member (atanan_personel_id) or owned by the müşavir (null).
 *
 * Pure module: no server/DB imports; safe to import from client components (the takvim + görev UI use
 * the labels). The server layer (sunucu.ts) and the auto-creator (otomasyon.ts) build on these.
 */

export const GOREV_TURLERI = [
  'ara',               // call the mükellef
  'portal_link_gonder',// send the portal upload link
  'belge_topla',       // collect missing documents
  'z_raporu',          // request / enter the Z report
  'fis',               // fiş (voucher) work
  'ekstre',            // bank statement work
  'mutabakat',         // reconciliation
  'genel',             // free-form office task
] as const
export type GorevTuru = (typeof GOREV_TURLERI)[number]

export const GOREV_DURUMLARI = ['bekliyor', 'yapildi', 'gecikti', 'iptal'] as const
export type GorevDurum = (typeof GOREV_DURUMLARI)[number]

export const GOREV_KAYNAKLARI = ['manual', 'otomatik', 'derya'] as const
export type GorevKaynak = (typeof GOREV_KAYNAKLARI)[number]

/** An open görev is one still awaiting action (bekliyor or already-overdue gecikti). */
export const ACIK_DURUMLAR: readonly GorevDurum[] = ['bekliyor', 'gecikti']

export interface MaliGorev {
  id: string
  musavir_id: string
  musteri_id: string | null
  tur: GorevTuru
  baslik: string
  aciklama: string | null
  atanan_personel_id: string | null
  kaynak: GorevKaynak
  oncelik: number
  durum: GorevDurum
  son_tarih: string | null
  taslak_mesaj: string | null
  otomatik_anahtar: string | null
  tamamlandi_at: string | null
  created_at: string
  updated_at: string
}

/** New-görev input (server fills musavir_id, timestamps, defaults). */
export interface GorevGirdisi {
  musteri_id?: string | null
  tur: GorevTuru
  baslik: string
  aciklama?: string | null
  atanan_personel_id?: string | null
  kaynak?: GorevKaynak
  oncelik?: number
  son_tarih?: string | null
  taslak_mesaj?: string | null
  otomatik_anahtar?: string | null
}

export function gorevTuruMu(x: unknown): x is GorevTuru {
  return typeof x === 'string' && (GOREV_TURLERI as readonly string[]).includes(x)
}
export function gorevDurumuMu(x: unknown): x is GorevDurum {
  return typeof x === 'string' && (GOREV_DURUMLARI as readonly string[]).includes(x)
}

// ─── Türkçe etiketler (Türkiye-only; mali ülke yapılarında yok) ────────────────────────────────────

export const GOREV_TUR_ETIKETI: Record<GorevTuru, string> = {
  ara: 'Mükellefi ara',
  portal_link_gonder: 'Portal linki gönder',
  belge_topla: 'Belge topla',
  z_raporu: 'Z raporu iste',
  fis: 'Fiş işle',
  ekstre: 'Ekstre işle',
  mutabakat: 'Mutabakat',
  genel: 'Genel görev',
}

export const GOREV_DURUM_ETIKETI: Record<GorevDurum, string> = {
  bekliyor: 'Bekliyor',
  yapildi: 'Yapıldı',
  gecikti: 'Gecikti',
  iptal: 'İptal',
}

/** Default priority per type — the office triages calls/portal nudges before generic tasks. */
export const GOREV_VARSAYILAN_ONCELIK: Record<GorevTuru, number> = {
  ara: 20,
  portal_link_gonder: 25,
  belge_topla: 30,
  z_raporu: 35,
  ekstre: 40,
  fis: 45,
  mutabakat: 45,
  genel: 50,
}

export function gorevVarsayilanOncelik(tur: GorevTuru): number {
  return GOREV_VARSAYILAN_ONCELIK[tur] ?? 50
}

/**
 * Is an open görev overdue as of `bugun` (yyyy-mm-dd)? A görev with son_tarih strictly before today,
 * still bekliyor/gecikti, is overdue. Pure — the server marks such rows 'gecikti' lazily on read.
 */
export function gorevGecikmisMi(g: Pick<MaliGorev, 'durum' | 'son_tarih'>, bugun: string): boolean {
  if (!ACIK_DURUMLAR.includes(g.durum)) return false
  if (!g.son_tarih) return false
  return g.son_tarih.slice(0, 10) < bugun
}

/** Allowed status transitions. The müşavir/staff may complete, reopen, mark overdue, or cancel. */
const GECISLER: Record<GorevDurum, readonly GorevDurum[]> = {
  bekliyor: ['yapildi', 'gecikti', 'iptal'],
  gecikti: ['yapildi', 'bekliyor', 'iptal'],
  yapildi: ['bekliyor'],   // reopen
  iptal: ['bekliyor'],     // restore
}

export function gorevGecisiGecerliMi(mevcut: GorevDurum, yeni: GorevDurum): boolean {
  if (mevcut === yeni) return false
  return (GECISLER[mevcut] ?? []).includes(yeni)
}

/** Ordering for lists/takvim: open first, then by priority, then by soonest son_tarih (nulls last). */
export function gorevSirala<T extends Pick<MaliGorev, 'durum' | 'oncelik' | 'son_tarih'>>(gorevler: readonly T[]): T[] {
  const acikSira = (d: GorevDurum) => (ACIK_DURUMLAR.includes(d) ? 0 : d === 'yapildi' ? 1 : 2)
  return [...gorevler].sort((a, b) => {
    const da = acikSira(a.durum), db = acikSira(b.durum)
    if (da !== db) return da - db
    if (a.oncelik !== b.oncelik) return a.oncelik - b.oncelik
    const ta = a.son_tarih ? Date.parse(a.son_tarih) : Infinity
    const tb = b.son_tarih ? Date.parse(b.son_tarih) : Infinity
    return ta - tb
  })
}
