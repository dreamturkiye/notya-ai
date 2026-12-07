/**
 * MALI-MUSTERI-DOSYASI-01 (Phase 2) — REFERENCE web recipe (headless web via Playwright, worker-side).
 *
 * HONESTY: this is the PROVEN PATTERN for a web-portal vendor, not a verified live integration. The
 * anchors below are placeholder priority lists in the documented shape; the real values are confirmed
 * against the live portal only when the VPS worker is stood up and the office authorizes a test login
 * (see OPEN-COMMITMENTS). No step here solves a captcha or evades a control — blocking controls are
 * handled by guvenlikSinirlari (fallback to API or mudahale_gerekli). Credentials are supplied at run
 * time from the in-worker decrypted vault via `girdiAnahtar`; they are never inlined or logged.
 */
import type { Recete } from '../tipler'

export const BIZIM_HESAP_WEB: Recete = {
  vendor: 'bizim_hesap',
  baglantiTipi: 'web',
  surum: '0.1.0-reference',
  destekler: ['fatura_cek', 'z_raporu', 'mizan_muavin'],
  canaryCapalari: [
    { tur: 'aria', deger: 'navigation:Ana Menü' },
    { tur: 'label', deger: 'Kullanıcı Adı' },
  ],
  adimlar: {
    fatura_cek: [
      { tur: 'git', yol: '/giris' },
      { tur: 'bekle', capalar: [{ tur: 'label', deger: 'Kullanıcı Adı' }] },
      { tur: 'yaz', girdiAnahtar: 'kullanici', capalar: [{ tur: 'label', deger: 'Kullanıcı Adı' }, { tur: 'css', deger: 'input[name="username"]' }] },
      { tur: 'yaz', girdiAnahtar: 'parola', capalar: [{ tur: 'label', deger: 'Parola' }, { tur: 'css', deger: 'input[type="password"]' }] },
      { tur: 'tikla', capalar: [{ tur: 'aria', deger: 'button:Giriş Yap' }, { tur: 'metin', deger: 'Giriş Yap' }] },
      { tur: 'dogrula', capalar: [{ tur: 'aria', deger: 'navigation:Ana Menü' }], not: 'Giriş başarılı landing kontrolü (canary ile ortak).' },
      { tur: 'git', yol: '/faturalar' },
      { tur: 'oku', ciktiEtiket: 'fatura_listesi', gorselGeriDusus: true, capalar: [{ tur: 'test_id', deger: 'fatura-tablosu' }, { tur: 'css', deger: 'table.invoices' }] },
    ],
    z_raporu: [
      { tur: 'git', yol: '/raporlar/z' },
      { tur: 'oku', ciktiEtiket: 'z_raporu', gorselGeriDusus: true, capalar: [{ tur: 'test_id', deger: 'z-rapor-tablosu' }, { tur: 'css', deger: 'table.z-report' }] },
    ],
    mizan_muavin: [
      { tur: 'git', yol: '/raporlar/mizan' },
      { tur: 'indir', ciktiEtiket: 'mizan', capalar: [{ tur: 'aria', deger: 'button:Excel İndir' }, { tur: 'metin', deger: 'Excel' }] },
    ],
  },
  not: 'Reference web recipe — anchors verified live only at VPS-worker stage.',
}
