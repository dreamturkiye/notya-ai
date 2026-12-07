/**
 * Notya Mali — MASAK şüpheli DESEN (pattern) tespiti. Area #7 depth.
 *
 * Pure. Sits on top of the per-transaction `masakEngine` (single 30.000 TL threshold) and adds the
 * cross-transaction patterns a human compliance officer looks for: structuring (bölme — several
 * sub-threshold cash movements for the same customer on the same day that together cross the limit)
 * and round-amount clustering. It FLAGS for the müşavir — it never files a MASAK report on its own
 * (reporting is the müşavir's legal act). Dayanak: 5549 sayılı Kanun, MASAK Genel Tebliğleri.
 */
import type { MasakIslem } from '@/lib/mali/masakEngine'

export const NAKIT_SINIRI = 30000
/** How close to the threshold still counts as "yaklaşıyor" for clustering. */
const YAKLASIK_ORAN = 0.8

export type DesenTipi = 'bolme' | 'yuvarlak_kumeleme' | 'tekrarli_nakit'
export type DesenCiddiyet = 'dikkat' | 'yuksek'

export interface MasakDesen {
  tip: DesenTipi
  ciddiyet: DesenCiddiyet
  musteriId: string
  müşteriAdi: string
  gun: string
  toplamTutar: number
  islemSayisi: number
  mesaj: string
  yasalDayanak: string[]
}

function nakitMi(t: MasakIslem): boolean {
  return t.islemTipi === 'nakit_tahsilat' || t.islemTipi === 'nakit_odeme'
}

/**
 * Detect structuring + clustering across a set of transactions. Groups by (customer, day); a group
 * of ≥2 sub-threshold cash movements whose sum ≥ the threshold is flagged as possible bölme.
 */
export function masakDesenBul(islemler: MasakIslem[]): MasakDesen[] {
  const desenler: MasakDesen[] = []
  const gruplar = new Map<string, MasakIslem[]>()
  for (const t of islemler) {
    if (!nakitMi(t)) continue
    const gun = (t.tarih ?? '').slice(0, 10)
    const key = `${t.musteriId}|${gun}`
    gruplar.set(key, [...(gruplar.get(key) ?? []), t])
  }

  for (const [key, grup] of gruplar) {
    const gun = key.split('|')[1]
    const altSinir = grup.filter((t) => t.tutar < NAKIT_SINIRI)
    const toplam = altSinir.reduce((a, t) => a + t.tutar, 0)
    const adSoyad = grup[0].müşteriAdi

    // Structuring: several sub-threshold cash movements that together cross the limit.
    if (altSinir.length >= 2 && toplam >= NAKIT_SINIRI) {
      desenler.push({
        tip: 'bolme', ciddiyet: 'yuksek', musteriId: grup[0].musteriId, müşteriAdi: adSoyad, gun,
        toplamTutar: Math.round(toplam * 100) / 100, islemSayisi: altSinir.length,
        mesaj: `${adSoyad}: aynı gün ${altSinir.length} ayrı nakit işlem, toplam ${toplam.toLocaleString('tr-TR')} TL — bölme (structuring) şüphesi, 30.000 TL sınırı altına yayılmış`,
        yasalDayanak: ['5549 s.K.', 'MASAK Genel Tebliği (şüpheli işlem)'],
      })
    } else if (altSinir.length >= 3 && toplam >= NAKIT_SINIRI * YAKLASIK_ORAN) {
      // Repeated sub-threshold cash, approaching the limit — watch.
      desenler.push({
        tip: 'tekrarli_nakit', ciddiyet: 'dikkat', musteriId: grup[0].musteriId, müşteriAdi: adSoyad, gun,
        toplamTutar: Math.round(toplam * 100) / 100, islemSayisi: altSinir.length,
        mesaj: `${adSoyad}: aynı gün ${altSinir.length} nakit işlem, toplam ${toplam.toLocaleString('tr-TR')} TL — sınıra yaklaşıyor, izlenmeli`,
        yasalDayanak: ['5549 s.K.'],
      })
    }

    // Round-amount clustering: ≥3 identical round amounts (e.g. 9.000, 9.000, 9.000).
    const sayac = new Map<number, number>()
    for (const t of altSinir) if (t.tutar % 1000 === 0) sayac.set(t.tutar, (sayac.get(t.tutar) ?? 0) + 1)
    for (const [tutar, adet] of sayac) {
      if (adet >= 3) {
        desenler.push({
          tip: 'yuvarlak_kumeleme', ciddiyet: 'dikkat', musteriId: grup[0].musteriId, müşteriAdi: adSoyad, gun,
          toplamTutar: tutar * adet, islemSayisi: adet,
          mesaj: `${adSoyad}: aynı gün ${adet} kez ${tutar.toLocaleString('tr-TR')} TL yuvarlak nakit — kümeleme deseni`,
          yasalDayanak: ['5549 s.K.'],
        })
      }
    }
  }

  return desenler
}
