/**
 * Client-safe campaign summary helpers. Keep this file free of node:crypto /
 * ajanlar so /pazarlama and /kurucu client bundles can import it.
 */
export function kampanyaTrafikVarMi(o: {
  olay: { sent: number }
  kisi: { sent: number }
  hun: { demo: number; opened: number }
  etki: {
    ziyaret: { goruntuleme: number }
    yanit: number
    mamurDemo: number
    deneme15: number
    abonelik: number
  }
  kayitHuni?: { gorunum: number }
}): boolean {
  return o.olay.sent > 0 || o.kisi.sent > 0 || o.hun.demo > 0 || o.hun.opened > 0
    || o.etki.ziyaret.goruntuleme > 0 || o.etki.yanit > 0 || o.etki.mamurDemo > 0
    || o.etki.deneme15 > 0 || o.etki.abonelik > 0
    || (o.kayitHuni?.gorunum ?? 0) > 0
}
