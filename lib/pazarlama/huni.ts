/**
 * PAZARLAMA-DONUSUM-P0 — first-party /kayit (and optional /demo) funnel.
 * Counts only on /kurucu. Never stores the HMAC token or an e-mail.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { kisiGetir } from './depo'
import { tikJetonuCoz } from './jeton'

/** Browser beacons from /kayit. `click` is server-only (written by /tik). */
export const HUNI_ISTEMCI_ADIMLARI = ['gorunum', 'odak', 'gonder', 'hata', 'basari'] as const
export const HUNI_ADIMLARI = [...HUNI_ISTEMCI_ADIMLARI, 'click'] as const
export type HuniAdimi = (typeof HUNI_ADIMLARI)[number]

export const HUNI_KAYNAKLAR = ['kayit', 'demo'] as const
export type HuniKaynak = (typeof HUNI_KAYNAKLAR)[number]

export const HUNI_HATA_KODLARI = [
  'brans', 'sifre', 'kvkk', 'kosullar', 'signup', 'ag', 'baska', 'onay',
] as const
export type HuniHataKodu = (typeof HUNI_HATA_KODLARI)[number]

export type HuniGirdi = {
  adim: HuniAdimi
  kaynak?: HuniKaynak
  t?: string
  /** Server-side only — /tik already resolved the HMAC. Never accepted from the public beacon. */
  contactId?: string
  utmKampanya?: string
  utmIcerik?: string
  hata?: string
}

export type HuniOzet = {
  gorunum: number
  odak: number
  gonder: number
  hata: number
  basari: number
  click: number
  jetonluGorunum: number
}

export const BOS_HUNI: HuniOzet = {
  gorunum: 0, odak: 0, gonder: 0, hata: 0, basari: 0, click: 0, jetonluGorunum: 0,
}

export function huniAdimiMi(v: unknown): v is HuniAdimi {
  return typeof v === 'string' && (HUNI_ADIMLARI as readonly string[]).includes(v)
}

export function huniKaynakMi(v: unknown): v is HuniKaynak {
  return typeof v === 'string' && (HUNI_KAYNAKLAR as readonly string[]).includes(v)
}

function kisa(v: unknown, n: number): string {
  return typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n) : ''
}

export function huniIstemciAdimiMi(v: unknown): v is (typeof HUNI_ISTEMCI_ADIMLARI)[number] {
  return typeof v === 'string' && (HUNI_ISTEMCI_ADIMLARI as readonly string[]).includes(v)
}

export function huniGirdisiniAyikla(ham: unknown): HuniGirdi | { hata: string } {
  if (!ham || typeof ham !== 'object') return { hata: 'govde' }
  const o = ham as Record<string, unknown>
  if (!huniIstemciAdimiMi(o.adim)) return { hata: 'adim' }
  const kaynak = o.kaynak == null ? 'kayit' : o.kaynak
  if (!huniKaynakMi(kaynak)) return { hata: 'kaynak' }
  const hata = kisa(o.hata, 32)
  return {
    adim: o.adim,
    kaynak,
    t: kisa(o.t, 220) || undefined,
    utmKampanya: kisa(o.utmKampanya ?? o.utm_campaign, 80) || undefined,
    utmIcerik: kisa(o.utmIcerik ?? o.utm_content, 40) || undefined,
    hata: hata || undefined,
  }
}

export async function huniYaz(
  sb: SupabaseClient,
  g: HuniGirdi,
): Promise<{ yazildi: boolean; contactId: string | null }> {
  let contactId: string | null = null
  if (g.contactId) {
    const kisi = await kisiGetir(sb, g.contactId)
    if (kisi) contactId = kisi.id
  } else if (g.t) {
    const c = tikJetonuCoz(g.t)
    if (c) {
      const kisi = await kisiGetir(sb, c.contactId)
      if (kisi) contactId = kisi.id
    }
  }
  const { error } = await sb.from('pazarlama_funnel_events').insert({
    contact_id: contactId,
    adim: g.adim,
    kaynak: g.kaynak || 'kayit',
    utm_kampanya: g.utmKampanya || null,
    utm_icerik: g.utmIcerik || null,
    hata: g.adim === 'hata' ? (g.hata || 'baska').slice(0, 32) : null,
  })
  return { yazildi: !error, contactId }
}

export function huniSatirlariniTopla(
  satirlar: readonly { adim?: unknown; contact_id?: unknown }[] | null | undefined,
): HuniOzet {
  const o: HuniOzet = { ...BOS_HUNI }
  for (const s of satirlar || []) {
    if (!huniAdimiMi(s.adim)) continue
    o[s.adim]++
    if (s.adim === 'gorunum' && typeof s.contact_id === 'string' && s.contact_id) o.jetonluGorunum++
  }
  return o
}

export async function huniOku(sb: SupabaseClient): Promise<HuniOzet> {
  const { data, error } = await sb.from('pazarlama_funnel_events').select('adim, contact_id')
  if (error) return { ...BOS_HUNI }
  return huniSatirlariniTopla(data as { adim?: unknown; contact_id?: unknown }[])
}
