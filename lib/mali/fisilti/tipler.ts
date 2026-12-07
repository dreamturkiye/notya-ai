/**
 * MALI-FISILTI-01 — the mali ("müşavir") Fısıltı proactive layer, ported from the doctor engine.
 *
 * REUSE, NOT FORK: the correctness-critical hide primitives (fact-bound content hash + "7 gün sonra
 * hatırlat" window) are imported from lib/doktor/fisiltiGizle.ts, and the one-proactive-card /
 * oldest-most-urgent-first / "self-clears when the fact is resolved" PATTERN is the same as the
 * doctor's. Only the DOMAIN is injected here: instead of clinical kohort flags, mali surfaces, per
 * mükellef, the müşavir's own never-miss items — yaklaşan/geçmiş beyan son günleri, eksik belgeler,
 * onay bekleyen işlemler, geç kalan işler, mevzuat uyarıları. It UNIFIES the facts the existing
 * hatırlatma cron + beyan takvimi + mevzuat watch + onay queue already hold — one proactive system,
 * surfaced inbound to the müşavir (the cron sends the same facts outbound to the mükellef).
 *
 * Mali-gated: this never touches the 40 doctor branches and the doctor fısıltı is unchanged.
 */

/** The mali source a whisper came from — the mali analogue of the doctor FisiltiItem.kaynak. */
export type MaliKaynak = 'beyan' | 'belge' | 'onay' | 'is' | 'gorev' | 'mevzuat'

export interface MaliFisiltiItem {
  /** Stable across reloads: kaynak + the row's own id, so the UI/Derya can reference "this one". */
  id: string
  kaynak: MaliKaynak
  /** The client this is about ('' for a müşavir-wide item like a mevzuat change). */
  musteriId: string
  /** Client display name ('' / 'Tüm mükellefler' for müşavir-wide). */
  musteriAd: string
  baslik: string
  detay: string[]
  /** Drives ordering (oldest/most overdue first); ISO or null. */
  enErkenTarih: string | null
  /** Urgency bucket (lower = more urgent) — see SIRA. */
  oncelik: number
  /** Where to go to see/resolve it (a mali console path). */
  hedefYol: string
  toplamBekleyen: number
}

/**
 * Urgency order (lower runs first): overdue beyan → overdue görev → stuck job → upcoming beyan →
 * pending approval → open görev → missing docs → mevzuat.
 */
export const SIRA = {
  beyan_gecti: 10,
  gorev_gecti: 15,
  is_mudahale: 20,
  beyan_yaklasan: 30,
  onay: 40,
  gorev: 45,
  belge: 50,
  mevzuat: 60,
} as const
