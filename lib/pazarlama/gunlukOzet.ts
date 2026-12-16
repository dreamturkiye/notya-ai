/**
 * PAZARLAMA-POST-CLICK — daily effectiveness memo (~7:37am ET).
 * Writes pazarlama_agent_logs (agent=etkililik). Vercel cron cannot write the Cursor store.
 * Counts only — no contact e-mail, name, or phone.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { sekmeSekenleriBastir } from './abone'
import { ajanYaz, pazarlamaSayfaOku } from './depo'
import { huniSatirlariniTopla, type HuniOzet } from './huni'

function oran(a: number, b: number) {
  return b <= 0 ? 0 : Math.round((1000 * a) / b) / 10
}

export type HedefTik = { tik: number; unique: number }

export type GunlukPencere = {
  sent: number
  uniqueSent: number
  opened: number
  uniqueOpened: number
  clicked: number
  uniqueClicked: number
  openPct: number
  clickPct: number
  hedefler: Record<string, HedefTik>
}

export type GunlukOzet = {
  gunEt: string
  pencere: 'omur' | 'son24s'
  omur: GunlukPencere & { trials: number; paid: number; funnel: HuniOzet }
  son24s: GunlukPencere
  bounceBastir: { kisi: number; kuyruk: number }
}

type Dokunus = {
  event: string
  contact_id: string
  created_at?: string
  meta?: { hedef?: string } | null
}

function etTakvimGunu(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(d)
}

function pencereTopla(satirlar: Dokunus[]): GunlukPencere {
  const sentKisiler = new Set<string>()
  const acKisiler = new Set<string>()
  const tikKisiler = new Set<string>()
  const hedefler: Record<string, { tik: number; kisiler: Set<string> }> = {}
  let sent = 0, opened = 0, clicked = 0
  for (const r of satirlar) {
    if (r.event === 'sent') {
      sent++
      sentKisiler.add(r.contact_id)
    } else if (r.event === 'opened') {
      opened++
      acKisiler.add(r.contact_id)
    } else if (r.event === 'clicked') {
      clicked++
      tikKisiler.add(r.contact_id)
      const h = String(r.meta?.hedef || 'bilinmiyor')
      if (!hedefler[h]) hedefler[h] = { tik: 0, kisiler: new Set() }
      hedefler[h].tik++
      hedefler[h].kisiler.add(r.contact_id)
    }
  }
  const uniqueSent = sentKisiler.size
  return {
    sent,
    uniqueSent,
    opened,
    uniqueOpened: acKisiler.size,
    clicked,
    uniqueClicked: tikKisiler.size,
    openPct: oran(acKisiler.size, uniqueSent),
    clickPct: oran(tikKisiler.size, uniqueSent),
    hedefler: Object.fromEntries(
      Object.entries(hedefler).map(([k, v]) => [k, { tik: v.tik, unique: v.kisiler.size }]),
    ),
  }
}

function ozetSatiri(o: GunlukOzet): string {
  const u = o.omur
  const g = o.son24s
  const hedef = Object.entries(u.hedefler).map(([k, v]) => `${k}:${v.tik}/${v.unique}`).join(' ') || 'yok'
  return [
    `etkililik ${o.gunEt} ET`,
    `24s sent ${g.sent}/${g.uniqueSent} open ${g.openPct}% click ${g.clickPct}%`,
    `omur sent ${u.sent}/${u.uniqueSent} open ${u.openPct}% click ${u.clickPct}%`,
    `hedef ${hedef}`,
    `trial ${u.trials} paid ${u.paid}`,
    `huni gorunum ${u.funnel.gorunum} click ${u.funnel.click} odak ${u.funnel.odak} gonder ${u.funnel.gonder} basari ${u.funnel.basari}`,
    `bounce-hygiene kisi ${o.bounceBastir.kisi} kuyruk ${o.bounceBastir.kuyruk}`,
  ].join(' · ')
}

export async function gunlukOzetTopla(
  sb: SupabaseClient,
  opts: { now?: Date; bounce?: { kisi: number; kuyruk: number } } = {},
): Promise<GunlukOzet> {
  const now = opts.now ?? new Date()
  const kesim = now.getTime() - 24 * 3600_000
  const [dokunus, kisiler, huni] = await Promise.all([
    pazarlamaSayfaOku<Dokunus>(sb, 'pazarlama_touch_history', 'event, contact_id, created_at, meta'),
    pazarlamaSayfaOku<{ status: string }>(sb, 'pazarlama_contacts', 'id, status'),
    pazarlamaSayfaOku<{ adim?: unknown; contact_id?: unknown }>(sb, 'pazarlama_funnel_events', 'adim, contact_id'),
  ])
  const omurSatir = dokunus || []
  const son24 = omurSatir.filter((r) => {
    const t = r.created_at ? Date.parse(r.created_at) : NaN
    return Number.isFinite(t) && t >= kesim
  })
  let trials = 0, paid = 0
  for (const k of kisiler || []) {
    if (k.status === 'trial') trials++
    if (k.status === 'paid') paid++
  }
  const omurP = pencereTopla(omurSatir)
  return {
    gunEt: etTakvimGunu(new Date(now.getTime() - 12 * 3600_000)),
    pencere: 'omur',
    omur: {
      ...omurP,
      trials,
      paid,
      funnel: huniSatirlariniTopla(huni),
    },
    son24s: pencereTopla(son24),
    bounceBastir: opts.bounce ?? { kisi: 0, kuyruk: 0 },
  }
}

export async function gunlukOzetCalistir(sb: SupabaseClient): Promise<GunlukOzet> {
  const bounce = await sekmeSekenleriBastir(sb)
  const ozet = await gunlukOzetTopla(sb, { bounce })
  await ajanYaz(sb, 'etkililik', ozetSatiri(ozet), { meta: ozet as unknown as Record<string, unknown> })
  return ozet
}
