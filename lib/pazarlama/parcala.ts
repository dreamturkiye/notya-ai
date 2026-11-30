/**
 * PAZARLAMA-AJAN-01 — Ingest: clean rows, score data quality, prepare upserts. No send.
 */
import { STANDART_ESIK, YUKSEK_ESIK } from './sabitler'
import type { HamKisi, Segment } from './tipler'

const EPOSTA = /^[^\s@<>()",;:]{1,64}@[^\s@<>()",;:]{1,190}\.[^\s@<>()",;:]{2,63}$/i

export function emailNorm(ham: unknown): string | null {
  const s = String(ham || '').trim().toLowerCase()
  return EPOSTA.test(s) ? s : null
}

function metin(v: unknown, n = 200): string | null {
  const s = String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n)
  return s || null
}

const PED_KELIME = /pediatr|çocuk sağl|cocuk sagl|child health|yenidoğan|yenidogan/i

export function veriKalitesi(s: {
  email: string
  ad_soyad: string | null
  unvan: string | null
  uzmanlik: string | null
  kurum: string | null
  il: string | null
  telefon: string | null
  orcid: string | null
}): number {
  let n = 0
  if (s.email) n += 20
  if (s.ad_soyad) n += 15
  if (s.unvan) n += 10
  if (s.uzmanlik) n += PED_KELIME.test(s.uzmanlik) ? 20 : 10
  if (s.kurum) n += 10
  if (s.il) n += 10
  if (s.telefon) n += 10
  if (s.orcid) n += 5
  return Math.min(100, n)
}

export function segmentSec(score: number, uzmanlik: string | null): Segment {
  if (score >= YUKSEK_ESIK && (!uzmanlik || PED_KELIME.test(uzmanlik))) return 'yuksek'
  if (score >= STANDART_ESIK) return 'standart'
  return 'zayif'
}

export type TemizKisi = {
  email: string
  email_norm: string
  ad_soyad: string | null
  unvan: string | null
  uzmanlik: string | null
  yan_dal: string | null
  kurum: string | null
  il: string | null
  telefon: string | null
  orcid: string | null
  data_quality_score: number
  segment: Segment
}

const ALIAS: Record<string, string> = {
  eposta: 'email',
  'e-posta': 'email',
  mail: 'email',
  adsoyad: 'ad_soyad',
  'ad soyad': 'ad_soyad',
  isim: 'ad_soyad',
  name: 'ad_soyad',
  title: 'unvan',
  uzmanlık: 'uzmanlik',
  specialty: 'uzmanlik',
  yandal: 'yan_dal',
  'yan dal': 'yan_dal',
  institution: 'kurum',
  kurum_satiri: 'kurum',
  kurum_alandan: 'kurum',
  city: 'il',
  il_alandan: 'il',
  phone: 'telefon',
  tel: 'telefon',
  telefon_kamuya_acik: 'telefon',
}

export function satirAnahtarlariniDuzelt(satir: Record<string, unknown>): HamKisi {
  const out: HamKisi = {}
  for (const [k, v] of Object.entries(satir)) {
    const n = ALIAS[k.trim().toLocaleLowerCase('tr-TR')] || k.trim().toLocaleLowerCase('tr-TR').replace(/\s+/g, '_')
    out[n] = v
  }
  return out
}

export function kisiTemizle(ham: HamKisi): TemizKisi | { hata: string } {
  const email = emailNorm(ham.email)
  if (!email) return { hata: 'email' }
  const ad = metin(ham.ad_soyad) || [metin(ham.ad, 80), metin(ham.soyad, 80)].filter(Boolean).join(' ') || null
  const row = {
    email,
    email_norm: email,
    ad_soyad: ad,
    unvan: metin(ham.unvan, 40),
    uzmanlik: metin(ham.uzmanlik, 80),
    yan_dal: metin(ham.yan_dal, 80),
    kurum: metin(ham.kurum, 160),
    il: metin(ham.il, 60),
    telefon: metin(ham.telefon, 30),
    orcid: metin(ham.orcid, 40),
  }
  const data_quality_score = veriKalitesi(row)
  return { ...row, data_quality_score, segment: segmentSec(data_quality_score, row.uzmanlik) }
}

export function kisiListesiTemizle(satirlar: unknown[]): { kisiler: TemizKisi[]; hatalar: number } {
  const kisiler: TemizKisi[] = []
  const gorulen = new Set<string>()
  let hatalar = 0
  for (const s of satirlar) {
    if (!s || typeof s !== 'object') { hatalar++; continue }
    const t = kisiTemizle(satirAnahtarlariniDuzelt(s as Record<string, unknown>))
    if ('hata' in t) { hatalar++; continue }
    if (gorulen.has(t.email_norm)) continue
    gorulen.add(t.email_norm)
    kisiler.push(t)
  }
  return { kisiler, hatalar }
}
