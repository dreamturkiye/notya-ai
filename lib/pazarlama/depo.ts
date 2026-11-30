/**
 * PAZARLAMA-AJAN-01 — thin Supabase helpers for the outreach CRM. Service-role only.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Ajan, PazarlamaKisi } from './tipler'

export async function ajanYaz(
  sb: SupabaseClient,
  agent: Ajan | string,
  ozet: string,
  opts: { seviye?: 'info' | 'warn' | 'error' | 'escalation'; contactId?: string | null; meta?: Record<string, unknown> } = {},
) {
  await sb.from('pazarlama_agent_logs').insert({
    agent,
    seviye: opts.seviye || 'info',
    ozet: ozet.slice(0, 2000),
    contact_id: opts.contactId || null,
    meta: opts.meta || {},
  })
}

export async function kisiGetir(sb: SupabaseClient, id: string): Promise<PazarlamaKisi | null> {
  const { data } = await sb.from('pazarlama_contacts').select('*').eq('id', id).maybeSingle()
  return (data as PazarlamaKisi) || null
}

export async function kisiEmail(sb: SupabaseClient, emailNorm: string): Promise<PazarlamaKisi | null> {
  const { data } = await sb.from('pazarlama_contacts').select('*').eq('email_norm', emailNorm).maybeSingle()
  return (data as PazarlamaKisi) || null
}

export async function ayarOku<T>(sb: SupabaseClient, anahtar: string, varsayilan: T): Promise<T> {
  const { data } = await sb.from('pazarlama_ayar').select('deger').eq('anahtar', anahtar).maybeSingle()
  if (data == null || (data as { deger?: T }).deger == null) return varsayilan
  return (data as { deger: T }).deger
}

/** jsonb boolean-or-string. Only true/'true' is on — sending stays gated otherwise. */
export function jsonbDogruMu(deger: unknown): boolean {
  return deger === true || deger === 'true'
}

export async function diziSluglari(sb: SupabaseClient): Promise<Record<string, string>> {
  const { data } = await sb.from('pazarlama_sequences').select('id, slug').eq('aktif', true)
  const m: Record<string, string> = {}
  for (const r of data || []) m[String((r as { slug: string }).slug)] = String((r as { id: string }).id)
  return m
}

/** PostgREST default max-rows is 1000. Page so CRM counts are not silently truncated. */
export const POSTGREST_SAYFA = 1000

export async function pazarlamaSayfaOku<T>(
  sb: SupabaseClient,
  tablo: string,
  kolonlar: string,
): Promise<T[]> {
  const out: T[] = []
  let from = 0
  for (;;) {
    const { data, error } = await sb.from(tablo).select(kolonlar).range(from, from + POSTGREST_SAYFA - 1)
    if (error) break
    const n = (data || []).length
    if (n) out.push(...(data as T[]))
    if (n < POSTGREST_SAYFA) break
    from += POSTGREST_SAYFA
  }
  return out
}
