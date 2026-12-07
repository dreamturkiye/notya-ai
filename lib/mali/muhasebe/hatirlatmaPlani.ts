/**
 * Notya Mali — Derya'nın otomatik hatırlatma planı (onaylı şablonlar). Area #4 depth.
 *
 * Pure. Given a mükellef's missing documents and the upcoming beyan deadline, Derya decides WHEN to
 * remind and WHICH approved template to use (first nudge → reminder → urgent as the deadline nears).
 * The caller (a cron) sends on the planned dates through the office's own channels — no external dep
 * for the plan itself. Templates are fixed, müşavir-approved Turkish copy; nothing is improvised.
 */

export type HatirlatmaSeviye = 'ilk' | 'tekrar' | 'acil'
export type Kanal = 'portal' | 'eposta' | 'whatsapp'

export interface HatirlatmaGirdi {
  mukellefAdi: string
  eksikBelgeler: string[]
  /** KDV/Muhtasar/... last day for the period (ISO), if known. */
  beyanSonGun?: string | null
  /** Preferred channel for this mükellef. */
  tercihKanal?: Kanal
}

export interface PlanliHatirlatma {
  gonderTarihi: string // ISO
  seviye: HatirlatmaSeviye
  kanal: Kanal
  mesaj: string
}

const GUN = 86_400_000
/** Days-before-deadline at which each reminder level fires. */
const SEVIYE_GUN: Record<HatirlatmaSeviye, number> = { ilk: 10, tekrar: 5, acil: 2 }

const SABLONLAR: Record<HatirlatmaSeviye, (ad: string, liste: string, sonGun: string | null) => string> = {
  ilk: (ad, liste, sonGun) =>
    `Merhaba${ad ? ' ' + ad : ''}, beyan dönemi için şu belgeler eksik:\n${liste}\n${sonGun ? `Son gün ${sonGun}. ` : ''}Uygun olduğunuzda portaldan yükleyebilirsiniz. — Uzman Derya Yılmaz`,
  tekrar: (ad, liste, sonGun) =>
    `${ad ? ad + ', ' : ''}hatırlatma: hâlâ bekleyen belgeler var:\n${liste}\n${sonGun ? `Son gün ${sonGun}, ` : ''}beyanı zamanında hazırlayabilmem için rica ederim. — Uzman Derya Yılmaz`,
  acil: (ad, liste, sonGun) =>
    `${ad ? ad + ', ' : ''}ACİL: ${sonGun ? `son gün ${sonGun}` : 'beyan son günü yaklaştı'} ve şu belgeler hâlâ eksik:\n${liste}\nGecikme cezası doğmaması için bugün iletmeniz önemli. — Uzman Derya Yılmaz`,
}

/**
 * Build the reminder schedule. If a deadline is known, reminders are anchored to it (10/5/2 days
 * before); otherwise a single reminder is planned for `simdi`. Only levels whose send date is in the
 * future (or today) are returned. No reminders when nothing is missing.
 */
export function hatirlatmaPlani(g: HatirlatmaGirdi, simdi: number = Date.now()): PlanliHatirlatma[] {
  if (!g.eksikBelgeler.length) return []
  const kanal = g.tercihKanal ?? 'portal'
  const liste = g.eksikBelgeler.map((e) => `• ${e}`).join('\n')
  const plan: PlanliHatirlatma[] = []

  if (g.beyanSonGun) {
    const son = Date.parse(g.beyanSonGun)
    for (const seviye of ['ilk', 'tekrar', 'acil'] as HatirlatmaSeviye[]) {
      const gonder = son - SEVIYE_GUN[seviye] * GUN
      if (gonder >= simdi - GUN) {
        plan.push({
          gonderTarihi: new Date(gonder).toISOString().slice(0, 10),
          seviye,
          kanal,
          mesaj: SABLONLAR[seviye](g.mukellefAdi, liste, g.beyanSonGun.slice(0, 10)),
        })
      }
    }
  }
  if (!plan.length) {
    plan.push({ gonderTarihi: new Date(simdi).toISOString().slice(0, 10), seviye: 'ilk', kanal, mesaj: SABLONLAR.ilk(g.mukellefAdi, liste, g.beyanSonGun ? g.beyanSonGun.slice(0, 10) : null) })
  }
  return plan
}
