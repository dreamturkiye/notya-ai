/**
 * Notya Mali — SGK APHB (Aylık Prim ve Hizmet Belgesi) / e-Bildirge XML export. Area #6.
 *
 * Pure. Serialises a payroll run (`bordroToplu`) into a well-formed APHB XML draft the müşavir reviews
 * and uploads via SGK's own e-Bildirge system (the upload is manual on the SGK portal — there is no
 * public API). Element names follow the documented APHB 4/a layout; the müşavir validates against
 * SGK's current e-Bildirge XSD before submission. Prime esas kazanç is capped at the period's SPEK
 * tavan; eksik gün is carried through (never invented — the code stays blank for the müşavir).
 */
import { bordroParametreleri } from './bordroParametreleri'
import type { ToplamBordro, CalisanBordro } from './bordroToplu'

export interface AphbIsyeri {
  sicilNo: string
  donem: string // YYYY-MM
  belgeTuru?: string // default '1' (asıl)
}

export interface AphbSigortali {
  tckn: string
  adSoyad: string
  primGun: number
  primeEsasKazanc: number
  eksikGun: number
  eksikGunNedeni: string
}

function xmlKacis(s: string): string {
  return (s ?? '').replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c] ?? c)
}

/** Map a payroll run into APHB sigortalı rows (prime esas kazanç capped at the period's SPEK tavan). */
export function topluBordrodanAphb(toplam: ToplamBordro, tcknler: Record<string, string> = {}, tarih?: string): AphbSigortali[] {
  const tavan = bordroParametreleri(tarih).sgkTavan
  return toplam.calisanlar.map((c: CalisanBordro) => ({
    tckn: tcknler[c.ad] ?? c.sgkSicil ?? '',
    adSoyad: c.ad,
    primGun: c.gun,
    primeEsasKazanc: Math.min(c.bordro.brutMaas, tavan),
    eksikGun: c.eksikGun ? 30 - c.gun : 0,
    eksikGunNedeni: '', // never guessed — müşavir girer
  }))
}

/** Serialise the APHB XML. `donem` YYYY-MM → SGK's YYYYMM. */
export function aphbXmlUret(isyeri: AphbIsyeri, sigortalilar: AphbSigortali[]): string {
  const donemSgk = isyeri.donem.replace('-', '')
  const belgeTuru = isyeri.belgeTuru ?? '1'
  const toplamGun = sigortalilar.reduce((a, s) => a + s.primGun, 0)
  const toplamMatrah = Math.round(sigortalilar.reduce((a, s) => a + s.primeEsasKazanc, 0) * 100) / 100

  const satirlar = sigortalilar
    .map(
      (s) =>
        `    <Sigortali>\n` +
        `      <TCKimlikNo>${xmlKacis(s.tckn)}</TCKimlikNo>\n` +
        `      <AdSoyad>${xmlKacis(s.adSoyad)}</AdSoyad>\n` +
        `      <PrimGunSayisi>${s.primGun}</PrimGunSayisi>\n` +
        `      <PrimeEsasKazanc>${s.primeEsasKazanc.toFixed(2)}</PrimeEsasKazanc>\n` +
        `      <EksikGunSayisi>${s.eksikGun}</EksikGunSayisi>\n` +
        `      <EksikGunNedeni>${xmlKacis(s.eksikGunNedeni)}</EksikGunNedeni>\n` +
        `    </Sigortali>`,
    )
    .join('\n')

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<!-- APHB taslağı — SGK e-Bildirge XSD'sine karşı doğrulanmalı; yükleme SGK portalından yapılır -->\n` +
    `<APHB>\n` +
    `  <Isyeri>\n` +
    `    <SicilNo>${xmlKacis(isyeri.sicilNo)}</SicilNo>\n` +
    `    <Donem>${xmlKacis(donemSgk)}</Donem>\n` +
    `    <BelgeTuru>${xmlKacis(belgeTuru)}</BelgeTuru>\n` +
    `    <ToplamSigortali>${sigortalilar.length}</ToplamSigortali>\n` +
    `    <ToplamPrimGun>${toplamGun}</ToplamPrimGun>\n` +
    `    <ToplamPrimeEsasKazanc>${toplamMatrah.toFixed(2)}</ToplamPrimeEsasKazanc>\n` +
    `  </Isyeri>\n` +
    `  <Sigortalilar>\n${satirlar}\n  </Sigortalilar>\n` +
    `</APHB>`
  )
}
