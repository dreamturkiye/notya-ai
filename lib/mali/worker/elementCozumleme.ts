/**
 * MALI-MUSTERI-DOSYASI-01 (Phase 2) — dual element resolution (pure decision logic).
 *
 * To minimize breakage from vendor UI changes, each recipe step targets an element through a
 * PRIORITY LIST of stable anchors (test-id / ARIA role+name / label text / stable CSS), and when none
 * resolve, falls back to a vision+OCR locate (reusing the existing OCR layer). This module decides,
 * given which anchors matched, which locator to use and whether the recipe self-healed (a lower-
 * priority anchor matched → record it so the recipe can be auto-updated). It does NOT touch a browser
 * — the worker feeds it match results and acts on the decision. Fully unit-testable.
 */

export type CapaTuru = 'test_id' | 'aria' | 'label' | 'css' | 'metin'

export interface Capa {
  tur: CapaTuru
  deger: string
}

export interface CapaEslesme {
  capa: Capa
  /** How many elements this anchor matched on the page. 1 = unambiguous. */
  eslesmeSayisi: number
}

export type CozumYolu = 'capa' | 'gorsel_ocr' | 'basarisiz'

export interface CozumKarari {
  yol: CozumYolu
  secilenCapa?: Capa
  /** True when a non-primary anchor resolved it → the recipe should be updated (self-heal signal). */
  selfHeal: boolean
  mesaj: string
}

/**
 * Anchor priority: a more stable anchor is preferred. test-id > aria > label > css > metin.
 */
const CAPA_ONCELIK: Record<CapaTuru, number> = {
  test_id: 1,
  aria: 2,
  label: 3,
  css: 4,
  metin: 5,
}

/**
 * Decide the locator. `eslesmeler` are given in the recipe's declared order (primary first).
 * `gorselVar` says whether a vision+OCR fallback is available for this step.
 */
export function elementCoz(eslesmeler: CapaEslesme[], gorselVar: boolean): CozumKarari {
  // Only unambiguous (exactly one match) anchors are usable — a multi-match anchor is unsafe.
  const uygun = eslesmeler.filter((e) => e.eslesmeSayisi === 1)
  if (uygun.length > 0) {
    // Pick the most stable among those that matched uniquely.
    uygun.sort((a, b) => CAPA_ONCELIK[a.capa.tur] - CAPA_ONCELIK[b.capa.tur])
    const secilen = uygun[0]
    // Self-heal if the chosen anchor is NOT the recipe's primary (the first declared one).
    const birincil = eslesmeler[0]?.capa
    const selfHeal = !!birincil && (birincil.tur !== secilen.capa.tur || birincil.deger !== secilen.capa.deger)
    return {
      yol: 'capa',
      secilenCapa: secilen.capa,
      selfHeal,
      mesaj: selfHeal
        ? `Birincil çapa tutmadı; "${secilen.capa.tur}" ile çözüldü (self-heal — reçete güncellenmeli).`
        : `"${secilen.capa.tur}" çapası ile çözüldü.`,
    }
  }
  if (gorselVar) {
    return { yol: 'gorsel_ocr', selfHeal: true, mesaj: 'Hiçbir çapa tutmadı; görsel+OCR ile konumlandırılıyor (self-heal — reçete güncellenmeli).' }
  }
  return { yol: 'basarisiz', selfHeal: false, mesaj: 'Element çözülemedi; görsel geri düşüş de yok.' }
}
