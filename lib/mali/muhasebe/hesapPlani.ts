/**
 * Erguvan / mali vertical — Tek Düzen Hesap Planı default account codes. Spec §4.4 / §8.1.
 *
 * These are DEFAULTS only. Account codes must never be hard-coded inside the voucher logic — the
 * office and each taxpayer can override them. `fisMotoru` takes a `Partial<VarsayilanHesaplar>`
 * override and merges it over these defaults.
 */

export interface VarsayilanHesaplar {
  /** Deductible purchase expense (genel yönetim gideri). */
  alisGider: string
  /** Purchase as stock/goods. */
  alisStok: string
  /** İndirilecek KDV (deductible input VAT). */
  indirilecekKdv: string
  /** Satıcılar (trade payables). */
  saticiCari: string
  /** Yurtiçi satışlar (domestic sales revenue). */
  satisGelir: string
  /** Hesaplanan KDV (output VAT). */
  hesaplananKdv: string
  /** Alıcılar (trade receivables). */
  aliciCari: string
  /** Kanunen kabul edilmeyen giderler (KKEG). */
  kkeg: string
  /** Ödenecek vergi ve fonlar (tevkifat/stopaj payable). */
  odenecekVergiFon: string
  /** Peşin ödenen vergiler ve fonlar (stopaj withheld on sales — receivable). */
  pesinOdenenVergi: string
  kasa: string
  banka: string
}

export const TEK_DUZEN_VARSAYILAN: VarsayilanHesaplar = {
  alisGider: '770',
  alisStok: '153',
  indirilecekKdv: '191',
  saticiCari: '320',
  satisGelir: '600',
  hesaplananKdv: '391',
  aliciCari: '120',
  kkeg: '689',
  odenecekVergiFon: '360',
  pesinOdenenVergi: '193',
  kasa: '100',
  banka: '102',
}

/** Human-readable Turkish names for the Tek Düzen codes used above (display only). */
export const HESAP_ADLARI: Record<string, string> = {
  '100': 'Kasa',
  '102': 'Bankalar',
  '108': 'Diğer Hazır Değerler (Kredi Kartı Slipleri)',
  '120': 'Alıcılar',
  '136': 'Diğer Çeşitli Alacaklar',
  '153': 'Ticari Mallar',
  '191': 'İndirilecek KDV',
  '193': 'Peşin Ödenen Vergiler ve Fonlar',
  '320': 'Satıcılar',
  '360': 'Ödenecek Vergi ve Fonlar',
  '391': 'Hesaplanan KDV',
  '600': 'Yurtiçi Satışlar',
  '689': 'Diğer Olağandışı Gider ve Zararlar (KKEG)',
  '770': 'Genel Yönetim Giderleri',
}

export function hesaplariBirlestir(override?: Partial<VarsayilanHesaplar>): VarsayilanHesaplar {
  return { ...TEK_DUZEN_VARSAYILAN, ...(override ?? {}) }
}

export function hesapAdi(kod: string): string {
  return HESAP_ADLARI[kod] ?? kod
}
