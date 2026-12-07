/**
 * MALI-MUSTERI-DOSYASI-01 (Phase 2) — REFERENCE RDP recipe for a desktop ERP (Logo GO/Tiger).
 *
 * HONESTY: Logo is a Windows desktop program with no public web portal, so automation runs through a
 * background isolated RDP session on the worker. This is the PROVEN PATTERN, not a verified live
 * integration — anchors here are placeholder priority lists in the documented shape; real values are
 * confirmed only at the VPS-worker stage with the office's authorized test company. No step solves a
 * control; desktop apps have no captcha but a forced-login / license dialog is handled by
 * guvenlikSinirlari (mudahale_gerekli), never bypassed. The RDP channel targets accessibility
 * (UIA/AX) anchors first, with a vision+OCR fallback for canvas-drawn grids.
 */
import type { Recete } from '../tipler'

export const LOGO_RDP: Recete = {
  vendor: 'logo_go',
  baglantiTipi: 'rdp',
  surum: '0.1.0-reference',
  destekler: ['fatura_cek', 'mizan_muavin'],
  canaryCapalari: [
    { tur: 'aria', deger: 'window:Logo' },
    { tur: 'metin', deger: 'Firma Seç' },
  ],
  adimlar: {
    fatura_cek: [
      { tur: 'bekle', capalar: [{ tur: 'metin', deger: 'Firma Seç' }], not: 'RDP oturumunda Logo açılış ekranı.' },
      { tur: 'tikla', girdiAnahtar: 'firma_kodu', capalar: [{ tur: 'aria', deger: 'listitem:{firma}' }], not: 'Firma seçimi — kod kimlikten gelir.' },
      { tur: 'tikla', capalar: [{ tur: 'metin', deger: 'Satınalma Faturaları' }, { tur: 'aria', deger: 'menuitem:Faturalar' }] },
      { tur: 'oku', ciktiEtiket: 'fatura_grid', gorselGeriDusus: true, capalar: [{ tur: 'aria', deger: 'table:Fatura Listesi' }], not: 'Grid okunamazsa görsel+OCR ile satır okuma.' },
    ],
    mizan_muavin: [
      { tur: 'tikla', capalar: [{ tur: 'metin', deger: 'Mizan' }, { tur: 'aria', deger: 'menuitem:Muhasebe/Mizan' }] },
      { tur: 'indir', ciktiEtiket: 'mizan', capalar: [{ tur: 'metin', deger: 'Dışa Aktar' }, { tur: 'aria', deger: 'button:Excel' }] },
    ],
  },
  not: 'Reference RDP recipe — anchors verified live only at VPS-worker stage (authorized test company).',
}
