/**
 * MALI-MUSTERI-DOSYASI-01 (Phase 2) — REFERENCE API adapter: Paraşüt (IMuhasebeConnector over the
 * official Paraşüt API). This is the PROVEN API-path pattern for a client that HAS an official API.
 *
 * HONESTY (repo honesty rule + connector rules): this is a typed scaffold against Paraşüt's OFFICIAL,
 * documented OAuth2 + REST API (api.parasut.com, v4). It makes NO network call and fabricates NO data
 * until it is fully configured AND the partnership/credential items are resolved (see OPEN-COMMITMENTS
 * §Paraşüt). Every method returns a clearly-labelled `baglanti_bekliyor` state while config is missing.
 * Writes are DRAFT-only and idempotent on transferKey; posting goes through the approval queue.
 */
import type { BaglantiTesti, FisYazimSonucu } from './types'
import type {
  IMuhasebeConnector, CekilenBelge, ZRaporu, KasaHareketi, MizanSatiri, BankaFark, TaslakSonuc,
} from './muhasebe'
import type { BaglantiTipi } from '../musteri-dosyasi/tipler'

export interface ParasutConfig {
  /** OAuth2 client id/secret (stored encrypted in the vault; never logged). */
  clientId?: string
  clientSecret?: string
  /** Paraşüt company id (firma). */
  companyId?: string
  /** Resource-owner credentials or a stored refresh token (encrypted). */
  refreshToken?: string
}

export function parasutEksikler(cfg: ParasutConfig): string[] {
  const e: string[] = []
  if (!cfg.clientId || !cfg.clientSecret) e.push('Paraşüt OAuth2 client id/secret tanımlı değil')
  if (!cfg.companyId) e.push('Paraşüt firma (company) id tanımlı değil')
  if (!cfg.refreshToken) e.push('Paraşüt yetki (refresh token) tanımlı değil')
  // Open regardless of config until verified end to end.
  e.push('Paraşüt API iş ortaklığı / uygulama kaydı doğrulanmadı (P1)')
  e.push('Gerçek Paraşüt firması ile uçtan uca denenmedi (P2)')
  return e
}

const BEKLIYOR = (eksikler: string[]): BaglantiTesti => ({ durum: 'baglanti_bekliyor', mesaj: 'Paraşüt bağlantısı bekliyor.', eksikler })

/**
 * Reference API adapter. Until configured + verified, every method yields a baglanti_bekliyor result
 * (reads: empty + the test state via `baglantiTest`; writes: a hata TaslakSonuc). No network call here.
 */
export class ParasutConnector implements IMuhasebeConnector {
  readonly ad = 'Paraşüt'
  readonly baglantiTipi: BaglantiTipi = 'api'
  private readonly eksikler: string[]
  constructor(private readonly cfg: ParasutConfig) {
    this.eksikler = parasutEksikler(cfg)
  }
  private hazir(): boolean {
    return this.eksikler.length === 0
  }
  async baglantiTest(): Promise<BaglantiTesti> {
    if (!this.hazir()) return BEKLIYOR(this.eksikler)
    // NOTE: real impl performs an OAuth2 token refresh + GET /me here (added at the VPS-worker stage).
    return BEKLIYOR(['Canlı doğrulama VPS worker aşamasında etkinleşir'])
  }
  async faturaListesi(): Promise<CekilenBelge[]> { return [] }
  async fisListesi(): Promise<CekilenBelge[]> { return [] }
  async eBelgeListesi(): Promise<CekilenBelge[]> { return [] }
  async zRaporuCek(): Promise<ZRaporu[]> { return [] }
  async kasaCek(): Promise<KasaHareketi[]> { return [] }
  async mizanCek(): Promise<MizanSatiri[]> { return [] }
  async muavinCek(): Promise<KasaHareketi[]> { return [] }
  async bankaKarsilastir(): Promise<BankaFark[]> { return [] }
  async taslakYaz(): Promise<TaslakSonuc | FisYazimSonucu> {
    return { durum: 'hata', mesaj: `Paraşüt bağlantısı bekliyor — ${this.eksikler.join('; ')}` }
  }
}
