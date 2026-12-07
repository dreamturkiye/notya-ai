/**
 * MALI-MUSTERI-DOSYASI-01 (Phase 2) — HARD SAFETY LINE #1, as code.
 *
 * The agent automates AUTHORIZED access only. It must NOT be built to defeat CAPTCHA or bot
 * detection. When a page actively blocks automation, the worker must NOT try to solve/evade it:
 *   - if the client has an official API configured → fall back to the API path, else
 *   - mark the job `mudahale_gerekli` ("human-assisted gerekli") and notify the müşavir.
 * It never evades a security control. This module decides that, purely (no I/O), so the decision is
 * testable and cannot be quietly bypassed. There is deliberately NO captcha-solving code path here.
 *
 * Also holds the conservative pacing / rate-limit / timeout / auto-kill constants — for STABILITY,
 * not evasion (human-paced so a fragile portal is not hammered, and a stuck run is killed).
 */

export type EngelTuru =
  | 'captcha'
  | 'bot_tespiti'
  | 'ikinci_dogrulama' // 2FA / OTP the office must complete
  | 'oturum_suresi'    // forced re-login
  | 'bakim'            // vendor maintenance page
  | 'yok'

export interface EngelKarari {
  devam: boolean
  /** When not continuing: fall back to API, or hand off to a human. */
  aksiyon: 'devam' | 'api_fallback' | 'mudahale_gerekli'
  neden: EngelTuru
  mesaj: string
}

/**
 * Decide what to do when the worker detects a blocking control.
 * @param engel      the detected control (classified upstream from page signals — never "solved")
 * @param apiVar     does this client have an official API path available as a fallback?
 */
export function engelKarari(engel: EngelTuru, apiVar: boolean): EngelKarari {
  if (engel === 'yok') {
    return { devam: true, aksiyon: 'devam', neden: 'yok', mesaj: 'Engel yok.' }
  }
  // NEVER attempt to solve or bypass. Prefer the API; otherwise hand to a human.
  if (apiVar) {
    return {
      devam: false,
      aksiyon: 'api_fallback',
      neden: engel,
      mesaj: `"${engel}" tespit edildi — otomasyon aşmaz; resmî API yoluna düşülüyor.`,
    }
  }
  return {
    devam: false,
    aksiyon: 'mudahale_gerekli',
    neden: engel,
    mesaj: `"${engel}" tespit edildi — otomasyon aşmaz; iş "insan destekli gerekli" olarak işaretlendi, müşavir bilgilendirilecek.`,
  }
}

/** Conservative, human-paced timing + hard limits (stability, not evasion). */
export const WORKER_SINIRLARI = {
  /** Min/max delay between UI actions (ms) — human-paced, randomized within the band by the worker. */
  adimGecikmeMinMs: 600,
  adimGecikmeMaxMs: 1800,
  /** Per-step timeout (ms). Every external action must set a timeout (perf budget: external calls). */
  adimTimeoutMs: 30_000,
  /** Whole-job auto-kill (ms) — a run that exceeds this is killed and marked hata. */
  isAutoKillMs: 10 * 60_000,
  /** Max concurrent sessions per office (one isolated ephemeral session per client). */
  ofisBasinaEsZamanli: 2,
  /** Max actions per minute against one vendor portal (rate limit). */
  vendorDakikaBasinaAdim: 40,
} as const
