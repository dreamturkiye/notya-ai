/**
 * PAZARLAMA-AJAN-01 — immediate CRM suppression on unsubscribe, bounce, or complaint.
 * Pending queue rows are cancelled in the same step. No delayed "process later".
 */
import type { IletisimDurumu, PazarlamaKisi } from './tipler'

export type Bastirma = {
  status: Extract<IletisimDurumu, 'unsub' | 'bounced'>
  unsubscribed_at: string | null
  next_action: null
  owner_agent: string
  updated_at: string
}

export function bastirmaKaydi(opts: {
  neden: 'unsub' | 'bounced' | 'complained'
  simdiIso?: string
}): Bastirma {
  const simdi = opts.simdiIso ?? new Date().toISOString()
  if (opts.neden === 'bounced') {
    return {
      status: 'bounced',
      unsubscribed_at: null,
      next_action: null,
      owner_agent: 'tracking',
      updated_at: simdi,
    }
  }
  return {
    status: 'unsub',
    unsubscribed_at: simdi,
    next_action: null,
    owner_agent: 'unsub',
    updated_at: simdi,
  }
}

export function gonderilebilirMi(k: Pick<PazarlamaKisi, 'status' | 'unsubscribed_at'>): boolean {
  if (k.unsubscribed_at) return false
  return k.status === 'cold' || k.status === 'trial'
}

export function kuyrukIptalFiltresi(contactId: string): { contact_id: string; status: 'pending' } {
  return { contact_id: contactId, status: 'pending' }
}

/** HTTP result for GET/POST /api/pazarlama/unsub. Never a NextResponse — that union hid `.durum` from tsc. */
export type UnsubSonuc = { ok: true } | { ok: false; durum: 400 | 404 | 429 }

export function unsubSonuc(girdi: {
  izinli: boolean
  contactId: string | null
  uygulandi?: boolean
}): UnsubSonuc {
  if (!girdi.izinli) return { ok: false, durum: 429 }
  if (!girdi.contactId) return { ok: false, durum: 400 }
  if (girdi.uygulandi === false) return { ok: false, durum: 404 }
  return { ok: true }
}

export function unsubHttpDurum(r: UnsubSonuc): number {
  return r.ok ? 200 : r.durum
}
