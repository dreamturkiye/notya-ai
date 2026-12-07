/**
 * MALI-RAPOR-01 — KDV / dönem finansal özet hesabı (saf).
 *
 * normalized_transactions satırlarının toplanmasını /api/mali/kdv-ozet rotasının içinden buraya
 * taşır; hem o rota hem de /api/mali/rapor aynı tek hesabı kullanır (çift kod yok). Saf: hiçbir I/O
 * yok, yalnızca verilen işlem satırları üzerinden toplar. Sayılar iki ondalığa yuvarlanır. Değerler
 * REELDİR — satış/gider/KDV/stopaj yalnızca gelen satırlardan hesaplanır, hiçbir rakam uydurulmaz.
 *
 * Türkiye'ye özel mali dikey (ülke yapılarında yoktur).
 */

export interface KdvIslemSatiri {
  islem_turu?: string | null
  tutar?: number | string | null
  kdv_tutari?: number | string | null
  belge_turu?: string | null
  mutabakat_durumu?: string | null
  onaylandi?: boolean | null
}

export interface KdvOzet {
  donem: string
  satisToplami: number
  giderToplami: number
  bordroToplami: number
  kdvTahsilat: number
  kdvIndirilen: number
  netKdv: number
  stopajToplami: number
  toplamIslem: number
  incelemeGereken: number
  belgeTuruOzet: Record<string, { sayi: number; tutar: number }>
  uyarilar: string[]
  tavsiye: string
  /** Bu dönem için hiç işlem satırı yoksa true (boş durum, honest empty). */
  bosMu: boolean
}

const STOPAJ_KIRA_ORANI = 0.2

function yuvarla(n: number): number {
  return Math.round(n * 100) / 100
}

function say(v: unknown): number {
  const n = Number(v ?? 0)
  return Number.isFinite(n) ? n : 0
}

/** Verilen döneme ait normalized_transactions satırlarından finansal özeti çıkarır. */
export function kdvOzetHesapla(txns: readonly KdvIslemSatiri[], donem: string): KdvOzet {
  if (!txns.length) {
    return {
      donem,
      satisToplami: 0, giderToplami: 0, bordroToplami: 0,
      kdvTahsilat: 0, kdvIndirilen: 0, netKdv: 0, stopajToplami: 0,
      toplamIslem: 0, incelemeGereken: 0, belgeTuruOzet: {},
      uyarilar: [], tavsiye: 'Bu dönem için işlem bulunamadı.', bosMu: true,
    }
  }

  const topla = (arr: readonly KdvIslemSatiri[], alan: keyof KdvIslemSatiri) =>
    arr.reduce((a, t) => a + say(t[alan]), 0)

  const satis = txns.filter((t) => t.islem_turu === 'satis')
  const gider = txns.filter((t) => t.islem_turu === 'gider')
  const bordro = txns.filter((t) => t.islem_turu === 'bordro')
  const kira = txns.filter((t) => t.islem_turu === 'kira')

  const satisToplami = topla(satis, 'tutar')
  const giderToplami = topla(gider, 'tutar') + topla(kira, 'tutar')
  const bordroToplami = topla(bordro, 'tutar')
  const kdvTahsilat = topla(satis, 'kdv_tutari')
  const kdvIndirilen = topla(gider, 'kdv_tutari') + topla(kira, 'kdv_tutari')
  const netKdv = yuvarla(kdvTahsilat - kdvIndirilen)
  const stopajToplami = topla(kira, 'tutar') * STOPAJ_KIRA_ORANI

  const incelemeGereken = txns.filter((t) => t.mutabakat_durumu === 'bekliyor' || !t.onaylandi).length

  const uyarilar: string[] = []
  if (netKdv > 0) uyarilar.push(`KDV-1 beyannamesi: ${netKdv.toLocaleString('tr-TR')} TL ödeme çıkacak`)
  if (stopajToplami > 0) uyarilar.push(`Stopaj: ${yuvarla(stopajToplami).toLocaleString('tr-TR')} TL (kira muhtasarı)`)
  if (incelemeGereken > 0) uyarilar.push(`${incelemeGereken} belge henüz onaylanmadı — beyan öncesi kontrol edin`)

  const belgeTuruOzet: Record<string, { sayi: number; tutar: number }> = {}
  for (const t of txns) {
    const tur = t.belge_turu || 'diger'
    if (!belgeTuruOzet[tur]) belgeTuruOzet[tur] = { sayi: 0, tutar: 0 }
    belgeTuruOzet[tur].sayi++
    belgeTuruOzet[tur].tutar += say(t.tutar)
  }
  for (const k of Object.keys(belgeTuruOzet)) belgeTuruOzet[k].tutar = yuvarla(belgeTuruOzet[k].tutar)

  return {
    donem,
    satisToplami: yuvarla(satisToplami),
    giderToplami: yuvarla(giderToplami),
    bordroToplami: yuvarla(bordroToplami),
    kdvTahsilat: yuvarla(kdvTahsilat),
    kdvIndirilen: yuvarla(kdvIndirilen),
    netKdv,
    stopajToplami: yuvarla(stopajToplami),
    toplamIslem: txns.length,
    incelemeGereken,
    belgeTuruOzet,
    uyarilar,
    tavsiye: uyarilar.length === 0
      ? 'Tüm belgeler onaylandı. Beyan hazırlanabilir.'
      : 'Belirtilen konular giderilince beyan hazırlanabilir.',
    bosMu: false,
  }
}

/** Bir önceki dönemi (YYYY-MM) döndürür. */
export function oncekiDonem(donem: string): string {
  const [y, m] = donem.split('-').map(Number)
  if (!y || !m) return donem
  const d = new Date(Date.UTC(y, m - 1, 1))
  d.setUTCMonth(d.getUTCMonth() - 1)
  return d.toISOString().slice(0, 7)
}
