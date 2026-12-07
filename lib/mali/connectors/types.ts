/**
 * Erguvan / mali vertical — connector interfaces. Spec §9.1 (accounting program) and §7.1
 * (invoice source / özel entegratör).
 *
 * These are the vendor-agnostic contracts the voucher-transfer and document-collection layers code
 * against. Concrete adapters are written ONLY once the vendor's official API doc and partnership
 * terms are verified (spec rules 1–2); until then an adapter stays in a `baglanti_bekliyor`
 * (connection-pending) state and performs no network call.
 */
import type { Fis } from '../muhasebe/fisMotoru'

export type BaglantiDurumu = 'bagli' | 'baglanti_bekliyor' | 'hata'

export interface BaglantiTesti {
  durum: BaglantiDurumu
  mesaj: string
  /** What is still required before a real connection can be made (shown to the office). */
  eksikler?: string[]
}

export interface Firma {
  kod: string
  ad: string
}

export interface HesapKodu {
  kod: string
  ad: string
  tur?: 'kebir' | 'grup' | 'detay'
  vkn?: string | null
  tckn?: string | null
}

export interface FisYazimSonucu {
  durum: 'yazildi' | 'zaten_var' | 'hata'
  hedefFisId?: string | null
  mesaj: string
}

/**
 * Accounting-program connector (Orka, later Zirve/Luca/…). `fisSil` is intentionally optional:
 * the Orka API has no delete endpoint (spec §9.2), so that path stays unimplemented.
 */
export interface IAccountingConnector {
  readonly ad: string
  baglantiTest(): Promise<BaglantiTesti>
  firmalar(): Promise<Firma[]>
  hesapPlani(firmaKodu: string): Promise<HesapKodu[]>
  hesapAc(firmaKodu: string, hesap: HesapKodu): Promise<HesapKodu>
  /** Idempotent: the same `transferKey` must never write a second voucher. */
  fisYaz(firmaKodu: string, fis: Fis, transferKey: string): Promise<FisYazimSonucu>
  fisDurum(firmaKodu: string, transferKey: string): Promise<FisYazimSonucu>
}

export interface KaynakFatura {
  ettn: string
  tarih: string
  karsiTarafVkn: string
  karsiTarafUnvan: string
  tutar: number
  yon: 'alis' | 'satis'
  durum: string
}

/** Invoice source connector (özel entegratör / GİB). */
export interface IInvoiceSourceConnector {
  readonly ad: string
  baglantiTest(): Promise<BaglantiTesti>
  sorgula(musteriVkn: string, yon: 'alis' | 'satis', baslangic: string, bitis: string): Promise<KaynakFatura[]>
}

export class BaglantiBekliyorError extends Error {
  constructor(public connector: string, public eksikler: string[]) {
    super(`${connector}: bağlantı bekliyor — ${eksikler.join('; ')}`)
    this.name = 'BaglantiBekliyorError'
  }
}
