import { bordroParametreleri, kidemTavani } from './muhasebe/bordroParametreleri'

export interface BordroInput {
  brutMaas: number
  calisanSayisi?: number
  engellilikDerecesi?: 1 | 2 | 3 | null
  cocukSayisi?: number
  evliMi?: boolean
  kidemYili?: number
  /** Period (ISO) — selects the dated SGK/vergi parameter set; defaults to today. */
  tarih?: string
}

export interface BordroResult {
  brutMaas: number
  sgkIsciBrut: number
  sgkIsveren: number
  issizlikIsci: number
  issizlikIsveren: number
  gelirVergisi: number
  damgaVergisi: number
  netMaas: number
  isverenToplamMaliyet: number
  kidemTazminatiTavan: number
  yıllıkKidemHakki: number
  aciklama: string[]
}

function hesaplaGelirVergisi(matrah: number, dilimler: { ust: number; oran: number }[]): number {
  let vergi = 0
  let oncekiUst = 0
  for (const dilim of dilimler) {
    const dilimMatrah = Math.min(matrah, dilim.ust) - oncekiUst
    if (dilimMatrah > 0) {
      vergi += dilimMatrah * dilim.oran
    }
    oncekiUst = dilim.ust
    if (matrah <= dilim.ust) break
  }
  return vergi
}

export function hesaplaBordro(input: BordroInput): BordroResult {
  const p = bordroParametreleri(input.tarih)
  const brut = Math.max(input.brutMaas, p.sgkTaban)
  const sgkTabanBrut = Math.min(brut, p.sgkTavan)

  const sgkIsci = sgkTabanBrut * p.sgkIsciOran
  const sgkIsveren = sgkTabanBrut * p.sgkIsverenOran
  const issizlikIsci = sgkTabanBrut * p.issizlikIsciOran
  const issizlikIsveren = sgkTabanBrut * p.issizlikIsverenOran

  let engellilikIndirimi = 0
  if (input.engellilikDerecesi && p.engellilikIndirimi[input.engellilikDerecesi]) {
    engellilikIndirimi = p.engellilikIndirimi[input.engellilikDerecesi]
  }

  const gvMatrah = Math.max(0, brut - sgkIsci - issizlikIsci - engellilikIndirimi)
  const gelirVergisi = hesaplaGelirVergisi(gvMatrah, p.gelirVergisiDilimleri)

  const damgaVergisi = brut * p.damgaVergisiOran
  const netMaas = brut - sgkIsci - issizlikIsci - gelirVergisi - damgaVergisi
  const isverenToplamMaliyet = brut + sgkIsveren + issizlikIsveren

  const kidemYili = input.kidemYili ?? 0
  const kidemTavan = kidemTavani(input.tarih, p)
  const yıllıkKidemHakki = kidemYili * Math.min(brut, kidemTavan)

  const aciklama: string[] = [
    `Brüt maaş: ${brut.toLocaleString('tr-TR')} TL`,
    `SGK işçi payı (%${(p.sgkIsciOran * 100).toLocaleString('tr-TR')}): ${sgkIsci.toLocaleString('tr-TR')} TL`,
    `SGK işveren payı (%${(p.sgkIsverenOran * 100).toLocaleString('tr-TR')}): ${sgkIsveren.toLocaleString('tr-TR')} TL`,
    `İşsizlik işçi payı (%1): ${issizlikIsci.toLocaleString('tr-TR')} TL`,
    `İşsizlik işveren payı (%2): ${issizlikIsveren.toLocaleString('tr-TR')} TL`,
    `Gelir vergisi: ${gelirVergisi.toLocaleString('tr-TR')} TL`,
    `Damga vergisi (%0.759): ${damgaVergisi.toLocaleString('tr-TR')} TL`,
    `Net maaş: ${netMaas.toLocaleString('tr-TR')} TL`,
  ]

  if (engellilikIndirimi > 0) {
    aciklama.push(`Engellilik indirimi: ${engellilikIndirimi.toLocaleString('tr-TR')} TL`)
  }

  return {
    brutMaas: brut,
    sgkIsciBrut: sgkIsci,
    sgkIsveren,
    issizlikIsci,
    issizlikIsveren,
    gelirVergisi,
    damgaVergisi,
    netMaas,
    isverenToplamMaliyet,
    kidemTazminatiTavan: kidemTavan,
    yıllıkKidemHakki,
    aciklama,
  }
}

export function formatBordroText(result: BordroResult): string {
  const b = result.brutMaas.toLocaleString('tr-TR')
  const n = result.netMaas.toLocaleString('tr-TR')
  const s = result.sgkIsciBrut.toLocaleString('tr-TR')
  const m = result.isverenToplamMaliyet.toLocaleString('tr-TR')
  return `Brüt: ${b} TL | Net: ${n} TL | SGK İşçi: ${s} TL | İşveren Maliyeti: ${m} TL`
}
