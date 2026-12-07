/**
 * MALI-GOREV-01 — Sekreter görev otomasyonu (PURE engine).
 *
 * Turns the facts the office already holds — eksik belgeler (lib/mali/muhasebe/eksikBelge.ts) and
 * yaklaşan/riskli beyan son günleri (lib/mali/beyanTakvimiEngine.ts) — into office görev CANDIDATES
 * with a Derya-drafted Turkish mükellef message (taslak_mesaj) and a stable idempotency key
 * (otomatik_anahtar) so re-running never piles up duplicates. No I/O here (unit-tested); the server
 * (sunucu.ts → sekreterGorevleriOlustur) gathers the signals, calls this, and upserts the rows.
 *
 * REUSE, NOT FORK: the missing-document reminder text is the SAME one eksikBelge.ts writes (Derya's
 * voice); this does not re-draft it. The beyan reminder is a short Derya-voiced nudge. Türkiye only.
 */
import type { GorevGirdisi } from './tipler'

/** A missing-document signal for one mükellef in one period (built from eksikBelgeBul). */
export interface EksikBelgeSinyali {
  musteriId: string
  musteriAd: string
  /** yyyy-mm (the period the documents are missing for). */
  donem: string
  /** Human names of the missing documents (EksikRapor.eksikler[].ad). */
  eksikAdlari: string[]
  /** Derya-drafted reminder text (EksikRapor.hatirlatma); null when nothing is missing. */
  hatirlatma: string | null
}

/** A beyan-deadline risk signal for one mükellef (built from the beyan takvimi / mali_beyan_takvimi). */
export interface BeyanRiskSinyali {
  beyanId: string
  musteriId: string
  musteriAd: string
  beyanTuru: string
  /** yyyy-mm-dd deadline. */
  sonGun: string
  /** Days left (<= esik triggers a reminder görev; negative = already overdue). */
  gunKaldi: number
}

export interface OtomasyonSecenek {
  /** Assign auto görevler to this staff member (the sekreter) when set; null → the müşavir owns them. */
  atananPersonelId?: string | null
  /** Beyan this many days away (or fewer) triggers a reminder görev. Default 7. */
  riskGunEsigi?: number
}

export const VARSAYILAN_RISK_GUN = 7

/** Idempotency keys — one OPEN auto-görev per (müşavir, anahtar); the partial unique index enforces it. */
export function eksikBelgeAnahtari(musteriId: string, donem: string): string {
  return `eksik:${musteriId}:${donem}`
}
export function beyanRiskAnahtari(beyanId: string): string {
  return `beyan:${beyanId}`
}

/** Missing-document görev: collect the documents. Assigned to the sekreter; carries Derya's reminder. */
export function eksikBelgeGorevi(s: EksikBelgeSinyali, opts: OtomasyonSecenek = {}): GorevGirdisi | null {
  if (!s.eksikAdlari.length || !s.hatirlatma) return null
  const adi = s.musteriAd || 'Mükellef'
  return {
    musteri_id: s.musteriId,
    tur: 'belge_topla',
    baslik: `${adi} — eksik belge (${s.eksikAdlari.length})`,
    aciklama: `Bu dönem (${s.donem}) eksik belgeler:\n• ${s.eksikAdlari.join('\n• ')}\n\nMükellefe portal linkini gönderip belgeleri isteyin.`,
    atanan_personel_id: opts.atananPersonelId ?? null,
    kaynak: 'otomatik',
    taslak_mesaj: s.hatirlatma,
    otomatik_anahtar: eksikBelgeAnahtari(s.musteriId, s.donem),
  }
}

/** Beyan-risk görev: call/nudge the mükellef before the deadline. Assigned to the sekreter. */
export function beyanRiskiGorevi(s: BeyanRiskSinyali, opts: OtomasyonSecenek = {}): GorevGirdisi | null {
  const esik = opts.riskGunEsigi ?? VARSAYILAN_RISK_GUN
  if (s.gunKaldi > esik) return null
  const adi = s.musteriAd || 'Mükellef'
  const gunMetni = s.gunKaldi < 0
    ? `${Math.abs(s.gunKaldi)} gün geçti`
    : s.gunKaldi === 0 ? 'bugün son gün' : `${s.gunKaldi} gün kaldı`
  const taslak =
    `Merhaba${s.musteriAd ? ' ' + s.musteriAd : ''}, ${s.beyanTuru} için son gün ${s.sonGun} (${gunMetni}). ` +
    `Beyanı hazırlayabilmem için eksik belge varsa en kısa sürede iletmeniz rica olunur. Teşekkürler. — Uzman Derya Yılmaz`
  return {
    musteri_id: s.musteriId,
    tur: 'ara',
    baslik: `${adi} — ${s.beyanTuru} son günü (${gunMetni})`,
    aciklama: `${s.beyanTuru} son günü ${s.sonGun}. Mükellefi arayıp eksikleri tamamlatın; gerekirse portal linki gönderin.`,
    atanan_personel_id: opts.atananPersonelId ?? null,
    kaynak: 'otomatik',
    son_tarih: s.sonGun.slice(0, 10),
    taslak_mesaj: taslak,
    otomatik_anahtar: beyanRiskAnahtari(s.beyanId),
  }
}

/** Build every auto görev candidate from the gathered signals (dedup keys keep re-runs idempotent). */
export function otomatikGorevler(
  input: { eksikBelge: EksikBelgeSinyali[]; beyanRisk: BeyanRiskSinyali[] },
  opts: OtomasyonSecenek = {},
): GorevGirdisi[] {
  const out: GorevGirdisi[] = []
  for (const e of input.eksikBelge) {
    const g = eksikBelgeGorevi(e, opts)
    if (g) out.push(g)
  }
  for (const b of input.beyanRisk) {
    const g = beyanRiskiGorevi(b, opts)
    if (g) out.push(g)
  }
  return out
}
