/**
 * MALI-MUSTERI-DOSYASI-01 — authorization / KVKK consent gate.
 *
 * HARD SAFETY LINE #2: every automation run is gated on an explicit client authorization
 * (mali_musteri_yetki) that is active, in-window, and covers the scope the job needs. Fail-closed:
 * no row, inactive, expired, revoked, or scope not covered → automation is denied.
 *
 * Pure: takes the stored yetki row(s) and the job type; no I/O. The route loads the rows under
 * musavir_id/musteri_id scope and passes them here.
 */
import type { YetkiKaydi, IsTuru } from './tipler'
import { IS_KAPSAM } from './tipler'

export interface YetkiSonucu {
  izin: boolean
  /** Machine code for logging (no secrets). */
  kod:
    | 'ok'
    | 'yetki_yok'
    | 'pasif'
    | 'iptal'
    | 'suresi_gecti'
    | 'henuz_baslamadi'
    | 'kapsam_disinda'
  mesaj: string
}

function zamanMs(s: string | null | undefined): number | null {
  if (!s) return null
  const t = Date.parse(s)
  return Number.isNaN(t) ? null : t
}

/**
 * Decide whether an automation job of `tur` may run for this client, given its consent rows.
 * `simdi` is injected for deterministic testing (defaults to now).
 */
export function yetkiKapisi(
  yetkiler: YetkiKaydi[],
  tur: IsTuru,
  simdi: number = Date.now(),
): YetkiSonucu {
  const istenenKapsam = IS_KAPSAM[tur]
  const adaylar = yetkiler.filter((y) => !y.iptal_at)

  if (adaylar.length === 0 && yetkiler.length > 0) {
    return { izin: false, kod: 'iptal', mesaj: 'Yetki iptal edilmiş.' }
  }
  if (yetkiler.length === 0) {
    return { izin: false, kod: 'yetki_yok', mesaj: 'Mükellef yetki/onam kaydı yok. Otomasyon çalıştırılamaz.' }
  }

  let enYakinHata: YetkiSonucu | null = null
  for (const y of adaylar) {
    if (!y.aktif) {
      enYakinHata ??= { izin: false, kod: 'pasif', mesaj: 'Yetki kaydı pasif.' }
      continue
    }
    const basla = zamanMs(y.gecerli_baslangic)
    if (basla !== null && simdi < basla) {
      enYakinHata ??= { izin: false, kod: 'henuz_baslamadi', mesaj: 'Yetki henüz başlamadı.' }
      continue
    }
    const bitis = zamanMs(y.gecerli_bitis)
    if (bitis !== null && simdi >= bitis) {
      enYakinHata ??= { izin: false, kod: 'suresi_gecti', mesaj: 'Yetki süresi geçmiş.' }
      continue
    }
    if (!y.kapsam.includes(istenenKapsam)) {
      enYakinHata ??= { izin: false, kod: 'kapsam_disinda', mesaj: `"${istenenKapsam}" bu yetkinin kapsamında değil.` }
      continue
    }
    return { izin: true, kod: 'ok', mesaj: 'Yetki geçerli.' }
  }

  return enYakinHata ?? { izin: false, kod: 'yetki_yok', mesaj: 'Geçerli yetki bulunamadı.' }
}
