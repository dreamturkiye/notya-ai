/**
 * Erguvan / mali vertical — Orka accounting-program connector SCAFFOLD. Spec §9.2 / §9.3.
 *
 * HONESTY (spec rules 1–2, repo honesty rule): this is a typed scaffold against Orka's OFFICIAL,
 * documented HTTP+JSON API (swagger api.orka.com.tr/doc, modules TANIMLAR/TICARI/MUHASEBE). It does
 * NOT fabricate an integration and makes NO network call until it is fully configured AND the
 * open items below are resolved. Endpoints and field names here are only those named in the spec's
 * documented list — nothing is guessed. Every method returns/raises a clearly-labelled
 * `baglanti_bekliyor` state when config or verification is missing.
 *
 * Notya has no Windows desktop agent (the spec's agent topology is .NET-specific). This adapts to
 * Notya's server/connector model: the office's Orka API base URL + encrypted credentials would be
 * stored the way lib/accounting/vault.ts stores other credentials. Reaching an office-LAN Orka API
 * from Notya's servers is itself a deployment question (see OPEN-COMMITMENTS).
 *
 * WHAT IS NEEDED FROM KAAN before this can become a live adapter (OPEN-COMMITMENTS §Orka):
 *   - O1: Orka API license / partnership terms for a third-party product; whether the Login
 *     `EntegreApp` / `EntegreUserName` fields require Erguvan/Notya to register with Orka.
 *   - O2/O4: a real Orka installation + test company (the `D-E-M-O` ApiKey target DB) to test end
 *     to end; today only an in-process fake can be exercised.
 *   - Network path: how Notya's server reaches the office's Orka API (IIS) — VPN / tunnel / agent.
 *   - O9: whether mizan / account balances / ledger can be read (gates §13 financial-statement work).
 *
 * Documented endpoints (spec §9.2, for the real adapter — not called here):
 *   POST /Auth/Login (ApiKey + encrypted connection) · GET /Auth/GetCompanyCodes ·
 *   GET /Auth/SetCompanyCode · GET /Auth/Logout · GET /ERP/Accounting/GetAllAccountingCodeList ·
 *   POST /ERP/Accounting/ListAccountingCodesWithFilters · GET /ERP/Accounting/GetWithCode ·
 *   POST /ERP/Accounting/AddAccountingCode · POST /ERP/Accounting/AddCustomer ·
 *   POST /ERP/Accounting/AddDetailedReceipts · GetReceiptWithID/FisNo/UQ. (No delete endpoint.)
 * Voucher mapping (§9.3): fisTipi=4 (mahsup); satır borcAlacak borç=-1 / alacak=1; dates
 * gg.aa.yyyy; belgeTipi fatura=20 / iade=21 / tevkifatlı=33; firma kodu = veritabaniadi.
 */
import {
  BaglantiBekliyorError,
  type BaglantiTesti,
  type Firma,
  type FisYazimSonucu,
  type HesapKodu,
  type IAccountingConnector,
} from './types'
import type { Fis } from '../muhasebe/fisMotoru'

export interface OrkaConfig {
  /** Office's Orka API base URL (IIS), e.g. http://orka-sunucu.ofis.local:xxxx — not api.orka.com.tr. */
  baseUrl?: string
  /** Orka ApiKey. */
  apiKey?: string
  /** GetProtectString output (encrypted SQL connection), stored encrypted, never logged/returned. */
  protectString?: string
}

/** Which config/verification items are still missing. */
export function orkaEksikler(cfg: OrkaConfig): string[] {
  const e: string[] = []
  if (!cfg.baseUrl) e.push('Orka API adresi (ofis sunucusu) tanımlı değil')
  if (!cfg.apiKey) e.push('Orka ApiKey tanımlı değil')
  if (!cfg.protectString) e.push('Şifreli bağlantı bilgisi (GetProtectString) tanımlı değil')
  // These remain open regardless of config (spec §18.4).
  e.push('Orka API lisansı / iş ortaklığı şartları doğrulanmadı (O1)')
  e.push('Gerçek Orka kurulumu + test firması ile denenmedi (O2/O4)')
  return e
}

/**
 * fisTipi codes (Orka MUHASEBE module). Vouchers from the fiş engine map to mahsup (4).
 */
export const ORKA_FIS_TIPI = { acilis: 1, tahsilat: 2, tediye: 3, mahsup: 4, virman: 5, kapanis: 6 } as const
export const ORKA_BELGE_TIPI = { fatura: 20, iadeFaturasi: 21, tevkifatliFatura: 33 } as const

/** gg.aa.yyyy from an ISO date (Orka date format, spec §9.3). */
export function orkaTarih(iso: string): string {
  const m = (iso ?? '').slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return m ? `${m[3]}.${m[2]}.${m[1]}` : iso
}

/**
 * Shape a Fis into Orka's AddDetailedReceipts payload (borç=-1 / alacak=1). Pure helper the real
 * adapter will POST; exposed for unit testing the mapping without any network call.
 */
export function orkaFisPayload(fis: Fis, belgeTipi: number) {
  return {
    fisTipi: ORKA_FIS_TIPI.mahsup,
    belgeTipi,
    tarih: orkaTarih(fis.tarih),
    aciklama: fis.aciklama.slice(0, 250),
    satirlar: fis.satirlar.map((s) => ({
      hesapKodu: s.hesapKodu,
      borcAlacak: s.borcKurus > 0 ? -1 : 1,
      tutar: (s.borcKurus > 0 ? s.borcKurus : s.alacakKurus) / 100,
      aciklama: (s.aciklama ?? fis.aciklama).slice(0, 250),
    })),
  }
}

export class OrkaConnector implements IAccountingConnector {
  readonly ad = 'Orka'
  constructor(private cfg: OrkaConfig = {}) {}

  private get hazir(): boolean {
    return false // Always connection-pending until O1/O2/O4 resolved — never fabricate a live result.
  }

  async baglantiTest(): Promise<BaglantiTesti> {
    return {
      durum: 'baglanti_bekliyor',
      mesaj: 'Orka bağlantısı bekliyor. Resmî API doğrulaması ve ofis kurulumu gerekiyor.',
      eksikler: orkaEksikler(this.cfg),
    }
  }

  private bekliyor(): never {
    throw new BaglantiBekliyorError(this.ad, orkaEksikler(this.cfg))
  }

  async firmalar(): Promise<Firma[]> {
    if (!this.hazir) this.bekliyor()
    return []
  }
  async hesapPlani(_firmaKodu: string): Promise<HesapKodu[]> {
    if (!this.hazir) this.bekliyor()
    return []
  }
  async hesapAc(_firmaKodu: string, hesap: HesapKodu): Promise<HesapKodu> {
    if (!this.hazir) this.bekliyor()
    return hesap
  }
  async fisYaz(_firmaKodu: string, _fis: Fis, _transferKey: string): Promise<FisYazimSonucu> {
    if (!this.hazir) this.bekliyor()
    return { durum: 'hata', mesaj: 'erişilemez' }
  }
  async fisDurum(_firmaKodu: string, _transferKey: string): Promise<FisYazimSonucu> {
    if (!this.hazir) this.bekliyor()
    return { durum: 'hata', mesaj: 'erişilemez' }
  }
}
