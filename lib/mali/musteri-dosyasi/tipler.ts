/**
 * MALI-MUSTERI-DOSYASI-01 — shared types for the Müşteri Dosyası + automation control plane.
 * Türkiye-only mali vertical. Müşavir (tenant) = musavir_id; mükellef (client) = musteri_id.
 */

export type BaglantiTipi = 'api' | 'web' | 'rdp'
export type SonBaglantiDurumu = 'bagli' | 'baglanti_bekliyor' | 'hata' | 'hic'

export type IsTuru =
  | 'fatura_cek'        // list fatura/fiş/e-belge
  | 'z_raporu'          // pull Z / kasa report
  | 'banka_karsilastir' // compare bank statement vs system records
  | 'eksik_tespit'      // detect missing/incorrect records
  | 'taslak_yaz'        // draft yevmiye/belge
  | 'mizan_muavin'      // basic reports (mizan/muavin)

export type IsDurumu =
  | 'kuyrukta'
  | 'calisiyor'
  | 'tamamlandi'
  | 'hata'
  | 'mudahale_gerekli'  // "human-assisted gerekli" — automation blocked or uncertain; notify müşavir
  | 'iptal'

export type Tetik = 'manual' | 'scheduled' | 'periodic'

export type OnayTuru = 'taslak_fis' | 'taslak_belge' | 'fark' | 'uyari'
export type OnayDurumu = 'bekliyor' | 'onaylandi' | 'duzeltildi' | 'reddedildi'

export type SonucTuru = 'cekilen_belge' | 'fark' | 'taslak_kayit' | 'uyari'
export type SonucDurumu = 'yeni' | 'onay_bekliyor' | 'kesinlesti' | 'reddedildi'

export interface YetkiKaydi {
  id?: string
  musteri_id: string
  onam_metni: string
  onam_surumu: string
  yetki_veren?: string | null
  kapsam: string[]
  gecerli_baslangic: string
  gecerli_bitis?: string | null
  aktif: boolean
  iptal_at?: string | null
}

export interface KimlikKaydi {
  musteri_id: string
  muhasebe_sistemi: string
  baglanti_tipi: BaglantiTipi
  kimlik_enc: string
  maske: Record<string, string>
  aktif: boolean
}

export interface WorkerIsi {
  id?: string
  musteri_id: string
  tur: IsTuru
  oncelik: number
  durum: IsDurumu
  tetik: Tetik
  params: Record<string, unknown>
  idempotency_key: string
  deneme: number
}

/** The scopes an automation run may need; a yetki row must cover the ones a job uses. */
export const KAPSAMLAR = [
  'fatura_cek',
  'z_raporu',
  'banka_karsilastir',
  'eksik_tespit',
  'taslak_yaz',
  'mizan_muavin',
] as const
export type Kapsam = (typeof KAPSAMLAR)[number]

/** Which authorization scope each job type requires (fail-closed mapping). */
export const IS_KAPSAM: Record<IsTuru, Kapsam> = {
  fatura_cek: 'fatura_cek',
  z_raporu: 'z_raporu',
  banka_karsilastir: 'banka_karsilastir',
  eksik_tespit: 'eksik_tespit',
  taslak_yaz: 'taslak_yaz',
  mizan_muavin: 'mizan_muavin',
}
