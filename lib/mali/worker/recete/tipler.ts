/**
 * MALI-MUSTERI-DOSYASI-01 (Phase 2) — versioned recipe model.
 *
 * A "reçete" is a per-vendor, versioned description of the steps to accomplish a job on that vendor's
 * web portal or RDP desktop. A vendor UI change touches ONLY that vendor's recipe (resilience). The
 * recipe is DATA (steps + anchors); the worker's engine interprets it. There is no captcha/evasion
 * step type — blocking controls are handled by guvenlikSinirlari, never "solved".
 */
import type { BaglantiTipi, IsTuru } from '../../musteri-dosyasi/tipler'
import type { Capa } from '../elementCozumleme'

export type AdimTuru =
  | 'git'          // navigate to a path (relative to the vendor base)
  | 'bekle'        // wait for an anchor to appear
  | 'yaz'          // type into a field (value comes from params/credentials — never logged)
  | 'tikla'        // click an element
  | 'oku'          // read text/table from an element (produces output)
  | 'indir'        // download an export (csv/xlsx/pdf)
  | 'dogrula'      // assert an anchor/landing shape (used by canary too)

export interface ReceteAdim {
  tur: AdimTuru
  /** Priority-ordered anchors (primary first) for element resolution. */
  capalar?: Capa[]
  /** A relative path for `git`. */
  yol?: string
  /** For `yaz`: which credential/param key supplies the value (resolved at run time, never inlined). */
  girdiAnahtar?: string
  /** For `oku`/`indir`: a label for the produced artefact. */
  ciktiEtiket?: string
  /** Does this step have a vision+OCR fallback locator available? */
  gorselGeriDusus?: boolean
  not?: string
}

export interface Recete {
  vendor: string
  baglantiTipi: BaglantiTipi
  /** Bumped whenever the steps/anchors change — the one thing a UI change edits. */
  surum: string
  /** Which job types this recipe can perform. */
  destekler: IsTuru[]
  /** Steps keyed by job type. */
  adimlar: Partial<Record<IsTuru, ReceteAdim[]>>
  /** Critical anchors the canary probes (a subset of the recipe's most load-bearing anchors). */
  canaryCapalari: Capa[]
  not?: string
}
