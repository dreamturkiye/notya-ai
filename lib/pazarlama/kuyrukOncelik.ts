/**
 * TPK send-queue priority + follow-up clock.
 * Clickers / kayıt intent skip remaining Day 0 FIFO. Follow-up delay is Day 0 sent_at, not enroll.
 * Does not raise the 10/h cap — picker only chooses which due row the next tick sends.
 */
import { NIYET_YUKSELT } from './sabitler'
import type { DokunusOlayi } from './tipler'

/** Day 0 intros. */
export const KUYRUK_GUN0 = 0
/** Follow-up (sira ≥ 2) that is due from Day 0 sent_at. */
export const KUYRUK_TAKIP = 1
/** Click / video / reply / intent ≥ 70 — next send cron slot. */
export const KUYRUK_NIYET = 2

const NIYET_OLAY: ReadonlySet<DokunusOlayi> = new Set(['clicked', 'video_watched', 'replied'])

export type KuyrukAday = {
  id: string
  contact_id: string
  sequence_step_id: string | null
  scheduled_at: string
}

/** Full pending send-queue row — picker uses KuyrukAday; sendCalistir needs the payload. */
export type KuyrukSatir = KuyrukAday & {
  subject: string
  body_html: string
  body_text: string
  video_id: string | null
  a_b_variant: string | null
}

export function niyetOlayiMi(olay: DokunusOlayi): boolean {
  return NIYET_OLAY.has(olay)
}

export function niyetOncelikMi(opts: { olay?: DokunusOlayi | null; intent: number }): boolean {
  if (opts.olay && niyetOlayiMi(opts.olay)) return true
  return opts.intent >= NIYET_YUKSELT
}

export function kuyrukOncelikPuan(opts: { sira: number; niyet: boolean }): number {
  if (opts.niyet) return KUYRUK_NIYET
  if (opts.sira >= 2) return KUYRUK_TAKIP
  return KUYRUK_GUN0
}

/** Hours after Day 0 *sent_at* until this step is due. Step.delay_hours is absolute from sequence start. */
export function takipDueMs(gun0SentMs: number, delayHours: number): number {
  return gun0SentMs + Math.max(0, delayHours) * 3600_000
}

export function takipGonderilebilirMi(opts: {
  sira: number
  niyet: boolean
  gun0SentMs: number | null
  delayHours: number
  simdiMs: number
}): boolean {
  if (opts.sira <= 1) return true
  if (opts.gun0SentMs == null) return false
  if (opts.niyet) return true
  return opts.simdiMs >= takipDueMs(opts.gun0SentMs, opts.delayHours)
}

function adimSira(stepId: string | null, siraByStep: Map<string, number>): number {
  if (!stepId) return 1
  return siraByStep.get(stepId) ?? 1
}

function adimDelay(stepId: string | null, delayByStep: Map<string, number>): number {
  if (!stepId) return 0
  return delayByStep.get(stepId) ?? 0
}

/** Highest-priority due row. Clickers beat follow-ups; follow-ups beat remaining Day 0. Still one send/tick. */
export function kuyrukAdayiSec(
  satirlar: KuyrukAday[],
  ctx: {
    siraByStep: Map<string, number>
    delayByStep: Map<string, number>
    gun0SentMs: Map<string, number>
    niyet: ReadonlySet<string>
    simdiMs: number
  },
): KuyrukAday | null {
  const puan = (s: KuyrukAday) => kuyrukOncelikPuan({
    sira: adimSira(s.sequence_step_id, ctx.siraByStep),
    niyet: ctx.niyet.has(s.contact_id),
  })
  const uygun = satirlar.filter((s) => takipGonderilebilirMi({
    sira: adimSira(s.sequence_step_id, ctx.siraByStep),
    niyet: ctx.niyet.has(s.contact_id),
    gun0SentMs: ctx.gun0SentMs.get(s.contact_id) ?? null,
    delayHours: adimDelay(s.sequence_step_id, ctx.delayByStep),
    simdiMs: ctx.simdiMs,
  }))
  uygun.sort((a, b) => {
    const d = puan(b) - puan(a)
    if (d) return d
    const t = a.scheduled_at.localeCompare(b.scheduled_at)
    return t || a.id.localeCompare(b.id)
  })
  return uygun[0] ?? null
}

export function sonrakiTakipIso(gun0SentAt: string, sonrakiDelayHours: number): string {
  return new Date(takipDueMs(new Date(gun0SentAt).getTime(), sonrakiDelayHours)).toISOString()
}
