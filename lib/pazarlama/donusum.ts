/**
 * PAZARLAMA-AJAN-01 — write campaign conversions into pazarlama_* from real events.
 * Cal.com demo webhook, 15-day trial start, paid Stripe. Never invents a contact.
 * Match HMAC kayit/demo token first (doctor may type a different inbox), then email_norm.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import type { DemoRezervasyonu } from '@/lib/demo/calOnay/calOlayi'
import { DEMO_TR_ETKINLIK, DEMO_TR_GRUP_ETKINLIK } from '@/lib/demo/grupDemo'
import { ajanYaz, kisiEmail, kisiGetir } from './depo'
import { tikJetonuCoz } from './jeton'
import { testHesapMi } from '@/lib/kurucu/denemeBildirimi'
import type { DonusumTuru, IletisimDurumu, PazarlamaKisi } from './tipler'

/** Public pages the TPK emails send people to. Visit counter stores path only — no UTM. */
export const KAMPANYA_CTA_YOLLARI = ['/kayit', '/demo', '/demo/grup'] as const

const MAMUR_ETKINLIK = new Set([DEMO_TR_ETKINLIK, DEMO_TR_GRUP_ETKINLIK])
const UCRETSIZ_DURUM = new Set(['canceled', 'cancelled', 'unpaid', 'incomplete_expired'])

export function emailNorm(v: unknown): string {
  return typeof v === 'string' ? v.trim().toLowerCase() : ''
}

export function ucretliHesapMi(s: { stripe_subscription_id?: unknown; subscription_status?: unknown }): boolean {
  return typeof s.stripe_subscription_id === 'string'
    && !!s.stripe_subscription_id
    && !UCRETSIZ_DURUM.has(String(s.subscription_status || ''))
}

function simdi() {
  return new Date().toISOString()
}

export async function donusumVarMi(sb: SupabaseClient, contactId: string, tur: DonusumTuru): Promise<boolean> {
  const { data } = await sb.from('pazarlama_conversions').select('id').eq('contact_id', contactId).eq('tur', tur).limit(1)
  return !!(data && data.length)
}

/** Idempotent conversion row + contact flags. Does not revive unsub/bounced into a sendable status. */
export async function donusumYaz(
  sb: SupabaseClient,
  opts: { kisi: PazarlamaKisi; tur: DonusumTuru; kaynak: string },
): Promise<{ yazildi: boolean; durum: IletisimDurumu }> {
  const now = simdi()
  const varMi = await donusumVarMi(sb, opts.kisi.id, opts.tur)
  if (!varMi) {
    await sb.from('pazarlama_conversions').insert({
      contact_id: opts.kisi.id,
      tur: opts.tur,
      kaynak: opts.kaynak.slice(0, 200),
      created_at: now,
    })
  }
  const patch: Record<string, unknown> = { updated_at: now }
  if (opts.tur === 'demo') patch.demo_requested = true
  const durduruldu = opts.kisi.status === 'unsub' || opts.kisi.status === 'bounced'
  if (opts.tur === 'trial') {
    if (!opts.kisi.trial_started) patch.trial_started = now
    if (!durduruldu && opts.kisi.status !== 'paid') patch.status = 'trial'
  }
  if (opts.tur === 'paid') {
    if (!opts.kisi.paid_at) patch.paid_at = now
    if (!durduruldu) patch.status = 'paid'
  }
  await sb.from('pazarlama_contacts').update(patch).eq('id', opts.kisi.id)
  const durum = (durduruldu ? opts.kisi.status
    : opts.tur === 'paid' ? 'paid'
      : opts.tur === 'trial' && opts.kisi.status !== 'paid' ? 'trial'
        : opts.kisi.status) as IletisimDurumu
  await ajanYaz(sb, 'intent', `${opts.tur} ${opts.kisi.email_norm}`, {
    contactId: opts.kisi.id,
    meta: { kaynak: opts.kaynak, yazildi: !varMi },
  })
  return { yazildi: !varMi, durum }
}

export async function jetonIleKisi(sb: SupabaseClient, jeton: unknown): Promise<PazarlamaKisi | null> {
  const t = typeof jeton === 'string' ? jeton.trim() : ''
  if (!t) return null
  const c = tikJetonuCoz(t)
  if (!c) return null
  return kisiGetir(sb, c.contactId)
}

export async function emailDonusumIsle(
  sb: SupabaseClient,
  opts: { email: unknown; tur: DonusumTuru; kaynak: string; jeton?: unknown },
): Promise<{ eslesti: boolean; yazildi: boolean; contactId?: string }> {
  const jetonKisi = await jetonIleKisi(sb, opts.jeton)
  if (jetonKisi) {
    const r = await donusumYaz(sb, { kisi: jetonKisi, tur: opts.tur, kaynak: opts.kaynak })
    return { eslesti: true, yazildi: r.yazildi, contactId: jetonKisi.id }
  }
  const email = emailNorm(opts.email)
  if (!email || !email.includes('@') || testHesapMi(email)) return { eslesti: false, yazildi: false }
  const kisi = await kisiEmail(sb, email)
  if (!kisi) return { eslesti: false, yazildi: false }
  const r = await donusumYaz(sb, { kisi, tur: opts.tur, kaynak: opts.kaynak })
  return { eslesti: true, yazildi: r.yazildi, contactId: kisi.id }
}

/** Cal.com BOOKING_CREATED for Dr. Mamur's TR 1:1 or group demo — token first, then attendee e-mail. */
export async function demoRezervasyonuIsle(
  sb: SupabaseClient,
  r: Pick<DemoRezervasyonu, 'olay' | 'etkinlik' | 'uid' | 'katilimcilar'> & { pazarlamaT?: string | null },
): Promise<{ eslesen: number; yazilan: number; yoksay: string | null }> {
  if (r.olay !== 'olustu') return { eslesen: 0, yazilan: 0, yoksay: `olay:${r.olay}` }
  if (!MAMUR_ETKINLIK.has(r.etkinlik)) return { eslesen: 0, yazilan: 0, yoksay: `etkinlik:${r.etkinlik}` }
  const jeton = r.pazarlamaT
  if (jeton) {
    const s = await emailDonusumIsle(sb, {
      email: r.katilimcilar[0]?.eposta,
      tur: 'demo',
      kaynak: `cal:${r.etkinlik}:${r.uid}:jeton`,
      jeton,
    })
    if (s.eslesti) return { eslesen: 1, yazilan: s.yazildi ? 1 : 0, yoksay: null }
  }
  let eslesen = 0, yazilan = 0
  for (const k of r.katilimcilar) {
    const s = await emailDonusumIsle(sb, {
      email: k.eposta,
      tur: 'demo',
      kaynak: `cal:${r.etkinlik}:${r.uid}`,
    })
    if (s.eslesti) eslesen++
    if (s.yazildi) yazilan++
  }
  return { eslesen, yazilan, yoksay: null }
}

export async function kayitDonusumIsle(
  sb: SupabaseClient,
  email: unknown,
  jeton?: unknown,
): Promise<{ eslesti: boolean; yazildi: boolean; contactId?: string }> {
  return emailDonusumIsle(sb, { email, tur: 'trial', kaynak: jeton ? 'kayit:jeton' : 'kayit:deneme-15', jeton })
}

export async function ucretliDonusumIsle(sb: SupabaseClient, email: unknown): Promise<{ eslesti: boolean; yazildi: boolean }> {
  return emailDonusumIsle(sb, { email, tur: 'paid', kaynak: 'stripe:abonelik' })
}

export async function yanitEmailIsle(
  sb: SupabaseClient,
  opts: { email: unknown; metin?: string },
): Promise<{ ok: boolean; neden?: string }> {
  const email = emailNorm(opts.email)
  if (!email || !email.includes('@')) return { ok: false, neden: 'eposta' }
  const kisi = await kisiEmail(sb, email)
  if (!kisi) return { ok: false, neden: 'kisi-yok' }
  const ok = await yanitIsle(sb, { contactId: kisi.id, metin: opts.metin })
  return ok ? { ok: true } : { ok: false, neden: 'yazilamadi' }
}

export async function yanitIsle(
  sb: SupabaseClient,
  opts: { contactId: string; metin?: string },
): Promise<boolean> {
  const { data } = await sb.from('pazarlama_contacts').select('*').eq('id', opts.contactId).maybeSingle()
  const kisi = data as PazarlamaKisi | null
  if (!kisi) return false
  const now = simdi()
  await sb.from('pazarlama_touch_history').insert({
    contact_id: kisi.id,
    event: 'replied',
    channel: 'email',
    meta: opts.metin ? { metin: opts.metin.slice(0, 2000) } : {},
    created_at: now,
  })
  await sb.from('pazarlama_contacts').update({
    last_touch: now,
    updated_at: now,
    owner_agent: 'human',
  }).eq('id', kisi.id)
  const { intentUygulaOlay } = await import('./ajanlar')
  await intentUygulaOlay(sb, { contact: kisi, olay: 'replied', yanitMetni: opts.metin })
  return true
}

export type ZiyaretYolSayisi = { yol: string; goruntuleme: number; ziyaretciGun: number }

export type KampanyaZiyaret = {
  goruntuleme: number
  ziyaretciGun: number
  yollar: ZiyaretYolSayisi[]
}

type ZiyaretSatiri = { path?: unknown; views?: unknown; unique_visitors?: unknown }

/** Sums site_visits_daily for campaign CTA paths. unique_visitors is per day/path/referrer/device — summed, not de-duplicated people. */
export function ziyaretSatirlariniTopla(satirlar: readonly ZiyaretSatiri[] | null | undefined): KampanyaZiyaret {
  const yolMap = new Map<string, { goruntuleme: number; ziyaretciGun: number }>()
  for (const yol of KAMPANYA_CTA_YOLLARI) yolMap.set(yol, { goruntuleme: 0, ziyaretciGun: 0 })
  for (const s of satirlar || []) {
    const yol = typeof s.path === 'string' ? s.path : ''
    if (!yolMap.has(yol)) continue
    const g = typeof s.views === 'number' && Number.isFinite(s.views) ? Math.max(0, Math.floor(s.views)) : 0
    const z = typeof s.unique_visitors === 'number' && Number.isFinite(s.unique_visitors) ? Math.max(0, Math.floor(s.unique_visitors)) : 0
    const v = yolMap.get(yol)!
    v.goruntuleme += g
    v.ziyaretciGun += z
  }
  const yollar = [...yolMap.entries()].map(([yol, v]) => ({ yol, ...v }))
  return {
    goruntuleme: yollar.reduce((a, x) => a + x.goruntuleme, 0),
    ziyaretciGun: yollar.reduce((a, x) => a + x.ziyaretciGun, 0),
    yollar,
  }
}

export async function kampanyaZiyaretOku(sb: SupabaseClient): Promise<KampanyaZiyaret> {
  const { data, error } = await sb
    .from('site_visits_daily')
    .select('path, views, unique_visitors')
    .eq('ulke', 'tr')
    .in('path', [...KAMPANYA_CTA_YOLLARI])
  if (error) return ziyaretSatirlariniTopla([])
  return ziyaretSatirlariniTopla(data as ZiyaretSatiri[])
}

export type HekimEslesme = { trial: number; paid: number }

type HekimSatiri = { email?: unknown; stripe_subscription_id?: unknown; subscription_status?: unknown }

export function hekimEslesmesiniSay(
  kisiler: readonly { email_norm: string; email?: string | null; status: IletisimDurumu }[],
  hekimler: readonly HekimSatiri[],
): HekimEslesme {
  const hekim = new Map<string, boolean>()
  for (const h of hekimler) {
    const e = emailNorm(h.email)
    if (!e) continue
    hekim.set(e, ucretliHesapMi(h) || hekim.get(e) === true)
  }
  let trial = 0, paid = 0
  const gorulen = new Set<string>()
  for (const k of kisiler) {
    const e = k.email_norm || emailNorm(k.email)
    if (!e || gorulen.has(e) || testHesapMi(e)) continue
    gorulen.add(e)
    if (k.status === 'paid' || hekim.get(e) === true) paid++
    else if (k.status === 'trial' || hekim.has(e)) trial++
  }
  return { trial, paid }
}

const PARCA = 200

export async function hekimEslesmesiniOku(
  sb: SupabaseClient,
  kisiler: readonly { email_norm: string; email?: string | null; status: IletisimDurumu }[],
): Promise<HekimEslesme> {
  const adaylar = [...new Set(kisiler.flatMap((k) => [k.email_norm, emailNorm(k.email)].filter((e) => e.includes('@'))))]
  if (!adaylar.length) return { trial: 0, paid: 0 }
  const hekimler: HekimSatiri[] = []
  for (let i = 0; i < adaylar.length; i += PARCA) {
    const parca = adaylar.slice(i, i + PARCA)
    const { data, error } = await sb
      .from('users')
      .select('email, stripe_subscription_id, subscription_status')
      .in('email', parca)
    if (error) return hekimEslesmesiniSay(kisiler, hekimler)
    hekimler.push(...((data || []) as HekimSatiri[]))
  }
  return hekimEslesmesiniSay(kisiler, hekimler)
}
