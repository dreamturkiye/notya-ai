/**
 * MALI-RAPOR-01 — Raporlar bölümünün SAF türetme katmanı. Rota (app/api/mali/rapor) veriyi çeker;
 * burada yalnızca o satırlar özetlenir. I/O yok, uydurma yok — her sayı gelen satırlardan gelir.
 * Türkiye'ye özel mali dikey. Testler: derle.test.ts.
 */
import { isletmeTipiCoz } from '@/lib/mali/muhasebe/eksikBelge'
import type { KdvOzet } from '@/lib/mali/muhasebe/kdvOzet'
import type {
  BeyanDurumOzeti, BeyanTurOzet, DagilimKalem, GorevOzeti, KarsilastirmaKalem,
  MasakIzlemeKalem, PortfoyOzeti,
} from './tipler'

export const MASAK_NAKIT_SINIRI = 30000

/** Şirket türü ham değerini (kod) okunur Türkçe etikete çevirir. */
const SIRKET_TUR_ETIKETI: Record<string, string> = {
  sahis: 'Şahıs', sahis_sirketi: 'Şahıs', limited: 'Limited', ltd: 'Limited',
  anonim: 'Anonim', as: 'Anonim', adi_ortaklik: 'Adi ortaklık', kooperatif: 'Kooperatif',
  dernek: 'Dernek', vakif: 'Vakıf', esnaf: 'Esnaf', serbest_meslek: 'Serbest meslek',
}
const ISLETME_TIPI_ETIKETI: Record<string, string> = {
  kafe: 'Kafe / restoran', kuafor: 'Kuaför / güzellik', butik: 'Butik / giyim',
  market: 'Market / gıda', hizmet: 'Hizmet / diğer',
}

function dagilimSirala(sayac: Map<string, number>): DagilimKalem[] {
  return [...sayac.entries()]
    .map(([etiket, sayi]) => ({ etiket, sayi }))
    .sort((a, b) => b.sayi - a.sayi || a.etiket.localeCompare(b.etiket, 'tr'))
}

export interface MusteriSatiri {
  id: string
  sirket_adi?: string | null
  yetkili_kisi?: string | null
  sirket_turu?: string | null
  faaliyet_alani?: string | null
  is_active?: boolean | null
}

export function portfoyOzetiDerle(musteriler: readonly MusteriSatiri[]): PortfoyOzeti {
  const aktif = musteriler.filter((m) => m.is_active !== false).length
  const turSayac = new Map<string, number>()
  const faaliyetSayac = new Map<string, number>()
  for (const m of musteriler) {
    const turKod = String(m.sirket_turu || '').toLocaleLowerCase('tr-TR')
    const turEtiket = SIRKET_TUR_ETIKETI[turKod] || (turKod ? turKod : 'Belirtilmemiş')
    turSayac.set(turEtiket, (turSayac.get(turEtiket) ?? 0) + 1)
    const tip = isletmeTipiCoz(m.faaliyet_alani)
    const tipEtiket = ISLETME_TIPI_ETIKETI[tip] || tip
    faaliyetSayac.set(tipEtiket, (faaliyetSayac.get(tipEtiket) ?? 0) + 1)
  }
  return {
    toplam: musteriler.length,
    aktif,
    pasif: musteriler.length - aktif,
    turDagilimi: dagilimSirala(turSayac),
    faaliyetDagilimi: dagilimSirala(faaliyetSayac),
  }
}

export interface BeyanSatiri {
  musteri_id?: string | null
  beyan_turu?: string | null
  son_gun?: string | null
  tamamlandi?: boolean | null
}

/** `donem` = YYYY-MM; `bugun` = YYYY-MM-DD (TRT). */
export function beyanDurumDerle(beyanlar: readonly BeyanSatiri[], donem: string, bugun: string): BeyanDurumOzeti {
  const donemBeyan = beyanlar.filter((b) => String(b.son_gun || '').slice(0, 7) === donem)
  const gecikmisMi = (b: BeyanSatiri) => !b.tamamlandi && String(b.son_gun || '').slice(0, 10) < bugun

  const tamamlandi = donemBeyan.filter((b) => b.tamamlandi).length
  const geciken = donemBeyan.filter(gecikmisMi).length
  const bekleyen = donemBeyan.length - tamamlandi - geciken

  const turMap = new Map<string, BeyanTurOzet>()
  for (const b of donemBeyan) {
    const tur = String(b.beyan_turu || 'Diğer')
    const k = turMap.get(tur) ?? { tur, toplam: 0, tamamlandi: 0, bekleyen: 0, geciken: 0 }
    k.toplam++
    if (b.tamamlandi) k.tamamlandi++
    else if (gecikmisMi(b)) k.geciken++
    else k.bekleyen++
    turMap.set(tur, k)
  }

  const bugunMs = Date.parse(bugun)
  const yaklasan = beyanlar.filter((b) => {
    if (b.tamamlandi) return false
    const t = Date.parse(String(b.son_gun || ''))
    return Number.isFinite(t) && t >= bugunMs && t - bugunMs <= 45 * 86_400_000
  }).length

  return {
    donem, toplam: donemBeyan.length, tamamlandi, bekleyen, geciken, yaklasan,
    turBazli: [...turMap.values()].sort((a, b) => b.toplam - a.toplam || a.tur.localeCompare(b.tur, 'tr')),
  }
}

export interface GorevSatiri {
  durum: string
  tur?: string | null
}

const GOREV_TUR_ETIKETI: Record<string, string> = {
  ara: 'Mükellefi ara', portal_link_gonder: 'Portal linki', belge_topla: 'Belge topla',
  z_raporu: 'Z raporu', fis: 'Fiş', ekstre: 'Ekstre', mutabakat: 'Mutabakat', genel: 'Genel',
}

export function gorevOzetiDerle(gorevler: readonly GorevSatiri[]): GorevOzeti {
  let acik = 0, geciken = 0, tamamlanan = 0, iptal = 0
  const turSayac = new Map<string, number>()
  for (const g of gorevler) {
    if (g.durum === 'gecikti') geciken++
    else if (g.durum === 'bekliyor') acik++
    else if (g.durum === 'yapildi') tamamlanan++
    else if (g.durum === 'iptal') iptal++
    if (g.durum === 'bekliyor' || g.durum === 'gecikti') {
      const et = GOREV_TUR_ETIKETI[String(g.tur || 'genel')] || String(g.tur || 'Genel')
      turSayac.set(et, (turSayac.get(et) ?? 0) + 1)
    }
  }
  return { acik, geciken, tamamlanan, iptal, turBazli: dagilimSirala(turSayac) }
}

/** Cari vs. önceki dönem finansal karşılaştırma (yalnız finansal erişimli roller için çağrılır). */
export function karsilastirmaDerle(cari: KdvOzet, onceki: KdvOzet): KarsilastirmaKalem[] {
  const alanlar: [string, keyof KdvOzet][] = [
    ['Toplam satış', 'satisToplami'],
    ['Toplam gider', 'giderToplami'],
    ['KDV tahsilat', 'kdvTahsilat'],
    ['KDV indirilen', 'kdvIndirilen'],
    ['Net KDV', 'netKdv'],
  ]
  return alanlar.map(([etiket, alan]) => {
    const c = Number(cari[alan] || 0)
    const o = Number(onceki[alan] || 0)
    const delta = Math.round((c - o) * 100) / 100
    return { etiket, cari: c, onceki: o, delta, yuzde: o !== 0 ? Math.round((delta / Math.abs(o)) * 1000) / 10 : null }
  })
}

export interface MasakTxnSatiri {
  musteri_id?: string | null
  tutar?: number | string | null
  belge_turu?: string | null
  tarih?: string | null
}

/**
 * MASAK gözetim listesi: 30.000 TL ve üzeri TEK işlemler (müşavirin gözden geçirmesi için). Yalnızca
 * eşik üstü işlemleri işaretler; bildirim MASAK portalından manuel yapılır (5549 s.K.). Uydurma yok —
 * doğrudan normalized_transactions tutarlarından gelir. Yapı tespiti (bölme/structuring) için nakit
 * etiketi gerekir; o veri modelde olmadığından burada yalnızca eşik gözetimi yapılır.
 */
export function masakIzlemeDerle(
  txns: readonly MasakTxnSatiri[],
  adOf: Map<string, string>,
  sinir = MASAK_NAKIT_SINIRI,
  limit = 50,
): MasakIzlemeKalem[] {
  return txns
    .filter((t) => Number(t.tutar || 0) >= sinir)
    .map((t) => ({
      musteriId: String(t.musteri_id || ''),
      musteriAd: adOf.get(String(t.musteri_id || '')) || 'Bilinmeyen mükellef',
      tutar: Math.round(Number(t.tutar || 0) * 100) / 100,
      belgeTuru: String(t.belge_turu || 'diğer'),
      tarih: String(t.tarih || '').slice(0, 10),
    }))
    .sort((a, b) => b.tutar - a.tutar)
    .slice(0, limit)
}
