/**
 * HASTA-PORTALI-GUNLUK — default targets and alert thresholds for home readings, and the merge with the doctor's
 * per-patient settings (ev_hedefler.ayarlar). Defaults are deliberately conservative starting points; the doctor owns the
 * final numbers for each patient (Ev verisi card → "Eşikleri düzenle"). Kaan's rule: always the latest edition of a
 * guideline — re-check these sources in the monthly regulatory watch (docs/OPEN-COMMITMENTS.md § MEVZUAT-TAKIP).
 *
 * Sources (latest editions at the time of writing, 2026-11):
 *  - Home blood pressure: 2024 ESC Guidelines for the management of elevated blood pressure and hypertension (home
 *    hypertension threshold ≥135/85 mmHg; treated target 120–129 systolic) and 2023 ESH Guidelines (home protocol:
 *    morning + evening for 7 days; grade 3 ≥180/110); Türk Hipertansiyon Uzlaşı Raporu (TKD / TİHD / THD) follows them.
 *    Severe ≥180/120 with symptoms = emergency (112).
 *  - Glucose: TEMD Diabetes Mellitus ve Komplikasyonlarının Tanı, Tedavi ve İzlem Kılavuzu (latest edition) — açlık /
 *    öğün öncesi 80–130 mg/dL, tokluk 2. saat <160 mg/dL; ADA Standards of Care in Diabetes—2026 (Diabetes Care 49,
 *    Suppl. 1, Dec 2025 — latest annual edition) — level 1 hypoglycaemia <70, level 2 <54 mg/dL.
 *  - EV-ACIL-SEKER (Kaan, 2026-11-25) — very high glucose: ≥300 mg/dL = hekime bildir (unchanged); ≥400 mg/dL or a meter
 *    "HI" = ACİL (symptom check + 112 when any red flag; ketone reminder when an insulin is active). Sources (latest
 *    editions, registry lib/kaynaklar/protokolKutuphanesi/belgeler.ts): SB Diyabet Tedavi ve İzlem Klinik Protokolleri
 *    (`sb-kp-diyabet`, v1.0, §3.2 Hiperglisemik Aciller — DKA / HHS red flags: kusma, karın ağrısı, bilinç değişikliği,
 *    Kussmaul solunumu, aseton kokusu, poliüri / polidipsi); TEMD DM Kılavuzu (`dernek-temd-dm`, latest edition) hiperglisemik
 *    aciller; ADA Standards of Care—2026 §6 / §16 and the ADA–EASD–JBDS–AACE–DTS hyperglycaemic crises consensus
 *    (Umpierrez et al., Diabetes Care 2024 — DKA with glucose ≥200 mg/dL, HHS ≥600 mg/dL; ketone testing in hyperglycaemia
 *    for people on insulin). 400 mg/dL sits inside the crisis range and well below the HHS cut-off, so the patient is asked
 *    about red flags early rather than late. LO and <54 mg/dL stay acil (level 2 hypoglycaemia).
 *    Hard safety ceiling GLUKOZ_ACIL_TAVAN = 450 mg/dL: a doctor may lower the acil threshold per patient, or raise it, but
 *    never above 450 — the lowest upper display limit of common home glucometers is ~500 mg/dL (above it they show "HI"),
 *    so 450 keeps a margin under it: every value a meter can still print at the top of its range stays urgent. Likewise the
 *    acil LOW threshold can never be set below 54 mg/dL (ADA level 2). Both are enforced in etkinEsikler(), whatever is
 *    stored in ev_hedefler.
 *  - Pregnancy BP (Kadın Hastalıkları ve Doğum, active pregnancy only): T.C. Sağlık Bakanlığı Doğum Öncesi Bakım
 *    Yönetim Rehberi and TJOD gebelikte hipertansiyon önerileri — ≥140/90 notify, ≥160/110 severe range (urgent).
 *    KD-GEBE-TA-130-80 (Kaan's go 2026-11-28): from gestational week 32 the SB Doğum Öncesi Bakım Yönetim Rehberi 2026
 *    (Yayın No 1402, pp. 6, 19, 24) tells the woman to see a doctor when home BP is ABOVE 130/80 → profile 'gebelik32':
 *    exactly 130/80 = attention, > 130/80 (≥ 131 or ≥ 81) = notify the doctor, ≥ 160/110 stays urgent.
 *  - Weight gain alert (+2 kg within 3 days): 2021 ESC Heart Failure Guidelines with the 2023 focused update (patient
 *    self-care: weight gain >2 kg in 3 days → contact the care team). Doctor-notify only for heart / kidney branches.
 *  - SpO₂: BTS Guideline for oxygen use in healthcare and emergency settings (latest edition) — usual target 94–98 %,
 *    <92 % needs assessment; COPD-type targets 88–92 % are set by the doctor per patient.
 *  - Fever: Türk Pediatri Kurumu / AAP fever guidance — any fever ≥38.0 °C under 3 months of age is urgent; ≥40 °C or
 *    fever lasting 3 days → doctor.
 *  - Pulse: resting <40 or >130 /min notify; <50 or >110 attention (general adult resting range 60–100).
 */
import type { OlcumTipi } from './tipler'
import type { ModulAnahtari } from './moduller'

export interface EsikSeti {
  /** Target range used for "time in target" and the patient's goal ring. */
  hedefMin?: number
  hedefMax?: number
  /** Second value (diastolic) target. */
  hedefMax2?: number
  /** Single-value thresholds (upper / lower), first value. */
  dikkatUst?: number
  dikkatAlt?: number
  bildirUst?: number
  bildirAlt?: number
  acilUst?: number
  acilAlt?: number
  /** Diastolic counterparts for 'kb'. */
  dikkatUst2?: number
  bildirUst2?: number
  acilUst2?: number
  /** Trend rule: weekly average rose by ≥ trendDelta vs the 3 weeks before AND the weekly average ≥ trendTaban. */
  trendDelta?: number
  trendTaban?: number
}

/** Metric keys: a kind, or 'glukoz:<context>'. */
export type MetrikAnahtari = OlcumTipi | `glukoz:${'aclik' | 'tokluk2' | 'yatmadan' | 'rastgele'}`

export type HedefProfili = 'genel' | 'gebelik' | 'gebelik32'

/** EV-ACIL-SEKER — default acil glucose threshold and the hard safety limits (see the source note above). */
export const GLUKOZ_ACIL_UST = 400
export const GLUKOZ_ACIL_TAVAN = 450
export const GLUKOZ_ACIL_ALT_TABAN = 54

const GENEL: Record<string, EsikSeti> = {
  kb: { hedefMax: 130, hedefMax2: 80, dikkatUst: 160, dikkatUst2: 100, bildirUst: 170, bildirUst2: 105, acilUst: 180, acilUst2: 120, dikkatAlt: 90, bildirAlt: 80, trendDelta: 10, trendTaban: 135 },
  'glukoz:aclik': { hedefMin: 80, hedefMax: 130, dikkatAlt: 70, acilAlt: 54, bildirUst: 300, acilUst: 400, trendDelta: 20, trendTaban: 130 },
  'glukoz:tokluk2': { hedefMin: 80, hedefMax: 160, dikkatAlt: 70, acilAlt: 54, bildirUst: 300, acilUst: 400, trendDelta: 30, trendTaban: 140 },
  'glukoz:yatmadan': { hedefMin: 90, hedefMax: 150, dikkatAlt: 70, acilAlt: 54, bildirUst: 300, acilUst: 400, trendDelta: 30, trendTaban: 150 },
  'glukoz:rastgele': { hedefMin: 70, hedefMax: 180, dikkatAlt: 70, acilAlt: 54, bildirUst: 300, acilUst: 400 },
  kilo: {},
  nabiz: { hedefMin: 60, hedefMax: 100, dikkatAlt: 50, dikkatUst: 110, bildirAlt: 40, bildirUst: 130 },
  spo2: { hedefMin: 95, hedefMax: 100, dikkatAlt: 94, bildirAlt: 92, acilAlt: 88 },
  ates: { hedefMax: 37.5, dikkatUst: 39, bildirUst: 40 },
  bel: {},
  su: {},
}

const GEBELIK_KB: EsikSeti = { hedefMax: 140, hedefMax2: 90, dikkatUst: 135, dikkatUst2: 85, bildirUst: 140, bildirUst2: 90, acilUst: 160, acilUst2: 110, dikkatAlt: 90, trendDelta: 10, trendTaban: 130 }
/** From week 32 (SB DÖB 2026): above 130/80 → doctor. Integer mmHg, so "> 130/80" = ≥ 131 systolic or ≥ 81 diastolic. */
const GEBELIK32_KB: EsikSeti = { hedefMax: 130, hedefMax2: 80, dikkatUst: 130, dikkatUst2: 80, bildirUst: 131, bildirUst2: 81, acilUst: 160, acilUst2: 110, dikkatAlt: 90, trendDelta: 10, trendTaban: 125 }

export function varsayilanEsikler(profil: HedefProfili = 'genel'): Record<string, EsikSeti> {
  const k = JSON.parse(JSON.stringify(GENEL)) as Record<string, EsikSeti>
  if (profil === 'gebelik') k.kb = { ...GEBELIK_KB }
  if (profil === 'gebelik32') k.kb = { ...GEBELIK32_KB }
  return k
}

/** What the doctor may store per patient (ev_hedefler.ayarlar). */
export interface HekimAyarlari {
  esikler?: Partial<Record<string, Partial<EsikSeti>>>
  /** Extra measurement kinds the doctor turned on for this patient (on top of the branş defaults). */
  olcumler?: OlcumTipi[]
  /** Kinds the doctor turned off for this patient. */
  kapali?: OlcumTipi[]
  /** HASTA-MODULLERI: the doctor's per-patient module switches (measurements + the LDL card). Absent = automatic. The
   *  older `olcumler` / `kapali` fields above still read as switches (lib/saglikEvi/moduller.ts hekimSecimleri). */
  moduller?: { acik?: ModulAnahtari[]; kapali?: ModulAnahtari[] }
  /** LDL target (mg/dL), shown with the latest lab value — no default, the doctor's risk decision. */
  ldlHedef?: number | null
  /** Weight-gain alert goes to the doctor (heart / kidney follow-up). Branş default when unset. */
  kiloBildir?: boolean
}

const SAYISAL_ALANLAR: (keyof EsikSeti)[] = ['hedefMin', 'hedefMax', 'hedefMax2', 'dikkatUst', 'dikkatAlt', 'bildirUst', 'bildirAlt', 'acilUst', 'acilAlt', 'dikkatUst2', 'bildirUst2', 'acilUst2', 'trendDelta', 'trendTaban']

/** Clean a doctor's settings payload: unknown keys dropped, numbers only, null clears an override. */
export function hekimAyarlariniTemizle(ham: unknown): HekimAyarlari {
  const h = (ham && typeof ham === 'object' ? ham : {}) as Record<string, unknown>
  const out: HekimAyarlari = {}
  const esik = (h.esikler && typeof h.esikler === 'object' ? h.esikler : {}) as Record<string, unknown>
  const gecerliAnahtar = new Set(Object.keys(GENEL))
  for (const [k, v] of Object.entries(esik)) {
    if (!gecerliAnahtar.has(k) || !v || typeof v !== 'object') continue
    const temiz: Partial<EsikSeti> = {}
    for (const a of SAYISAL_ALANLAR) {
      const x = (v as Record<string, unknown>)[a]
      if (x === null || x === undefined || x === '') continue
      const n = Number(x)
      if (Number.isFinite(n) && n >= 0 && n <= 1000) temiz[a] = n
    }
    if (Object.keys(temiz).length) (out.esikler ||= {})[k] = temiz
  }
  const tipler: OlcumTipi[] = ['kb', 'glukoz', 'kilo', 'nabiz', 'spo2', 'ates', 'bel', 'su']
  if (Array.isArray(h.olcumler)) out.olcumler = tipler.filter((t) => (h.olcumler as unknown[]).includes(t))
  if (Array.isArray(h.kapali)) out.kapali = tipler.filter((t) => (h.kapali as unknown[]).includes(t))
  if (h.ldlHedef === null) out.ldlHedef = null
  else if (Number.isFinite(Number(h.ldlHedef)) && Number(h.ldlHedef) > 0 && Number(h.ldlHedef) < 400) out.ldlHedef = Number(h.ldlHedef)
  if (typeof h.kiloBildir === 'boolean') out.kiloBildir = h.kiloBildir
  if (h.moduller && typeof h.moduller === 'object') {
    const m = h.moduller as Record<string, unknown>
    const anahtarlar: ModulAnahtari[] = [...tipler, 'ldl']
    const acik = Array.isArray(m.acik) ? anahtarlar.filter((t) => (m.acik as unknown[]).includes(t)) : []
    const kapali = Array.isArray(m.kapali) ? anahtarlar.filter((t) => (m.kapali as unknown[]).includes(t) && !acik.includes(t)) : []
    if (acik.length || kapali.length) out.moduller = { acik, kapali }
  }
  return out
}

/** Effective thresholds: defaults (by profile) overlaid with the doctor's per-patient overrides. */
export function etkinEsikler(profil: HedefProfili, ayar: HekimAyarlari | null | undefined): Record<string, EsikSeti> {
  const k = varsayilanEsikler(profil)
  for (const [anahtar, v] of Object.entries(ayar?.esikler || {})) {
    if (!v) continue
    k[anahtar] = { ...(k[anahtar] || {}), ...v }
  }
  // EV-ACIL-SEKER hard safety limits: no per-patient setting can make a very high (≥ 450) or a level-2 low (< 54) glucose
  // non-urgent.
  for (const [anahtar, e] of Object.entries(k)) {
    if (!anahtar.startsWith('glukoz:')) continue
    e.acilUst = Math.min(e.acilUst ?? GLUKOZ_ACIL_UST, GLUKOZ_ACIL_TAVAN)
    e.acilAlt = Math.max(e.acilAlt ?? GLUKOZ_ACIL_ALT_TABAN, GLUKOZ_ACIL_ALT_TABAN)
  }
  return k
}

/** Is one reading inside its target range? null = the metric has no target. */
export function hedefteMi(e: EsikSeti | undefined, deger: number, deger2: number | null = null): boolean | null {
  if (!e || (e.hedefMin == null && e.hedefMax == null && e.hedefMax2 == null)) return null
  if (e.hedefMin != null && deger < e.hedefMin) return false
  if (e.hedefMax2 != null) {
    // Blood pressure target is "below 130/80": the limit itself is outside.
    if (e.hedefMax != null && deger >= e.hedefMax) return false
    if (deger2 != null && deger2 >= e.hedefMax2) return false
    return true
  }
  if (e.hedefMax != null && deger > e.hedefMax) return false
  return true
}

/** Patient-facing target sentence, e.g. "Hedef: 130/80 altı". */
export function hedefMetni(anahtar: string, e: EsikSeti | undefined): string | null {
  if (!e) return null
  if (anahtar === 'kb' && e.hedefMax != null) return `Hedef: ${e.hedefMax}/${e.hedefMax2 ?? '—'} altı`
  if (e.hedefMin != null && e.hedefMax != null) return `Hedef aralık: ${e.hedefMin}–${e.hedefMax}`
  if (e.hedefMax != null) return `Hedef: ${e.hedefMax} ve altı`
  if (e.hedefMin != null) return `Hedef: ${e.hedefMin} ve üstü`
  return null
}
