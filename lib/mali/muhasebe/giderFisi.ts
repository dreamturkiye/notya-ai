/**
 * Notya Mali — gider/fiş belgesi → alış (purchase) fiş taslağı. Magic-trio area #2.
 *
 * Pure. Turns the pipeline's extracted expense document into a balanced purchase voucher via the
 * foundation `fisMotoru`, choosing the expense account from the office's learned history
 * (`hesapKoduOner`) and applying binek-araç KKEG when a *registered* plate is found in the free
 * text (`kkeg`). It never posts — it drafts, and marks low-confidence drafts for the müşavir.
 *
 * All money is integer kuruş. The caller supplies the office's approved history and the taxpayer's
 * registered plates (both already scoped to the signed-in müşavir / mükellef).
 */
import { roundKurus } from '@/lib/accounting/ledger/money'
import { fisUret, FisDengeHatasi, type Fis } from './fisMotoru'
import { kkegHesapla, kkegOraniGetir, faturadaBinekPlakaBul } from './kkeg'
import { hesapKoduOner, type OgrenmeKaydi, type HesapKoduOnerisi } from './hesapKoduOgrenme'

export interface GiderGirdi {
  tarih: string
  firmaAdi: string | null
  belgeNo: string | null
  matrahKurus: number
  kdvKurus: number
  /** Free text read off the document (for plate detection); optional. */
  metin?: string | null
}

export interface GiderTaslakGirdi {
  gider: GiderGirdi
  /** Office's approved history for the learned account suggestion. */
  gecmis?: OgrenmeKaydi[]
  /** Taxpayer's registered passenger-car plates (for KKEG). */
  kayitliPlakalar?: string[]
  /** Read confidence 0..100 from the pipeline — drives the approval gate. */
  guvenSkor?: number
}

export interface GiderTaslak {
  fis: Fis
  /** The account the expense was booked to, and why. */
  hesapKodu: string
  oneri: HesapKoduOnerisi | null
  /** KKEG applied? which plate triggered it, at what rate. */
  kkeg: { uygulandi: boolean; plaka: string | null; oranBp: number; kkegMatrahKurus: number; kkegKdvKurus: number }
  /** false → goes to the müşavir's approval queue (low read confidence or no learned account). */
  otomatikOnaylanabilir: boolean
  notlar: string[]
}

/** Default expense account when the office has no precedent for this supplier. */
export const VARSAYILAN_GIDER_HESABI = '770'

/**
 * Draft a purchase voucher. Confidence gate: a draft is auto-approvable only when the read
 * confidence is solid (≥ 85) AND the expense account came from a confident learned suggestion
 * (≥ 0.6). Everything else is left for the müşavir — honest by design.
 */
export function giderFisTaslagi(girdi: GiderTaslakGirdi): GiderTaslak {
  const { gider } = girdi
  const notlar: string[] = []

  const oneri = hesapKoduOner(gider.firmaAdi, girdi.gecmis ?? [])
  const hesapKodu = oneri?.hesapKodu ?? VARSAYILAN_GIDER_HESABI
  if (oneri) notlar.push(oneri.gerekce)
  else notlar.push(`Öğrenilmiş kayıt yok — varsayılan ${VARSAYILAN_GIDER_HESABI} (Genel Yönetim Gideri) önerildi`)

  // KKEG: only a registered plate found as a whole token in the document text triggers it.
  let kkegPayi: { matrahKurus: number; kdvKurus: number } | undefined
  const kkegBilgi = { uygulandi: false, plaka: null as string | null, oranBp: 0, kkegMatrahKurus: 0, kkegKdvKurus: 0 }
  if (gider.metin && (girdi.kayitliPlakalar?.length ?? 0) > 0) {
    const bulunan = faturadaBinekPlakaBul(gider.metin, girdi.kayitliPlakalar!)
    const oranBp = kkegOraniGetir(gider.tarih)
    if (bulunan.length && oranBp > 0) {
      const h = kkegHesapla(gider.matrahKurus, gider.kdvKurus, oranBp)
      kkegPayi = { matrahKurus: h.kkegMatrahKurus, kdvKurus: h.kkegKdvKurus }
      kkegBilgi.uygulandi = true
      kkegBilgi.plaka = bulunan[0]
      kkegBilgi.oranBp = oranBp
      kkegBilgi.kkegMatrahKurus = h.kkegMatrahKurus
      kkegBilgi.kkegKdvKurus = h.kkegKdvKurus
      notlar.push(`Binek araç ${bulunan[0]} tespit edildi — %${oranBp / 100} KKEG uygulandı (689)`)
    }
  }

  let fis: Fis
  try {
    fis = fisUret({
      yon: 'alis',
      tarih: gider.tarih,
      matrahKurus: gider.matrahKurus,
      kdvKurus: gider.kdvKurus,
      kkeg: kkegPayi,
      cari: { kod: '320', ad: gider.firmaAdi ?? 'Satıcı' },
      aciklama: `${gider.firmaAdi ?? 'Satıcı'} — ${gider.belgeNo ?? 'gider belgesi'}`,
      hesaplar: { alisGider: hesapKodu },
    })
  } catch (e) {
    if (e instanceof FisDengeHatasi) {
      notlar.push(`Fiş dengelenemedi (${e.message}) — matrah/KDV okunuşu kontrol edilmeli`)
    }
    throw e
  }

  const guvenSkor = girdi.guvenSkor ?? 0
  const otomatikOnaylanabilir = guvenSkor >= 85 && (oneri?.guven ?? 0) >= 0.6
  if (!otomatikOnaylanabilir) {
    notlar.push(guvenSkor < 85 ? `Okuma güveni düşük (%${guvenSkor}) — müşavir onayı bekliyor` : 'Hesap kodu önerisi zayıf — müşavir onayı bekliyor')
  }

  return { fis, hesapKodu, oneri, kkeg: kkegBilgi, otomatikOnaylanabilir, notlar }
}

/** Map pipeline extraction JSON → GiderGirdi (TRY → kuruş). Unreadable fields drop out. */
export function giderGirdiHazirla(analiz: Record<string, unknown>): GiderGirdi | null {
  const tl = (v: unknown): number | null => {
    if (v == null || v === '') return null
    const n = typeof v === 'number' ? v : Number(String(v).replace(/[^\d.-]/g, ''))
    return Number.isFinite(n) ? roundKurus(n * 100) : null
  }
  const matrahKurus = tl(analiz.kdvHaricTutar)
  const kdvKurus = tl(analiz.kdvTutari)
  if (matrahKurus == null || kdvKurus == null) return null
  return {
    tarih: typeof analiz.tarih === 'string' ? analiz.tarih : '',
    firmaAdi: typeof analiz.firmaAdi === 'string' ? analiz.firmaAdi : null,
    belgeNo: typeof analiz.belgeNo === 'string' ? analiz.belgeNo : null,
    matrahKurus,
    kdvKurus,
    metin: typeof analiz.ozet === 'string' ? analiz.ozet : null,
  }
}
