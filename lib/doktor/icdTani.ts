/**
 * ICD-ILK-REVIZYON-01 (Dr. Gökhan Mamur via Kaan, 2026-12-04) — deterministic diagnosis ⇄ ICD-10
 * reconciliation for the muayene note.
 *
 * The bug this fixes: the revision screen's ICD list was produced ONLY as a side-effect of the LLM
 * re-evaluation (/api/doktor/not-konsult). When the doctor added a new diagnosis in the FIRST
 * revision (e.g. "Pnömoni"), whether it got a code depended on the model reproducing it in
 * `duzenlemeler.icdKodlari`; it frequently returned only the carried-over codes, so the new
 * diagnosis stayed uncoded until the note was approved and reopened. There was no deterministic step
 * guaranteeing every diagnosis the doctor WROTE in the Tanı (değerlendirme) section has a code.
 *
 * GUARDRAIL (spec §1): we read diagnoses ONLY from the Tanı / değerlendirme section. A possible
 * diagnosis inferred from a physical-exam finding (krepitan raller → "possible pneumonia") lives in
 * the objektif section and is NEVER parsed here, so it is never auto-coded — it stays a suggestion.
 * Differential-diagnosis lines ("Ayırıcı tanı: …") and uncertain lines (ending with "?") are also
 * left uncoded on purpose.
 *
 * Pure + client-safe (no DB, no network). The revision screen and the Ayşe `icd_ekle` eylem both use
 * these functions so "a Tanı diagnosis must have a code" has exactly one implementation.
 */

export interface IcdKodu {
  code?: string
  description?: string
  description_tr?: string
  is_primary?: boolean
}

/** Türkçe-duyarsız, noktalama-sız normalizasyon — eşleştirme için. */
export function trNormalize(ham: string): string {
  return String(ham || '')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .toLowerCase()
    .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Anlamlı (>=4 harf) kelimeler — çok kısa/dolgu kelimeleri atar. */
function anlamliKelimeler(metin: string): string[] {
  return trNormalize(metin).split(' ').filter((w) => w.length >= 4)
}

/** Satırın bir tanı değil, yalnız bir başlık olup olmadığı. */
const BASLIK_RE = /^(değerlendirme|degerlendirme|tanı|tani|ön ?tanı|on ?tani|assessment|problem listesi|plan)\s*:?\s*$/i
/** Ayırıcı-tanı satırı — kodlanmaz (kesin tanı değil). */
const AYIRICI_RE = /^(ayırıcı|ayirici)\s*tanı|^(ddx|dd)\b/i
/** Başta durabilen etiket ("Tanı:", "Ön tanı -") — kalanı tanıdır. */
const ETIKET_RE = /^(ön ?tanı|on ?tani|tanı|tani|değerlendirme|degerlendirme|assessment)\s*[:\-–]\s*/i
/** Satır başı liste imleri. */
const IMLE_RE = /^\s*(\d+[.)]\s*|[-*•·]\s*)+/
/** Parantez / tire içindeki yapışık ICD kodu ("Pnömoni (J18.9)", "Pnömoni - J18.9"). */
const SONDAKI_KOD_RE = /\s*[\(\[]?\s*[A-TV-Z]\d{1,2}(?:\.\d{1,4})?[A-Za-z]?\s*[\)\]]?\s*$/

/**
 * Tanı bölümündeki (değerlendirme metni) AÇIKÇA yazılmış tanıları çıkarır. Her satır bir problem;
 * numaralandırma/işaret ve yapışık kod temizlenir. Başlık satırları, ayırıcı-tanı satırları ve
 * soru işaretiyle biten (belirsiz) satırlar atlanır.
 */
export function tanilariCikar(degerlendirme: string | null | undefined): string[] {
  const out: string[] = []
  const gorulen = new Set<string>()
  for (const hamSatir of String(degerlendirme || '').split('\n')) {
    let satir = hamSatir.replace(IMLE_RE, '').trim()
    if (!satir) continue
    if (BASLIK_RE.test(satir)) continue
    if (AYIRICI_RE.test(satir)) continue
    satir = satir.replace(ETIKET_RE, '').trim()
    if (!satir || BASLIK_RE.test(satir)) continue
    if (satir.endsWith('?')) continue // belirsiz / sorgulanan tanı — kodlanmaz
    satir = satir.replace(SONDAKI_KOD_RE, '').trim()
    if (satir.length < 2 || satir.length > 160) continue
    const anahtar = trNormalize(satir)
    if (!anahtar || gorulen.has(anahtar)) continue
    gorulen.add(anahtar)
    out.push(satir)
  }
  return out
}

/** Bu ICD kodu, verilen tanıyı karşılıyor mu? (muhafazakâr: eşleşmezse "kodsuz" olarak işaretlenir.) */
export function taniKoduileEslesirMi(tani: string, kod: IcdKodu): boolean {
  const aciklama = trNormalize(String(kod.description_tr || kod.description || ''))
  if (!aciklama) return false
  const taniN = trNormalize(tani)
  if (!taniN) return false
  for (const t of anlamliKelimeler(tani)) if (aciklama.includes(t)) return true
  for (const w of anlamliKelimeler(aciklama)) if (taniN.includes(w)) return true
  return false
}

/** İki tanı ifadesi aynı tanıyı mı anlatıyor? (katalog eşleştirmesiyle aynı muhafazakâr mantık.) */
export function taniMetniEslesir(a: string, b: string): boolean {
  const an = trNormalize(a)
  const bn = trNormalize(b)
  if (!an || !bn) return false
  if (an === bn || an.includes(bn) || bn.includes(an)) return true
  for (const t of anlamliKelimeler(a)) if (bn.includes(t)) return true
  for (const t of anlamliKelimeler(b)) if (an.includes(t)) return true
  return false
}

/** Bir tanı, bir notun Tanı bölümünde (değerlendirme + tani metni) AÇIKÇA yazılı mı? (eylem guardrail §2) */
export function taniNotMetnindeVarMi(tani: string, tanıBolumuMetni: string): boolean {
  const yazili = tanilariCikar(tanıBolumuMetni)
  if (yazili.some((t) => taniMetniEslesir(t, tani))) return true
  // Tek satır / serbest metin: normalize edilmiş Tanı bölümü tanıyı içeriyorsa da kabul.
  return trNormalize(tanıBolumuMetni).includes(trNormalize(tani)) && trNormalize(tani).length >= 3
}

/** Tanı bölümünde yazılı olup hiçbir ICD koduyla eşleşmeyen tanılar. */
export function icdKodsuzTanilar(taniler: string[], kodlar: IcdKodu[]): string[] {
  const liste = Array.isArray(kodlar) ? kodlar.filter((k) => k && (k.code || '').trim()) : []
  return taniler.filter((t) => !liste.some((k) => taniKoduileEslesirMi(t, k)))
}

/** Değerlendirme metni + mevcut ICD listesi → kodsuz kalan tanılar (uyuşmazlık rozeti için). */
export function icdTaniUyumsuzlugu(degerlendirme: string | null | undefined, kodlar: IcdKodu[]): { kodsuzTanilar: string[] } {
  return { kodsuzTanilar: icdKodsuzTanilar(tanilariCikar(degerlendirme), kodlar) }
}

/** İki ICD listesini kod bazında birleştirir (sırayı korur, kodu olanı tutar, tekrarı atar). */
export function icdKodlariBirlestir(mevcut: IcdKodu[], eklenen: IcdKodu[]): IcdKodu[] {
  const out: IcdKodu[] = []
  const gorulen = new Set<string>()
  for (const k of [...(mevcut || []), ...(eklenen || [])]) {
    const kod = String(k?.code || '').trim()
    if (!kod || gorulen.has(kod.toUpperCase())) continue
    gorulen.add(kod.toUpperCase())
    out.push(k)
  }
  return out
}
