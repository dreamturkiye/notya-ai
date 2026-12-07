/**
 * MALI-MUSTERI-DOSYASI-01 — the single accounting-connector interface both the API adapters and the
 * agent (web/rdp) plug into, plus the per-client resolution order (API → web → rdp).
 *
 * This EXTENDS the #738 IAccountingConnector/IInvoiceSourceConnector scaffold (./types) rather than
 * replacing it: the voucher-writing contract there (fisYaz/hesapPlani) is reused, and this adds the
 * read/collect + compare + draft surface the Müşteri Dosyası automation needs. A concrete adapter
 * stays `baglanti_bekliyor` and performs NO network call until its vendor API doc / recipe is verified.
 */
import type { BaglantiTesti, FisYazimSonucu } from './types'
import type { BaglantiTipi } from '../musteri-dosyasi/tipler'
import { baglantiTipiCoz, sistemBul } from '../musteri-dosyasi/muhasebeSistemleri'

export interface CekilenBelge {
  ettn?: string
  tarih: string
  belgeNo?: string
  karsiUnvan?: string
  tutar?: number
  yon?: 'alis' | 'satis'
  tur: 'fatura' | 'fis' | 'e_fatura' | 'e_arsiv' | 'e_smm' | 'serbest_meslek' | 'muhtelif'
}

export interface ZRaporu {
  tarih: string
  ekuNo?: string
  kdvMatrahlari?: Record<string, number>
  toplam: number
}

export interface KasaHareketi {
  tarih: string
  aciklama?: string
  borc?: number
  alacak?: number
}

export interface MizanSatiri {
  hesapKodu: string
  hesapAd?: string
  borc: number
  alacak: number
}

export interface BankaFark {
  tarih: string
  tutar: number
  neden: 'sistemde_yok' | 'bankada_yok' | 'tutar_farkli'
  aciklama?: string
}

export interface TaslakSonuc {
  durum: 'taslak_olusturuldu' | 'hata'
  taslakId?: string
  mesaj: string
}

/**
 * The vendor-agnostic accounting connector. Every method either returns data or raises/returns a
 * clearly-labelled `baglanti_bekliyor` state — never a fabricated success.
 */
export interface IMuhasebeConnector {
  readonly ad: string
  readonly baglantiTipi: BaglantiTipi
  baglantiTest(): Promise<BaglantiTesti>
  faturaListesi(firmaKodu: string, baslangic: string, bitis: string): Promise<CekilenBelge[]>
  fisListesi(firmaKodu: string, baslangic: string, bitis: string): Promise<CekilenBelge[]>
  eBelgeListesi(firmaKodu: string, baslangic: string, bitis: string): Promise<CekilenBelge[]>
  zRaporuCek(firmaKodu: string, tarih: string): Promise<ZRaporu[]>
  kasaCek(firmaKodu: string, baslangic: string, bitis: string): Promise<KasaHareketi[]>
  mizanCek(firmaKodu: string, donem: string): Promise<MizanSatiri[]>
  muavinCek(firmaKodu: string, hesapKodu: string, donem: string): Promise<KasaHareketi[]>
  bankaKarsilastir(firmaKodu: string, ekstreSatirlari: KasaHareketi[], donem: string): Promise<BankaFark[]>
  /** Writes a DRAFT only; posting is gated and goes through the approval queue. Idempotent on transferKey. */
  taslakYaz(firmaKodu: string, taslak: Record<string, unknown>, transferKey: string): Promise<TaslakSonuc | FisYazimSonucu>
}

export interface ConnectorCozumu {
  baglantiTipi: BaglantiTipi | undefined
  sistemAd: string | undefined
  /**
   * Which path a run for this client should take. `undefined` when the system is unknown or the
   * requested mode is unsupported — the caller marks the job `mudahale_gerekli`.
   */
  gecerliMi: boolean
  mesaj: string
}

/**
 * Resolve, for one client, which connector path to use. Resolution order is API → web → rdp,
 * restricted to the modes the chosen accounting system actually supports. `istenen` lets the office
 * pin a mode (e.g. force web when the API licence isn't in place yet).
 */
export function connectorCoz(sistemAnahtar: string, istenen?: BaglantiTipi | null): ConnectorCozumu {
  const sistem = sistemBul(sistemAnahtar)
  if (!sistem) {
    return { baglantiTipi: undefined, sistemAd: undefined, gecerliMi: false, mesaj: `Bilinmeyen muhasebe sistemi: ${sistemAnahtar}` }
  }
  const tip = baglantiTipiCoz(sistemAnahtar, istenen)
  if (!tip) {
    return { baglantiTipi: undefined, sistemAd: sistem.ad, gecerliMi: false, mesaj: `${sistem.ad} için uygun bağlantı yolu yok.` }
  }
  if (istenen && istenen !== tip) {
    return { baglantiTipi: tip, sistemAd: sistem.ad, gecerliMi: true, mesaj: `${sistem.ad}: istenen "${istenen}" desteklenmiyor, "${tip}" kullanılacak.` }
  }
  return { baglantiTipi: tip, sistemAd: sistem.ad, gecerliMi: true, mesaj: `${sistem.ad} → ${tip}` }
}
