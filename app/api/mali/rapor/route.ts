/**
 * MALI-RAPOR-01 — GET /api/mali/rapor?donem=YYYY-MM[&musteriId=]. Raporlar bölümünün tek READ-ONLY
 * toplayıcı uç noktası. Mevcut mali motorları (kdvOzet, eksikBelge, gorevleriListele, beyan takvimi)
 * yeniden kullanır; hiçbir rakam uydurmaz, hiçbir şey yazmaz. Her sorgu müşavir izolasyonludur
 * (.eq('musavir_id')) ve personel rolü + mükellef kapsamıyla sınırlanır.
 *
 * Rol bazlı kapsam: finansal bölümler (KDV özeti, dönem karşılaştırma, bordro/SGK gideri) yalnız
 * muhasebe.oku yetkisi olan rollere; MASAK izleme yalnız müşavire açıktır. Operasyonel bölümler
 * (portföy, beyan durumu, görev, onay, eksik belge) musteri.liste olan her role açıktır.
 *
 * Rota yetki sınıfı: lib/mali/personel/yetki.ts → K('/api/mali/rapor', 'musteri.liste', null).
 * Türkiye'ye özel (ülke yapılarında yok).
 */
import { NextRequest, NextResponse } from 'next/server'
import { servisSupabase, maliEkipKullanici, musteriKapsamindaMi, musteriSahibiMi } from '@/lib/mali/musteri-dosyasi/sunucu'
import { maliIzinVarMi } from '@/lib/mali/personel/yetki'
import { eksikBelgeBul, isletmeTipiCoz, type BelgeTuru } from '@/lib/mali/muhasebe/eksikBelge'
import { gorevleriListele } from '@/lib/mali/gorev/sunucu'
import { kdvOzetHesapla, oncekiDonem } from '@/lib/mali/muhasebe/kdvOzet'
import {
  portfoyOzetiDerle, beyanDurumDerle, gorevOzetiDerle, karsilastirmaDerle, masakIzlemeDerle,
  MASAK_NAKIT_SINIRI, type MusteriSatiri,
} from '@/lib/mali/rapor/derle'
import type { EksikBelgeKalem, RaporModel } from '@/lib/mali/rapor/tipler'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const sb = servisSupabase()
  const ekip = await maliEkipKullanici(req, sb)
  if (!ekip) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })

  const bugun = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' })
  const donem = (req.nextUrl.searchParams.get('donem') || bugun.slice(0, 7)).slice(0, 7)
  const istenenMusteri = req.nextUrl.searchParams.get('musteriId')
  const finansal = maliIzinVarMi(ekip.rol, 'muhasebe.oku')
  const masak = ekip.rol === 'musavir'

  // Tek mükellef filtresi: sahiplik + kapsam doğrula (yabancı id = 404 değil, görünmez).
  let musteriId: string | null = null
  if (istenenMusteri) {
    const sahip = await musteriSahibiMi(sb, ekip.musavirId, istenenMusteri)
    if (sahip && musteriKapsamindaMi(ekip, istenenMusteri)) musteriId = istenenMusteri
  }

  // Mükellef listesi (role göre kapsamlı).
  const { data: musteriRows } = await sb.from('mali_musteriler')
    .select('id, sirket_adi, yetkili_kisi, sirket_turu, faaliyet_alani, is_active')
    .eq('musavir_id', ekip.musavirId)
  let musteriler = ((musteriRows || []) as MusteriSatiri[]).filter((m) => musteriKapsamindaMi(ekip, String(m.id)))
  if (musteriId) musteriler = musteriler.filter((m) => String(m.id) === musteriId)

  const adOf = new Map<string, string>()
  const faaliyetOf = new Map<string, string>()
  for (const m of musteriler) {
    adOf.set(String(m.id), String(m.sirket_adi || m.yetkili_kisi || 'Mükellef'))
    faaliyetOf.set(String(m.id), String(m.faaliyet_alani || ''))
  }
  const izinliIdler = new Set(musteriler.map((m) => String(m.id)))

  const portfoy = portfoyOzetiDerle(musteriler)

  // Beyan durumu (per-mükellef), gelecek 45 güne kadar + seçili dönem.
  let beyanQ = sb.from('mali_beyan_takvimi')
    .select('musteri_id, beyan_turu, son_gun, tamamlandi')
    .eq('musavir_id', ekip.musavirId)
  if (musteriId) beyanQ = beyanQ.eq('musteri_id', musteriId)
  const { data: beyanRows } = await beyanQ
  const beyanlar = (beyanRows || []).filter((b) => izinliIdler.has(String(b.musteri_id)))
  const beyan = beyanDurumDerle(beyanlar, donem, bugun)

  // Görev (rol + kapsam gorevleriListele içinde uygulanır); hepsi=true → durum sayıları.
  const gorevRows = await gorevleriListele(sb, ekip, { musteriId, hepsi: true })
  const gorev = gorevOzetiDerle(gorevRows)

  // Onay bekleyen (kapsamlı).
  const { data: onaylar } = await sb.from('mali_onay_kuyrugu')
    .select('id, musteri_id').eq('musavir_id', ekip.musavirId).eq('durum', 'bekliyor').limit(500)
  const onayBekleyen = (onaylar || []).filter((o) => izinliIdler.has(String(o.musteri_id)) && (!musteriId || String(o.musteri_id) === musteriId)).length

  // Eksik belge (seçili dönem, mükellef bazlı).
  const eksikBelge: EksikBelgeKalem[] = []
  for (const [mid, faaliyet] of faaliyetOf) {
    const { data: belgeler } = await sb.from('mali_belgeler')
      .select('belge_turu').eq('musavir_id', ekip.musavirId).eq('musteri_id', mid).eq('donem', donem)
    const gelen = [...new Set((belgeler || []).map((x) => String(x.belge_turu)))] as BelgeTuru[]
    const rapor = eksikBelgeBul(isletmeTipiCoz(faaliyet), gelen, adOf.get(mid) || '')
    if (rapor.eksikler.length) eksikBelge.push({ musteriId: mid, musteriAd: adOf.get(mid) || '', eksikAdlari: rapor.eksikler.map((e) => e.ad) })
  }

  // Finansal (muhasebe.oku) — KDV özeti + dönem karşılaştırma.
  let kdv: RaporModel['kdv'] = null
  let karsilastirma: RaporModel['karsilastirma'] = []
  const onceki = oncekiDonem(donem)
  let masakIzleme: RaporModel['masakIzleme'] = []
  if (finansal) {
    const txnQuery = (d: string) => {
      let q = sb.from('normalized_transactions').select('*').eq('musavir_id', ekip.musavirId).eq('donem', d)
      if (musteriId) q = (q as any).eq('musteri_id', musteriId)
      return q
    }
    const [{ data: cariTxns }, { data: oncekiTxns }] = await Promise.all([txnQuery(donem), txnQuery(onceki)])
    const cariOzet = kdvOzetHesapla(cariTxns ?? [], donem)
    const oncekiOzet = kdvOzetHesapla(oncekiTxns ?? [], onceki)
    kdv = cariOzet
    karsilastirma = karsilastirmaDerle(cariOzet, oncekiOzet)
    if (masak) masakIzleme = masakIzlemeDerle((cariTxns ?? []).filter((t) => izinliIdler.has(String(t.musteri_id))), adOf)
  }

  const model: RaporModel = {
    donem, rol: ekip.rol, erisim: { finansal, masak },
    portfoy, beyan, gorev, onayBekleyen, eksikBelge,
    kdv, karsilastirma, oncekiDonem: onceki,
    masakIzleme, masakSiniri: MASAK_NAKIT_SINIRI,
  }
  return NextResponse.json({ success: true, data: model })
}
