/**
 * NOTYA-ASISTAN-YUZEN-01 (Kaan, 2026-09-26) — "asistan sayfa geçişlerinde açık kalır".
 * Doktor asistanla (sesli seans ya da yazılı sohbet) çalışırken başka sayfaya geçerse oturum
 * AsistanOturumContext'te yaşar; /asistan dışındaki sayfalarda sağ altta yüzen panel görünür.
 * Bu dosya yalnız saf kararları taşır — React yok, test edilebilir.
 */

/** NOTYA-SES-SESSIZ-01: 'sessiz' = the doctor engaged the written panel while voice was live; voice session ended,
 *  server conversation kept; the mic button reconnects to the same session. */
export type SesDurumu = 'idle' | 'connecting' | 'listening' | 'speaking' | 'error' | 'sessiz'

/** Sesli seans canlı mı (bağlanıyor / dinliyor / konuşuyor). */
export function sesAktifMi(durum: SesDurumu): boolean {
  return durum === 'connecting' || durum === 'listening' || durum === 'speaking'
}

/** /asistan (ve altı) — oturumun kendi sayfası; orada yüzen panel gösterilmez. */
export function asistanSayfasiMi(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  const yol = pathname.replace(/\/+$/, '') || '/'
  return yol === '/asistan' || yol.startsWith('/asistan/')
}

export interface YuzenPanelGirdisi {
  sesDurumu: SesDurumu
  /** Sesli seansta ekranda en az bir mesaj var mı (hata sonrası panelin kaybolmaması için). */
  sesMesajiVar: boolean
  yaziliAcik: boolean
  /** Yazılı sohbette doktor en az bir soru sordu mu — yalnız açılış selamı oturum sayılmaz. */
  yaziliDoktorMesajiVar: boolean
  pathname: string | null | undefined
}

/** Oturum sürüyor mu — doktor "Kapat" diyene kadar true kalır. */
export function asistanOturumuSuruyor(g: Omit<YuzenPanelGirdisi, 'pathname'>): boolean {
  if (sesAktifMi(g.sesDurumu)) return true
  // Ses başka sayfadayken koptuysa panel hata ile görünür kalır; doktor görür ve kendisi kapatır.
  if (g.sesDurumu === 'error' && g.sesMesajiVar) return true
  return g.yaziliAcik && g.yaziliDoktorMesajiVar
}

/** Yüzen panel görünür mü: oturum sürüyor VE doktor /asistan dışında. */
export function yuzenPanelGorunur(g: YuzenPanelGirdisi): boolean {
  if (!g.pathname || asistanSayfasiMi(g.pathname)) return false
  return asistanOturumuSuruyor(g)
}

/**
 * NOTYA-ASISTAN-YUZEN-02 (Kaan, 2026-12-07): the always-on "A — Ayşe'ye sor" launcher lives on the doctor
 * pages below. /asistan is the surface itself (no launcher there); every other doctor route shows it.
 */
const DOKTOR_YOL = /^\/(dashboard\/doktor|doktor-tools)(\/|$)/
export function doktorSayfasiMi(pathname: string | null | undefined): boolean {
  return DOKTOR_YOL.test(pathname || '')
}

/**
 * Always-on launcher bubble ("A", Ayşe'ye sor) visibility: a doctor page, not /asistan, and NO live
 * session. When a session is live `yuzenPanelGorunur` takes over (the expandable panel) so the two never
 * show together. This restores the bottom-right "A" button on every doctor page — tapping it opens the
 * existing Ayşe surface (/asistan) and, for beta doctors, the explicit "Geri bildirim" affordance.
 */
export function yuzenBaslaticiGorunur(g: YuzenPanelGirdisi): boolean {
  if (!g.pathname || asistanSayfasiMi(g.pathname)) return false
  if (asistanOturumuSuruyor(g)) return false
  return doktorSayfasiMi(g.pathname)
}

/** Balon ve panel başlığındaki mikrofon durumu. */
export function mikrofonEtiketi(sesDurumu: SesDurumu, yaziliDinliyor: boolean): string {
  if (sesDurumu === 'connecting') return 'Bağlanıyor…'
  if (sesDurumu === 'listening') return 'Dinliyor'
  if (sesDurumu === 'speaking') return 'Konuşuyor'
  if (sesDurumu === 'error') return 'Bağlantı koptu'
  return yaziliDinliyor ? 'Dinliyor' : 'Yazılı sohbet'
}

/**
 * NOTYA-SAYFA-HASTA-01: the patient whose page the doctor has open — /dashboard/doktor/hastalar/<uuid>[/…] — or null.
 * Opening that page is an explicit focus signal (equal to naming the patient); the context sends it once per navigation.
 */
const SAYFA_HASTA = /^\/dashboard\/doktor\/hastalar\/([0-9a-f-]{36})(?:\/|$)/i
export function sayfaHastaId(pathname: string | null | undefined): string | null {
  const m = SAYFA_HASTA.exec(pathname || '')
  return m ? m[1].toLowerCase() : null
}
