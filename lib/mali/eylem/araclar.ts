/**
 * MALI-DERYA-EYLEM-01 — kayıt defteri → model araç kataloğu.
 *
 * Mali-chat Anthropic tool_use yerine JSON zarfı kullandığından (mevcut sözleşme), araçlar prompt'a
 * bir KATALOG olarak enjekte edilir (lib/mali/eylem/istem.ts). Bu dosya hangi eylemlerin bu
 * konuşmada uygun olduğunu seçer (mükellef var mı) ve şemalarını domain-neutral `aracSemasi` ile
 * üretir — doktor çerçevesiyle aynı alan→şema yolu, fork yok.
 */
import { maliEylemler, maliEylemKapali } from './kayit'
import { aracSemasi } from '@/core/eylemler/sema'
import type { MaliEylemTanimi } from './tipler'

export interface MaliAracSuzgeci {
  /** null = aktif mükellef yok: yalnız mükellef gerektirmeyen eylemler (musteri_olustur). */
  mukellefVar: boolean
}

export function maliEylemUygunMu(e: MaliEylemTanimi, s: MaliAracSuzgeci): boolean {
  if (e.mukellefGerekli && !s.mukellefVar) return false
  return true
}

export function maliUygunEylemler(s: MaliAracSuzgeci): MaliEylemTanimi[] {
  if (maliEylemKapali()) return []
  return maliEylemler().filter((e) => maliEylemUygunMu(e, s))
}

export interface MaliArac {
  name: string
  description: string
  input_schema: Record<string, unknown>
}

export function maliAracTanimlari(s: MaliAracSuzgeci): MaliArac[] {
  return maliUygunEylemler(s).map((e) => ({
    name: e.anahtar,
    description: `${e.aciklama}\n\nBu araç KAYIT YAPMAZ: müşavire bir onay kartı hazırlar, kaydı müşavirin dokunuşu yapar. Her doldurduğun alan için kaynağı da ver (alan_kaynaklari): musavir_soyledi | dosyadan | tahmin. Emin olmadığın bir değeri UYDURMA — tahmin işaretle, sistem o alanı boş bırakıp müşavire sorar.`,
    input_schema: aracSemasi(e.alanlar),
  }))
}
