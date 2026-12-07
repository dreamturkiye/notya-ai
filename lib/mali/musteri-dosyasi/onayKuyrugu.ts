/**
 * MALI-MUSTERI-DOSYASI-01 — approval-queue pure logic.
 *
 * Agent output never writes to the client's accounting system directly: it lands as a draft in the
 * approval queue (mali_onay_kuyrugu) and the müşavir onayla/düzelt/reddet. This module holds the pure
 * state machine + the write-back decision (what an approved item becomes). No I/O.
 */
import type { OnayDurumu, OnayTuru, SonucDurumu } from './tipler'

export interface OnayGecis {
  izin: boolean
  yeniDurum?: OnayDurumu
  mesaj: string
}

/** Only a pending (bekliyor) item can be acted on; a decided item is terminal. */
export function onayGecisi(mevcut: OnayDurumu, eylem: 'onayla' | 'duzelt' | 'reddet'): OnayGecis {
  if (mevcut !== 'bekliyor') {
    return { izin: false, mesaj: `Bu kalem zaten "${mevcut}" durumunda; tekrar işlenemez.` }
  }
  const harita: Record<typeof eylem, OnayDurumu> = {
    onayla: 'onaylandi',
    duzelt: 'duzeltildi',
    reddet: 'reddedildi',
  }
  return { izin: true, yeniDurum: harita[eylem], mesaj: 'Onay durumu güncellendi.' }
}

/**
 * When a queue item is decided, what does the linked result (mali_is_sonuclari) become?
 * onaylandi/duzeltildi → kesinlesti (finalize / write-back eligible); reddedildi → reddedildi.
 */
export function sonucDurumuTuret(onay: OnayDurumu): SonucDurumu {
  if (onay === 'onaylandi' || onay === 'duzeltildi') return 'kesinlesti'
  if (onay === 'reddedildi') return 'reddedildi'
  return 'onay_bekliyor'
}

/** Only a draft voucher/document (taslak_*) finalizes into a write-back; fark/uyari are informational. */
export function writeBackGerekir(tur: OnayTuru, yeniDurum: OnayDurumu): boolean {
  return (tur === 'taslak_fis' || tur === 'taslak_belge') && (yeniDurum === 'onaylandi' || yeniDurum === 'duzeltildi')
}
