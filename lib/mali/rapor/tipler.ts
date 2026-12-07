/**
 * MALI-RAPOR-01 — Raporlar bölümü için paylaşılan tipler (saf). Rapor modeli, lib/mali/takvim/panel.ts
 * gibi, yalnızca verilerden türetilir; hiçbir rakam uydurulmaz. Türkiye'ye özel mali dikey.
 */
import type { KdvOzet } from '@/lib/mali/muhasebe/kdvOzet'

/** Rol bazlı erişim: hangi rapor bölümleri gösterilir. Sekreter finansalı görmez; MASAK yalnız müşavir. */
export interface RaporErisim {
  /** muhasebe.oku — KDV/finansal özet, dönem karşılaştırma, bordro/SGK gideri. */
  finansal: boolean
  /** Yalnız müşavir — MASAK izleme (yasal sorumluluk müşavirdedir). */
  masak: boolean
}

export interface DagilimKalem {
  etiket: string
  sayi: number
}

export interface PortfoyOzeti {
  toplam: number
  aktif: number
  pasif: number
  /** Şirket türüne göre dağılım (şahıs/limited/anonim/…). */
  turDagilimi: DagilimKalem[]
  /** İşletme tipine göre dağılım (kafe/kuaför/market/hizmet/…). */
  faaliyetDagilimi: DagilimKalem[]
}

export interface BeyanTurOzet {
  tur: string
  toplam: number
  tamamlandi: number
  bekleyen: number
  geciken: number
}

export interface BeyanDurumOzeti {
  donem: string
  toplam: number
  tamamlandi: number
  bekleyen: number
  geciken: number
  /** Önümüzdeki 45 gün içinde tamamlanmamış beyan sayısı. */
  yaklasan: number
  turBazli: BeyanTurOzet[]
}

export interface GorevOzeti {
  acik: number
  geciken: number
  tamamlanan: number
  iptal: number
  turBazli: DagilimKalem[]
}

export interface KarsilastirmaKalem {
  etiket: string
  cari: number
  onceki: number
  delta: number
  /** Yüzde değişim; önceki 0 ise null (tanımsız). */
  yuzde: number | null
}

export interface MasakIzlemeKalem {
  musteriId: string
  musteriAd: string
  tutar: number
  belgeTuru: string
  tarih: string
}

export interface EksikBelgeKalem {
  musteriId: string
  musteriAd: string
  eksikAdlari: string[]
}

export interface RaporModel {
  donem: string
  rol: string
  erisim: RaporErisim
  portfoy: PortfoyOzeti
  beyan: BeyanDurumOzeti
  gorev: GorevOzeti
  onayBekleyen: number
  eksikBelge: EksikBelgeKalem[]
  /** Finansal erişim yoksa null. */
  kdv: KdvOzet | null
  /** Finansal erişim yoksa boş. Cari vs. önceki dönem. */
  karsilastirma: KarsilastirmaKalem[]
  oncekiDonem: string
  /** Yalnız müşavir; aksi halde boş. */
  masakIzleme: MasakIzlemeKalem[]
  masakSiniri: number
}
