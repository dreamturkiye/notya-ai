/**
 * Notya Mali — Orka Connector (Resmi API + Local Agent hazır)
 *
 * Resmi API yolu: baseUrl + apiKey + protectString ile doğrudan HTTP çağrıları yapar.
 * Local Agent yolu: Ayarlar’dan yönetilen ofis agent’ı ile çalışır.
 *
 * Belgelenmiş endpoint’ler (mevcut scaffold + Orka API sayfası):
 *   POST /Auth/Login
 *   GET  /Auth/GetCompanyCodes
 *   GET  /ERP/Accounting/GetAllAccountingCodeList
 *   POST /ERP/Accounting/AddAccountingCode
 *   POST /ERP/Accounting/AddCustomer
 *   POST /ERP/Accounting/AddDetailedReceipts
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
  baseUrl?: string
  apiKey?: string
  protectString?: string
  /** 'api' | 'local' — Ayarlar sayfasından gelir */
  mode?: 'api' | 'local'
}

export const ORKA_FIS_TIPI = { acilis: 1, tahsilat: 2, tediye: 3, mahsup: 4, virman: 5, kapanis: 6 } as const
export const ORKA_BELGE_TIPI = { fatura: 20, iadeFaturasi: 21, tevkifatliFatura: 33 } as const

export function orkaTarih(iso: string): string {
  const m = (iso ?? '').slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return m ? `${m[3]}.${m[2]}.${m[1]}` : iso
}

export function orkaFisPayload(fis: Fis, belgeTipi: number = ORKA_BELGE_TIPI.fatura) {
  return {
    fisTipi: ORKA_FIS_TIPI.mahsup,
    belgeTipi,
    tarih: orkaTarih(fis.tarih),
    aciklama: (fis.aciklama || '').slice(0, 250),
    satirlar: fis.satirlar.map((s) => ({
      hesapKodu: s.hesapKodu,
      borcAlacak: s.borcKurus > 0 ? -1 : 1,
      tutar: (s.borcKurus > 0 ? s.borcKurus : s.alacakKurus) / 100,
      aciklama: ((s.aciklama ?? fis.aciklama) || '').slice(0, 250),
    })),
  }
}

function eksikler(cfg: OrkaConfig): string[] {
  const e: string[] = []
  if (cfg.mode === 'api' || !cfg.mode) {
    if (!cfg.baseUrl) e.push('Orka API adresi (Base URL) tanımlı değil')
    if (!cfg.apiKey) e.push('ApiKey tanımlı değil')
    if (!cfg.protectString) e.push('ProtectString tanımlı değil')
  }
  return e
}

async function apiCall(cfg: OrkaConfig, path: string, method = 'GET', body?: unknown) {
  if (!cfg.baseUrl) throw new Error('baseUrl yok')
  const url = new URL(path, cfg.baseUrl.replace(/\/$/, ''))
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ApiKey: cfg.apiKey || '',
  }
  if (cfg.protectString) headers['ProtectString'] = cfg.protectString

  const res = await fetch(url.toString(), {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let json: any = {}
  try { json = JSON.parse(text) } catch { json = { raw: text } }
  if (!res.ok) throw new Error(`Orka API ${res.status}: ${text.slice(0, 200)}`)
  return json
}

export class OrkaConnector implements IAccountingConnector {
  readonly ad = 'Orka'
  constructor(private cfg: OrkaConfig = {}) {}

  private get hazir(): boolean {
    return eksikler(this.cfg).length === 0 && (this.cfg.mode === 'api' || !!this.cfg.baseUrl)
  }

  async baglantiTest(): Promise<BaglantiTesti> {
    const missing = eksikler(this.cfg)
    if (missing.length) {
      return {
        durum: 'baglanti_bekliyor',
        mesaj: 'Orka bağlantısı için eksik bilgiler var.',
        eksikler: missing,
      }
    }
    if (this.cfg.mode === 'local') {
      return {
        durum: 'bagli',
        mesaj: 'Local Orka Agent modu aktif. Ofiste agent çalıştığında senkron başlar.',
        eksikler: [],
      }
    }
    try {
      await apiCall(this.cfg, '/Auth/GetCompanyCodes')
      return { durum: 'bagli', mesaj: 'Orka API bağlantısı başarılı.', eksikler: [] }
    } catch (err: any) {
      return {
        durum: 'hata',
        mesaj: 'Orka API çağrısı başarısız: ' + (err.message || 'bilinmeyen'),
        eksikler: [],
      }
    }
  }

  async firmalar(): Promise<Firma[]> {
    if (!this.hazir) throw new BaglantiBekliyorError(this.ad, eksikler(this.cfg))
    const data = await apiCall(this.cfg, '/Auth/GetCompanyCodes')
    return Array.isArray(data) ? data.map((c: any) => ({ kod: String(c.kod || c.code || c), ad: c.ad || c.name || String(c) })) : []
  }

  async hesapPlani(_firmaKodu: string): Promise<HesapKodu[]> {
    if (!this.hazir) throw new BaglantiBekliyorError(this.ad, eksikler(this.cfg))
    const data = await apiCall(this.cfg, '/ERP/Accounting/GetAllAccountingCodeList')
    return Array.isArray(data)
      ? data.map((h: any) => ({ kod: h.kod || h.HesapKodu || h.code, ad: h.ad || h.HesapAdi || h.name || '' }))
      : []
  }

  async hesapAc(_firmaKodu: string, hesap: HesapKodu): Promise<HesapKodu> {
    if (!this.hazir) throw new BaglantiBekliyorError(this.ad, eksikler(this.cfg))
    await apiCall(this.cfg, '/ERP/Accounting/AddAccountingCode', 'POST', hesap)
    return hesap
  }

  async fisYaz(_firmaKodu: string, fis: Fis, _transferKey: string): Promise<FisYazimSonucu> {
    if (!this.hazir) throw new BaglantiBekliyorError(this.ad, eksikler(this.cfg))
    const payload = orkaFisPayload(fis)
    const res = await apiCall(this.cfg, '/ERP/Accounting/AddDetailedReceipts', 'POST', payload)
    return { durum: 'yazildi', mesaj: 'Fiş Orka’ya gönderildi', hedefFisId: res?.id || null }
  }

  async fisDurum(_firmaKodu: string, _transferKey: string): Promise<FisYazimSonucu> {
    return { durum: 'hata', mesaj: 'Orka API’de durum sorgulama henüz eşlenmedi' }
  }
}
