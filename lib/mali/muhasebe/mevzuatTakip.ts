/**
 * Notya Mali — proaktif mevzuat takibi (kaynak kütüğü + değişiklik tespiti). Area #7.
 *
 * Pure to its ceiling. The official source REGISTRY (Resmî Gazete, GİB, SGK, GİB tebliğ/sirküler),
 * the due-check scheduler and the change-diff/alert formatting are all built here. The one thing that
 * needs the outside world — actually FETCHING the live feeds — is the gated last-mile
 * (MALI-MEVZUAT-FEED-01, "bağlantı bekliyor"): the caller passes in already-fetched snapshots and
 * this computes what changed. No network here.
 */

export interface MevzuatKaynak {
  kod: string
  ad: string
  url: string
  kategori: 'resmi_gazete' | 'gib' | 'sgk' | 'turmob'
  /** How often the müşavir expects this checked. */
  periyot: 'gunluk' | 'haftalik' | 'aylik'
}

/** Official sources a Turkish müşavir watches (what Turkish accountants actually follow). */
export const MEVZUAT_KAYNAKLARI: readonly MevzuatKaynak[] = [
  { kod: 'rg', ad: 'Resmî Gazete', url: 'https://www.resmigazete.gov.tr', kategori: 'resmi_gazete', periyot: 'gunluk' },
  { kod: 'gib_sirkuler', ad: 'GİB Sirküler/Tebliğ', url: 'https://www.gib.gov.tr', kategori: 'gib', periyot: 'haftalik' },
  { kod: 'sgk_genelge', ad: 'SGK Genelge/Duyuru', url: 'https://www.sgk.gov.tr', kategori: 'sgk', periyot: 'haftalik' },
  { kod: 'turmob', ad: 'TÜRMOB Mevzuat Sirküleri', url: 'https://www.turmob.org.tr', kategori: 'turmob', periyot: 'haftalik' },
]

const GUN = 86_400_000
const PERIYOT_GUN: Record<MevzuatKaynak['periyot'], number> = { gunluk: 1, haftalik: 7, aylik: 30 }

/** Which sources are due to be checked, given the last-check timestamps. */
export function kontrolZamani(
  sonKontroller: Record<string, string | null>,
  simdi: number = Date.now(),
): MevzuatKaynak[] {
  return MEVZUAT_KAYNAKLARI.filter((k) => {
    const son = sonKontroller[k.kod]
    if (!son) return true
    const t = Date.parse(son)
    if (!Number.isFinite(t)) return true
    return simdi - t >= PERIYOT_GUN[k.periyot] * GUN
  })
}

export interface MevzuatKayit {
  id: string
  baslik: string
  tarih: string
  url?: string
}

export interface MevzuatDegisiklik {
  kaynakKod: string
  yeni: MevzuatKayit[]
}

/** Diff a freshly-fetched snapshot against what was seen before (by id) → new items only. */
export function degisiklikBul(kaynakKod: string, onceki: MevzuatKayit[], yeniSnapshot: MevzuatKayit[]): MevzuatDegisiklik {
  const bilinen = new Set(onceki.map((k) => k.id))
  return { kaynakKod, yeni: yeniSnapshot.filter((k) => !bilinen.has(k.id)) }
}

/**
 * Pure: extract candidate regulation items from a fetched public page's HTML. Generic over anchor
 * links with a plausible title (15–200 chars); the id is the href (stable across fetches), so the
 * diff is reliable. Kept pure so it is unit-tested without the network.
 */
export function mevzuatHtmlCoz(html: string, taban = ''): MevzuatKayit[] {
  const out: MevzuatKayit[] = []
  const gorulen = new Set<string>()
  const re = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(html))) {
    const href = m[1]
    const baslik = m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    if (baslik.length < 15 || baslik.length > 200) continue
    if (/^(ana ?sayfa|iletişim|giriş|login|menü|tümü|devamı)$/i.test(baslik)) continue
    const url = href.startsWith('http') ? href : taban ? taban.replace(/\/$/, '') + '/' + href.replace(/^\//, '') : href
    const id = url
    if (gorulen.has(id)) continue
    gorulen.add(id)
    const tar = baslik.match(/(\d{1,2}[./]\d{1,2}[./]\d{4})/)
    out.push({ id, baslik, tarih: tar ? tar[1] : new Date().toISOString().slice(0, 10), url })
    if (out.length >= 30) break
  }
  return out
}

/** Müşavir-facing alert text for new items (Derya writes it). */
export function mevzuatUyariMetni(degisiklikler: MevzuatDegisiklik[]): string | null {
  const yeni = degisiklikler.flatMap((d) => d.yeni)
  if (!yeni.length) return null
  const kaynakAd = (kod: string) => MEVZUAT_KAYNAKLARI.find((k) => k.kod === kod)?.ad ?? kod
  const satirlar = degisiklikler
    .filter((d) => d.yeni.length)
    .map((d) => `${kaynakAd(d.kaynakKod)}: ${d.yeni.length} yeni düzenleme\n` + d.yeni.slice(0, 5).map((k) => `  • ${k.tarih} — ${k.baslik}`).join('\n'))
  return `Mevzuat güncellemesi (${yeni.length} yeni):\n${satirlar.join('\n')}`
}
