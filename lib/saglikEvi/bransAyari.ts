/**
 * HASTA-PORTALI-GUNLUK — per-branş configuration of the daily health home. CORE feature: every one of the 30 medical
 * branches and the 10 Özel Branşlar resolves to a config here (an unknown / empty branch gets the general default).
 * What differs per branş is DATA — which quick-add measurements are shown, the daily measurement goal, whether the home
 * leans on adherence or on measurements, which badges apply and which cards are drawn — never a forked screen.
 *
 * brans-alan-sizmasi: branş-specific pieces are gated here and nowhere else —
 *  - 'ates_ilac' (fever + fever-medicine log, "Verdim" with time since the last dose) is pediatri / çocuk cerrahisi only;
 *  - the 'gebelik' BP profile applies only to a Kadın Hastalıkları ve Doğum token WITH an active pregnancy record
 *    ('gebelik32' from gestational week 32 — SB DÖB 2026 130/80 line);
 *  - LDL target card only for the cardiometabolic branches.
 * Deeper branş modules (photo diary, family account, voice / WhatsApp entry, safe patient guide, micro tasks) are
 * Phase 2 — docs/OPEN-COMMITMENTS.md § HASTA-PORTALI-GUNLUK-FAZ2.
 * HASTA-MODULLERI (2026-11-24): a row here is now the branş's FALLBACK and its follow-up scope — which modules are on is
 * resolved per patient in lib/saglikEvi/moduller.ts (doctor switches > diagnoses / drugs > patient choice > this row).
 */
import type { OlcumTipi } from './tipler'
import type { HedefProfili } from './hedefler'
import { bransAnahtari } from '@/lib/specialties/bransAnahtari'
import { klinikSlugCoz } from '@/lib/specialties/klinikDikey'

export type GunlukKarti = 'ates_ilac' | 'ldl' | 'su_sayaci' | 'kilo_egilim'

export interface BransGunlukAyari {
  /** Quick-add measurement tiles, in display order. */
  olcumler: OlcumTipi[]
  /** Readings per day that fill the daily "Ölçüm" ring, per kind (absent = the catalog default). */
  gunlukHedef: Partial<Record<OlcumTipi, number>>
  /** 'olcum' = measurements first on Bugün; 'uyum' = doses first (derm / KBB / göz …). */
  vurgu: 'olcum' | 'uyum'
  kartlar: GunlukKarti[]
  /** Weight gain (+2 kg / 3 days) notifies the doctor (heart / kidney follow-up). */
  kiloHekimeBildir: boolean
  /**
   * BRANS-PAKETI (Kaan, 2026-11-27) — deliberate brake: readings of these kinds are still recorded, trended and shown,
   * but never feed the habit / game layer (streak days, badges, karne). Diyetisyen: weight loss is never gamified.
   */
  oyunDisi?: OlcumTipi[]
}

const KARDIYOMETABOLIK: BransGunlukAyari = { olcumler: ['kb', 'glukoz', 'kilo', 'nabiz'], gunlukHedef: { kb: 2, glukoz: 2, kilo: 0, nabiz: 0 }, vurgu: 'olcum', kartlar: ['ldl', 'kilo_egilim'], kiloHekimeBildir: false }
const UYUM: BransGunlukAyari = { olcumler: [], gunlukHedef: {}, vurgu: 'uyum', kartlar: [], kiloHekimeBildir: false }
const GENEL: BransGunlukAyari = { olcumler: ['kb', 'nabiz', 'kilo'], gunlukHedef: { kb: 1, nabiz: 0, kilo: 0 }, vurgu: 'uyum', kartlar: [], kiloHekimeBildir: false }

/** The 30 medical branches (lib/doktor/specialties.ts keys). Every key is listed on purpose — the test enforces it. */
export const TIBBI_BRANS_AYARLARI: Record<string, BransGunlukAyari> = {
  dahiliye: KARDIYOMETABOLIK,
  endokrinoloji: KARDIYOMETABOLIK,
  kardiyoloji: { ...KARDIYOMETABOLIK, kiloHekimeBildir: true },
  'aile-hekimligi': KARDIYOMETABOLIK,
  nefroloji: { olcumler: ['kb', 'kilo', 'glukoz', 'nabiz'], gunlukHedef: { kb: 2, kilo: 1, glukoz: 0, nabiz: 0 }, vurgu: 'olcum', kartlar: ['ldl', 'kilo_egilim'], kiloHekimeBildir: true },
  'kalp-damar-cerrahisi': { olcumler: ['kb', 'nabiz', 'kilo'], gunlukHedef: { kb: 1, nabiz: 1, kilo: 0 }, vurgu: 'olcum', kartlar: ['kilo_egilim'], kiloHekimeBildir: true },
  pediatri: { olcumler: ['ates', 'kilo'], gunlukHedef: { ates: 0, kilo: 0 }, vurgu: 'uyum', kartlar: ['ates_ilac'], kiloHekimeBildir: false },
  'cocuk-cerrahisi': { olcumler: ['ates', 'kilo'], gunlukHedef: { ates: 0, kilo: 0 }, vurgu: 'uyum', kartlar: ['ates_ilac'], kiloHekimeBildir: false },
  'kadin-hastaliklari-dogum': { olcumler: ['kb', 'kilo'], gunlukHedef: { kb: 1, kilo: 0 }, vurgu: 'olcum', kartlar: ['kilo_egilim'], kiloHekimeBildir: false },
  'gogus-hastaliklari': { olcumler: ['spo2', 'nabiz', 'ates'], gunlukHedef: { spo2: 1, nabiz: 0, ates: 0 }, vurgu: 'olcum', kartlar: [], kiloHekimeBildir: false },
  'enfeksiyon-hastaliklari': { olcumler: ['ates', 'nabiz'], gunlukHedef: { ates: 1, nabiz: 0 }, vurgu: 'uyum', kartlar: [], kiloHekimeBildir: false },
  onkoloji: { olcumler: ['ates', 'kilo', 'nabiz'], gunlukHedef: { ates: 1, kilo: 0, nabiz: 0 }, vurgu: 'uyum', kartlar: ['kilo_egilim'], kiloHekimeBildir: false },
  noroloji: { olcumler: ['kb', 'nabiz'], gunlukHedef: { kb: 1, nabiz: 0 }, vurgu: 'uyum', kartlar: [], kiloHekimeBildir: false },
  'beyin-cerrahisi': { olcumler: ['ates', 'kb'], gunlukHedef: { ates: 0, kb: 0 }, vurgu: 'uyum', kartlar: [], kiloHekimeBildir: false },
  'genel-cerrahi': { olcumler: ['ates', 'kilo'], gunlukHedef: { ates: 0, kilo: 0 }, vurgu: 'uyum', kartlar: [], kiloHekimeBildir: false },
  'gogus-cerrahisi': { olcumler: ['spo2', 'ates', 'nabiz'], gunlukHedef: { spo2: 1, ates: 0, nabiz: 0 }, vurgu: 'olcum', kartlar: [], kiloHekimeBildir: false },
  'plastik-cerrahi': { olcumler: ['ates'], gunlukHedef: { ates: 0 }, vurgu: 'uyum', kartlar: [], kiloHekimeBildir: false },
  anestezi: { olcumler: ['kb', 'nabiz', 'spo2'], gunlukHedef: { kb: 0, nabiz: 0, spo2: 0 }, vurgu: 'uyum', kartlar: [], kiloHekimeBildir: false },
  'acil-tip': { olcumler: ['ates', 'kb', 'nabiz'], gunlukHedef: { ates: 0, kb: 0, nabiz: 0 }, vurgu: 'uyum', kartlar: [], kiloHekimeBildir: false },
  gastroenteroloji: { olcumler: ['kilo', 'ates'], gunlukHedef: { kilo: 0, ates: 0 }, vurgu: 'uyum', kartlar: ['kilo_egilim'], kiloHekimeBildir: false },
  romatoloji: { olcumler: ['kb', 'kilo'], gunlukHedef: { kb: 0, kilo: 0 }, vurgu: 'uyum', kartlar: [], kiloHekimeBildir: false },
  'spor-hekimligi': { olcumler: ['nabiz', 'kilo'], gunlukHedef: { nabiz: 0, kilo: 0 }, vurgu: 'uyum', kartlar: [], kiloHekimeBildir: false },
  ortopedi: { olcumler: [], gunlukHedef: {}, vurgu: 'uyum', kartlar: [], kiloHekimeBildir: false },
  'fizik-tedavi': { olcumler: [], gunlukHedef: {}, vurgu: 'uyum', kartlar: [], kiloHekimeBildir: false },
  uroloji: { olcumler: ['ates'], gunlukHedef: { ates: 0 }, vurgu: 'uyum', kartlar: [], kiloHekimeBildir: false },
  psikiyatri: UYUM,
  dermatoloji: UYUM,
  'kulak-burun-bogaz': UYUM,
  'goz-hastaliklari': UYUM,
  radyoloji: UYUM,
}

/** The 10 Özel Branşlar (KLINIK_YENI_SLUGS). */
export const OZEL_BRANS_AYARLARI: Record<string, BransGunlukAyari> = {
  diyetisyen: { olcumler: ['kilo', 'bel', 'su'], gunlukHedef: { kilo: 0, bel: 0, su: 8 }, vurgu: 'olcum', kartlar: ['su_sayaci', 'kilo_egilim'], kiloHekimeBildir: false, oyunDisi: ['kilo', 'bel'] },
  longevity: { olcumler: ['kb', 'glukoz', 'kilo', 'nabiz', 'spo2'], gunlukHedef: { kb: 1, glukoz: 0, kilo: 0, nabiz: 0, spo2: 0 }, vurgu: 'olcum', kartlar: ['ldl', 'kilo_egilim'], kiloHekimeBildir: false },
  fizyoterapi: UYUM,
  ergoterapi: UYUM,
  'klinik-psikolog': UYUM,
  odyoloji: UYUM,
  'sac-ekimi': UYUM,
  'estetik-cerrahi': { olcumler: ['ates'], gunlukHedef: { ates: 0 }, vurgu: 'uyum', kartlar: [], kiloHekimeBildir: false },
  'medikal-estetik': UYUM,
  'klinik-dermatoloji': UYUM,
}

export const VARSAYILAN_GUNLUK_AYARI = GENEL

/** Resolve a doctor's free-text specialty to a config. Özel Branş slugs first (bransAnahtari returns null for them). */
export function bransGunlukAyari(doktorBransi: string | null | undefined): { anahtar: string; ayar: BransGunlukAyari } {
  const klinik = klinikSlugCoz(doktorBransi)
  if (klinik && OZEL_BRANS_AYARLARI[klinik]) return { anahtar: klinik, ayar: OZEL_BRANS_AYARLARI[klinik] }
  const b = bransAnahtari(doktorBransi)
  if (b && TIBBI_BRANS_AYARLARI[b]) return { anahtar: b, ayar: TIBBI_BRANS_AYARLARI[b] }
  return { anahtar: 'genel', ayar: GENEL }
}

/** Target profile: pregnancy thresholds only for a KD doctor with an active pregnancy on the chart; from week 32 the
 *  stricter SB DÖB 2026 line (KD-GEBE-TA-130-80). Unknown week → the 140/90 profile. */
export function hedefProfili(bransAnahtar: string, gebelikAktif: boolean, gebelikHaftasiDegeri: number | null = null): HedefProfili {
  if (bransAnahtar !== 'kadin-hastaliklari-dogum' || !gebelikAktif) return 'genel'
  return gebelikHaftasiDegeri != null && gebelikHaftasiDegeri >= 32 ? 'gebelik32' : 'gebelik'
}

const GUN_ISO = /^\d{4}-\d{2}-\d{2}/
/** Completed gestational weeks today: corrected EDD (TDT − 280 days) first, else LMP (SAT). null when unknown or out of
 *  range (0–45 weeks). */
export function gebelikHaftasi(sat: string | null | undefined, tdt: string | null | undefined, simdiMs: number): number | null {
  const gun = (s: string | null | undefined) => (s && GUN_ISO.test(s) ? Date.parse(`${s.slice(0, 10)}T00:00:00Z`) : NaN)
  const t = gun(tdt), s = gun(sat)
  const basMs = !Number.isNaN(t) ? t - 280 * 86400000 : !Number.isNaN(s) ? s : NaN
  if (Number.isNaN(basMs)) return null
  const hafta = Math.floor((simdiMs - basMs) / (7 * 86400000))
  return hafta >= 0 && hafta <= 45 ? hafta : null
}
