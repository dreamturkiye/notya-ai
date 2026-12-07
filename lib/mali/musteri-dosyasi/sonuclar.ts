/**
 * MALI-MUSTERI-DOSYASI-01 — results model mapping.
 *
 * The worker produces four kinds of output (çekilen belgeler, farklar, taslak kayıtlar, uyarılar).
 * This pure module maps a worker result into: (1) a mali_is_sonuclari row, and (2) — for the kinds
 * that need the müşavir's judgement — a mali_onay_kuyrugu draft. No I/O.
 */
import type { SonucTuru, OnayTuru } from './tipler'
import { sha256 } from './denetimKaydi'

export interface WorkerSonucu {
  tur: SonucTuru
  baslik: string
  veri: Record<string, unknown>
}

export interface SonucSatiri {
  tur: SonucTuru
  baslik: string
  veri: Record<string, unknown>
  durum: 'yeni' | 'onay_bekliyor'
  kaynak_hash: string
}

export interface OnaySatiri {
  tur: OnayTuru
  ozet: string
  taslak: Record<string, unknown>
}

/** Which result kinds require müşavir approval before they count (and so also create a queue item). */
const ONAY_GEREKEN: Record<SonucTuru, OnayTuru | null> = {
  cekilen_belge: null,          // pulled documents are informational (reviewed in the file, not approved)
  fark: 'fark',                 // a discrepancy needs a decision
  taslak_kayit: 'taslak_fis',   // a draft voucher needs approval before write-back
  uyari: 'uyari',               // a warning needs acknowledgement
}

export function sonucHash(veri: Record<string, unknown>): string {
  try {
    return sha256(JSON.stringify(veri))
  } catch {
    return sha256(String(Date.now()))
  }
}

/** Map a worker result into a result row + (optionally) an approval-queue draft. */
export function sonucEsle(s: WorkerSonucu): { sonuc: SonucSatiri; onay: OnaySatiri | null } {
  const onayTur = ONAY_GEREKEN[s.tur]
  const kaynak_hash = sonucHash(s.veri)
  const sonuc: SonucSatiri = {
    tur: s.tur,
    baslik: s.baslik,
    veri: s.veri,
    durum: onayTur ? 'onay_bekliyor' : 'yeni',
    kaynak_hash,
  }
  const onay: OnaySatiri | null = onayTur
    ? { tur: onayTur, ozet: s.baslik, taslak: s.veri }
    : null
  return { sonuc, onay }
}

export function topluEsle(sonuclar: WorkerSonucu[]): { sonuc: SonucSatiri; onay: OnaySatiri | null }[] {
  return sonuclar.map(sonucEsle)
}
