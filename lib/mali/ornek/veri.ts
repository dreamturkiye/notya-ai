/**
 * MALI-ORNEK-01 — PURE, deterministic generator for the Notya Mali "Örnek Müşteri" (sample client).
 *
 * Builds a fully-populated, FICTIONAL mid-size Limited Şirketi (~50 employees, 12 months of data) so a
 * Turkish mali müşavir tester sees rich örnek data on every mali screen (Dosya · Raporlar · Takvim ·
 * Görevler · Belge Arşivi · Mutabakat · Fısıltı). No I/O, no randomness — given a müşavir id (and an
 * optional "today") it returns plain row objects the API route inserts via the service role. Column
 * shapes are the REAL ones read from the migrations (227/228/229/230/237) and the mali engines/routes.
 *
 * HONESTY (honesty rule): every name/VKN/person/address is invented (lookalike, `.example`, clearly-test
 * VKN) and the müşteri is labelled "Örnek" + carries the `notlar` sentinel. Türkiye only.
 */
import { hesaplaBordro } from '@/lib/mali/bordroEngine'
import { ornekMusteriId } from './kimlik'
import {
  ORNEK_SENTINEL, ORNEK_SIRKET_ADI, ORNEK_VKN, ORNEK_VERGI_DAIRESI, ORNEK_YETKILI, ORNEK_TELEFON,
  ORNEK_EMAIL, ORNEK_ADRES, ORNEK_FAALIYET, ORNEK_SIRKET_TURU,
} from './sabitler'

type Row = Record<string, unknown>

export interface OrnekPlan {
  musteriId: string
  musteri: Row
  yetki: Row
  transactions: Row[]
  belgeler: Row[]
  beyanTakvimi: Row[]
  gorevler: Row[]
  onayKuyrugu: Row[]
  workerIsleri: Row[]
  ekstreSatirlari: Row[]
  hesapKoduOgrenme: Row[]
  bordroOzet: BordroOzet
}

export interface BordroOzet {
  calisanSayisi: number
  brutToplam: number
  netToplam: number
  sgkToplam: number
  gelirVergisiStopaj: number
  damgaToplam: number
  isverenMaliyet: number
}

const pad2 = (n: number) => String(n).padStart(2, '0')
const r2 = (n: number) => Math.round(n * 100) / 100
const nowIso = () => new Date().toISOString()

/** ── Fictional 50-employee payroll roster (deterministic) ───────────────────────────── */
const AD = ['Ahmet', 'Mehmet', 'Ayşe', 'Fatma', 'Mustafa', 'Elif', 'Hüseyin', 'Zeynep', 'Ali', 'Emine',
  'Hasan', 'Hatice', 'İbrahim', 'Meryem', 'Osman', 'Esra', 'Yusuf', 'Büşra', 'Murat', 'Derya']
const SOYAD = ['Yılmaz', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Yıldız', 'Aydın', 'Öztürk', 'Arslan', 'Doğan']

export interface OrnekCalisan { ad: string; brutMaas: number; unvan: string }

/** 50 fictional employees: 40 operasyon/ofis, 7 orta kademe, 3 yönetici — deterministic brüt maaş. */
export function ornekCalisanlar(): OrnekCalisan[] {
  const list: OrnekCalisan[] = []
  for (let i = 0; i < 50; i++) {
    const ad = `${AD[i % AD.length]} ${SOYAD[(i * 3) % SOYAD.length]}`
    let brutMaas: number, unvan: string
    if (i < 40) { brutMaas = 40000 + (i % 8) * 2000; unvan = 'Operasyon / ofis personeli' }
    else if (i < 47) { brutMaas = 70000 + (i % 7) * 3000; unvan = 'Uzman / orta kademe' }
    else { brutMaas = 110000 + (i % 3) * 15000; unvan = 'Yönetici' }
    list.push({ ad, brutMaas, unvan })
  }
  return list
}

/** Aggregate the 50-employee monthly payroll via the real bordro engine (SGK/stopaj/damga). */
export function ornekBordroOzet(yil: number): BordroOzet {
  const tarih = `${yil}-06-15`
  let brut = 0, net = 0, sgk = 0, gv = 0, damga = 0, maliyet = 0
  for (const c of ornekCalisanlar()) {
    const b = hesaplaBordro({ brutMaas: c.brutMaas, calisanSayisi: 50, tarih })
    brut += b.brutMaas
    net += b.netMaas
    sgk += b.sgkIsciBrut + b.sgkIsveren + b.issizlikIsci + b.issizlikIsveren
    gv += b.gelirVergisi
    damga += b.damgaVergisi
    maliyet += b.isverenToplamMaliyet
  }
  return {
    calisanSayisi: 50,
    brutToplam: r2(brut), netToplam: r2(net), sgkToplam: r2(sgk),
    gelirVergisiStopaj: r2(gv), damgaToplam: r2(damga), isverenMaliyet: r2(maliyet),
  }
}

/** ── The plan ───────────────────────────────────────────────────────────────────────── */
export function ornekMusteriPlani(musavirId: string, opts: { bugun?: string } = {}): OrnekPlan {
  const bugun = opts.bugun || new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' })
  const [yStr, mStr] = bugun.split('-')
  const yil = Number(yStr) || new Date().getFullYear()
  const curMon = Math.min(12, Math.max(1, Number(mStr) || 12))
  const musteriId = ornekMusteriId(musavirId)
  const reconMonths = [...new Set([Math.max(1, curMon - 1), curMon])]
  const bordroOzet = ornekBordroOzet(yil)

  const transactions: Row[] = []
  const belgeler: Row[] = []
  const hesapKoduOgrenme: Row[] = []

  const txn = (donem: string, tarih: string, islem_turu: string, belge_turu: string, matrah: number,
    oran: number, aciklama: string, firma: string, belgeNo: string,
    extra: Partial<Row> = {}): Row => ({
    musavir_id: musavirId, musteri_id: musteriId, belge_id: null,
    tarih, donem, islem_turu, tutar: r2(matrah), kdv_tutari: r2(matrah * oran / 100),
    kdv_orani: oran, kdv_haric: r2(matrah), aciklama, kaynak: 'ornek', belge_turu,
    firma_adi: firma, belge_no: belgeNo, mutabakat_durumu: 'eslesti', onaylandi: true, ...extra,
  })

  const belge = (donem: string, tarih: string, belge_turu: string, islem_turu: string, toplam: number,
    kdv: number, oran: number, firma: string, belgeNo: string, ozet: string,
    extra: Partial<Row> = {}): Row => ({
    musavir_id: musavirId, musteri_id: musteriId, belge_turu, auto_detected_turu: belge_turu,
    isletme_tipi: 'hizmet', donem, dosya_adi: `ornek_${belge_turu}_${donem}.pdf`, storage_path: null,
    notlar: `${ORNEK_SENTINEL} örnek belge`, kanal: 'ornek',
    analiz_json: { ornek: true, ozet, firmaAdi: firma, toplamTutar: r2(toplam), kdvTutari: r2(kdv), kdvOrani: oran },
    tarih, toplam_tutar: r2(toplam), kdv_tutari: r2(kdv), kdv_haric_tutar: r2(toplam), kdv_orani: oran,
    firma_adi: firma, belge_no: belgeNo, islem_turu, guven_skor: 96, ozet,
    inceleme_bekliyor: false, fis_taslagi: null, fis_durumu: null, ...extra,
  })

  // ── 12 months of monthly aggregate transactions + documents ──
  for (let m = 1; m <= curMon; m++) {
    const donem = `${yil}-${pad2(m)}`
    const t15 = `${donem}-15`
    const f = 1 + ((m * 7) % 5) / 10 // 1.0 .. 1.4 deterministic seasonality

    // Satış (multiple KDV rates: %20 / %10 / %1)
    transactions.push(
      txn(donem, t15, 'satis', 'efatura', 420000 * f, 20, 'Yurt içi taşıma/lojistik hizmeti (örnek)', ORNEK_SIRKET_ADI, `EA-${yil}${pad2(m)}-0001`),
      txn(donem, t15, 'satis', 'efatura', 95000 * f, 10, 'Depolama/elleçleme hizmeti (örnek)', ORNEK_SIRKET_ADI, `EA-${yil}${pad2(m)}-0002`),
      txn(donem, t15, 'satis', 'efatura', 38000 * f, 1, 'Temel gıda ürünü yeniden satışı (örnek)', ORNEK_SIRKET_ADI, `EA-${yil}${pad2(m)}-0003`),
    )
    // Gider (KDV indirilecek)
    transactions.push(
      txn(donem, `${donem}-08`, 'gider', 'kagit_fatura', 180000 * f, 20, 'Akaryakıt gideri (örnek)', 'Örnek Akaryakıt Dağıtım A.Ş.', `AKR-${pad2(m)}`),
      txn(donem, `${donem}-10`, 'gider', 'efatura', 60000 * f, 20, 'Araç bakım/yedek parça (örnek)', 'Örnek Oto Servis Ltd. Şti.', `BKM-${pad2(m)}`),
      txn(donem, `${donem}-12`, 'gider', 'kagit_fatura', 12000 * f, 10, 'Ofis/kırtasiye gideri (örnek)', 'Örnek Ofis Tedarik', `OFS-${pad2(m)}`),
    )
    // Kira (stopaj — muhtasar)
    transactions.push(
      txn(donem, `${donem}-05`, 'kira', 'kira', 55000, 20, 'İşyeri kira gideri (örnek, stopaj)', 'Örnek Gayrimenkul Yönetim', `KIRA-${pad2(m)}`),
    )
    // Bordro (SGK/stopaj gideri — işveren maliyeti)
    transactions.push(
      txn(donem, `${donem}-28`, 'bordro', 'puantaj', bordroOzet.isverenMaliyet, 0, `Aylık bordro / işveren maliyeti — ${bordroOzet.calisanSayisi} personel (örnek)`, ORNEK_SIRKET_ADI, `BORD-${pad2(m)}`, { kdv_tutari: 0, kdv_orani: 0, kdv_haric: null }),
    )
    // MASAK örneği: nakit tahsilat ≥ 30.000 TL (Mart ve Eylül)
    if (m === 3 || m === 9) {
      transactions.push(
        txn(donem, `${donem}-20`, 'satis', 'kagit_fatura', 46500, 20, 'Nakit tahsilat (örnek) — MASAK 30.000 TL eşiği üzeri', 'Örnek Perakende Müşteri', `NAKIT-${pad2(m)}`),
      )
    }

    // Documents (Belge Arşivi)
    const satisToplam = r2((420000 + 95000 + 38000) * f)
    const satisKdv = r2((420000 * 0.2 + 95000 * 0.1 + 38000 * 0.01) * f)
    belgeler.push(
      belge(donem, t15, 'efatura', 'satis', satisToplam, satisKdv, 20, ORNEK_SIRKET_ADI, `EA-${yil}${pad2(m)}-0001`, 'Aylık satış/hizmet e-Fatura & e-Arşiv özeti (örnek)'),
      belge(donem, `${donem}-08`, 'efatura', 'gider', r2(60000 * f), r2(60000 * f * 0.2), 20, 'Örnek Oto Servis Ltd. Şti.', `BKM-${pad2(m)}`, 'Tedarikçi alış e-Faturası (örnek)', { fis_taslagi: { hesapKodu: '770.05', aciklama: 'Araç bakım gideri', tutar: r2(60000 * f) }, fis_durumu: 'onaylandi' }),
      belge(donem, `${donem}-10`, 'kagit_fatura', 'gider', r2(180000 * f), r2(180000 * f * 0.2), 20, 'Örnek Akaryakıt Dağıtım A.Ş.', `AKR-${pad2(m)}`, 'Akaryakıt gider faturası (örnek)', { fis_taslagi: { hesapKodu: '770.01', aciklama: 'Akaryakıt gideri', tutar: r2(180000 * f) }, fis_durumu: 'taslak' }),
      belge(donem, `${donem}-18`, 'banka', 'diger', 0, 0, 0, 'Örnek Bank A.Ş.', `EKS-${pad2(m)}`, 'Aylık banka/POS ekstresi (örnek)'),
      belge(donem, `${donem}-05`, 'kira', 'kira', 55000, 11000, 20, 'Örnek Gayrimenkul Yönetim', `KIRA-${pad2(m)}`, 'İşyeri kira makbuzu (örnek, stopajlı)'),
    )
    // Düşük güven örneği (inceleme bekliyor) — Temmuz kağıt faturası
    if (m === 7) {
      belgeler.push(belge(donem, `${donem}-22`, 'kagit_fatura', 'gider', r2(8400), r2(1400), 20, 'Örnek Lokanta', `MSR-${pad2(m)}`, 'Okunurluğu düşük masraf fişi (örnek) — inceleme bekliyor', { guven_skor: 52, inceleme_bekliyor: true }))
    }
    // Puantaj/bordro belgesi — her ay (CARİ ay HARİÇ → eksik belge senaryosu)
    if (m !== curMon) {
      belgeler.push(belge(donem, `${donem}-28`, 'puantaj', 'bordro', bordroOzet.brutToplam, 0, 0, ORNEK_SIRKET_ADI, `PNT-${pad2(m)}`,
        `Personel puantajı & bordro — ${bordroOzet.calisanSayisi} çalışan (örnek)`, {
          analiz_json: {
            ornek: true, ozet: 'Aylık bordro icmali (örnek)', calisanSayisi: bordroOzet.calisanSayisi,
            brutToplam: bordroOzet.brutToplam, netToplam: bordroOzet.netToplam, sgkToplam: bordroOzet.sgkToplam,
            gelirVergisiStopaj: bordroOzet.gelirVergisiStopaj, damgaToplam: bordroOzet.damgaToplam,
            isverenMaliyet: bordroOzet.isverenMaliyet,
            calisanlar: ornekCalisanlar().slice(0, 10).map((c) => ({ ad: c.ad, unvan: c.unvan, brutMaas: c.brutMaas })),
          },
        }))
    }
  }

  // ── Reconciliation detail (recent 2 months): daily Z raporu vs banka ──
  for (const m of reconMonths) {
    const donem = `${yil}-${pad2(m)}`
    const gunler = [2, 5, 8, 12, 15, 18, 22, 25]
    gunler.forEach((d, idx) => {
      const tarih = `${donem}-${pad2(d)}`
      const zMatrah = 15000 + ((d * 137) % 9000) // 15.000 .. ~24.000
      const zTxn = () => transactions.push(txn(donem, tarih, 'satis', 'z_raporu', zMatrah, 20, `Günlük Z raporu (örnek) — ${tarih}`, ORNEK_SIRKET_ADI, `Z-${pad2(m)}${pad2(d)}`, { mutabakat_durumu: 'bekliyor' }))
      const brutZ = r2(zMatrah * 1.2)
      const bankaTxn = (tutar: number) => transactions.push(txn(donem, tarih, 'diger', 'banka', tutar, 0, `POS/banka tahsilatı (örnek) — ${tarih}`, 'Örnek Bank A.Ş.', `POS-${pad2(m)}${pad2(d)}`, { kdv_tutari: 0, kdv_orani: 0, kdv_haric: null, mutabakat_durumu: 'bekliyor', onaylandi: false }))
      if (idx <= 4) { zTxn(); bankaTxn(brutZ) }                 // eşleşme
      else if (idx === 5) { zTxn(); bankaTxn(r2(brutZ + 850)) } // uyumsuzluk (fark 850)
      else if (idx === 6) { zTxn() }                            // banka eksik
      else { bankaTxn(r2(brutZ)) }                              // z raporu eksik
    })
  }

  // ── Beyan takvimi (KDV1, Muhtasar, SGK aylık; Geçici x4; Kurumlar) with mixed statuses ──
  const beyanTakvimi: Row[] = []
  const beyan = (beyan_turu: string, son_gun: string, tamamlandi: boolean, aciklama: string, kanun: string): Row => ({
    musavir_id: musavirId, musteri_id: musteriId, beyan_turu, son_gun, tamamlandi, aciklama, kanun_dayanagi: kanun,
  })
  const sonGunGecti = (iso: string) => iso < bugun
  const sonrakiAy = (m: number, gun: number): string => {
    const nm = m === 12 ? 1 : m + 1
    const ny = m === 12 ? yil + 1 : yil
    return `${ny}-${pad2(nm)}-${pad2(gun)}`
  }
  for (let m = 1; m <= curMon; m++) {
    const kdvGun = sonrakiAy(m, 26)
    // KDV: geçmiş→Gönderildi; Ekim'i kasıtlı GECİKMİŞ bırak; gelecek→bekleyen/yaklaşan
    const kdvTam = m === 10 ? false : sonGunGecti(kdvGun)
    beyanTakvimi.push(beyan('KDV Beyannamesi', kdvGun, kdvTam, `${yil}-${pad2(m)} dönemi — her ayın 26'sı`, 'KDV K. Md. 41'))
    beyanTakvimi.push(beyan('Muhtasar ve Prim Hizmet Beyannamesi', kdvGun, sonGunGecti(kdvGun), `${yil}-${pad2(m)} dönemi — çalışan var`, 'GVK Md. 98'))
    beyanTakvimi.push(beyan('SGK Aylık Prim ve Hizmet Belgesi', sonrakiAy(m, 23), sonGunGecti(sonrakiAy(m, 23)), `${yil}-${pad2(m)} dönemi SGK primi`, 'SGK K. Md. 86'))
  }
  // KDV2 tevkifat (cari dönem — yaklaşan)
  beyanTakvimi.push(beyan('KDV2 (Tevkifat) Beyannamesi', sonrakiAy(curMon, 26), false, 'Tevkifatlı işlemler (örnek)', 'KDV K. Md. 9'))
  // Geçici (Kurumlar) vergi — 4 dönem
  beyanTakvimi.push(
    beyan('Kurum Geçici Vergi 1. Dönem', `${yil}-05-17`, sonGunGecti(`${yil}-05-17`), 'Ocak-Mart', 'KVK Md. 32'),
    beyan('Kurum Geçici Vergi 2. Dönem', `${yil}-08-17`, sonGunGecti(`${yil}-08-17`), 'Nisan-Haziran', 'KVK Md. 32'),
    beyan('Kurum Geçici Vergi 3. Dönem', `${yil}-11-17`, sonGunGecti(`${yil}-11-17`), 'Temmuz-Eylül', 'KVK Md. 32'),
    beyan('Kurum Geçici Vergi 4. Dönem', `${yil + 1}-02-17`, false, 'Ekim-Aralık (yaklaşan)', 'KVK Md. 32'),
  )
  // Kurumlar Vergisi yıllık beyannamesi (önceki yıl, verildi)
  beyanTakvimi.push(beyan('Kurumlar Vergisi Beyannamesi', `${yil}-04-30`, true, `${yil - 1} hesap dönemi — Nisan sonu`, 'KVK Md. 14'))

  // ── Görevler (açık/gecikmiş/tamamlanan) ──
  const gorev = (tur: string, baslik: string, durum: string, oncelik: number, son_tarih: string | null, kaynak: string, taslak_mesaj: string | null, tamamlandi_at: string | null = null): Row => ({
    musavir_id: musavirId, musteri_id: musteriId, tur, baslik, aciklama: `${ORNEK_SENTINEL} ${baslik}`,
    atanan_personel_id: null, kaynak, oncelik, durum, son_tarih, taslak_mesaj, otomatik_anahtar: null, tamamlandi_at,
  })
  const gorevler: Row[] = [
    gorev('z_raporu', `${pad2(curMon)}. ay Z raporlarını iste`, 'bekliyor', 30, `${yil}-${pad2(curMon)}-28`, 'derya', 'Merhaba, bu ayın günlük Z raporlarını portaldan iletebilir misiniz? Teşekkürler. — Uzman Derya Yılmaz'),
    gorev('belge_topla', 'Personel puantajını topla (cari ay)', 'gecikti', 20, `${yil}-${pad2(curMon)}-05`, 'manual', null),
    gorev('mutabakat', 'Önceki ay banka mutabakatını tamamla', 'bekliyor', 40, `${yil}-${pad2(curMon)}-20`, 'manual', null),
    gorev('ara', 'Mükellefi ara — eksik alış faturası', 'yapildi', 50, `${yil}-${pad2(Math.max(1, curMon - 1))}-15`, 'derya', null, nowIso()),
  ]

  // ── Onay kuyruğu (taslak fiş / fark) ──
  const onayKuyrugu: Row[] = [
    { musavir_id: musavirId, musteri_id: musteriId, tur: 'taslak_fis', ozet: 'Akaryakıt gider fişi taslağı (770.01) — onay bekliyor', taslak: { hesapKodu: '770.01', aciklama: 'Akaryakıt gideri', tutar: r2(180000 * 1.2), kdv: r2(180000 * 1.2 * 0.2) }, durum: 'bekliyor' },
    { musavir_id: musavirId, musteri_id: musteriId, tur: 'fark', ozet: 'Z raporu / banka farkı 850 TL — inceleme gerekli', taslak: { fark: 850, tarih: `${yil}-${pad2(curMon)}-18` }, durum: 'bekliyor' },
  ]

  // ── Worker işi (müdahale gerekli → Fısıltı sinyali) ──
  const workerIsleri: Row[] = [
    { musavir_id: musavirId, musteri_id: musteriId, tur: 'banka_karsilastir', oncelik: 40, durum: 'mudahale_gerekli', tetik: 'scheduled', params: { donem: `${yil}-${pad2(curMon)}` }, sonuc_ozet: null, hata: 'Örnek: banka ekstresi biçimi tanınamadı (demo veri)', idempotency_key: `ornek-${musteriId}-banka-1` },
  ]

  // ── Banka ekstre satırları (cari ay) ──
  const ekstreSatirlari: Row[] = []
  {
    const donem = `${yil}-${pad2(curMon)}`
    let bakiye = 1_250_000_00 // kuruş
    for (let i = 1; i <= 24; i++) {
      const gun = Math.min(28, i + 1)
      const gelen = i % 3 === 0
      const tutarKurus = (gelen ? 1 : -1) * ((35000 + ((i * 2113) % 90000)) * 100)
      bakiye += tutarKurus
      ekstreSatirlari.push({
        musavir_id: musavirId, musteri_id: musteriId, donem, banka: 'Örnek Bank A.Ş.',
        line_key: `ornek-${musteriId}-${donem}-${pad2(i)}`, tarih: `${donem}-${pad2(gun)}`,
        aciklama: gelen ? 'Gelen havale / POS tahsilatı (örnek)' : 'Giden ödeme / masraf (örnek)',
        tutar_kurus: tutarKurus, bakiye_kurus: bakiye, referans: `REF-${pad2(curMon)}${pad2(i)}`,
        dosya_ozeti: `${ORNEK_SENTINEL} örnek ekstre`,
      })
    }
  }

  // ── Hesap kodu öğrenme (onaylanmış firma → hesap kodu geçmişi) ──
  const hko = (firma: string, kod: string): Row => ({ musavir_id: musavirId, musteri_id: musteriId, firma_adi: firma, hesap_kodu: kod })
  hesapKoduOgrenme.push(
    hko('Örnek Akaryakıt Dağıtım A.Ş.', '770.01'),
    hko('Örnek Oto Servis Ltd. Şti.', '770.05'),
    hko('Örnek Ofis Tedarik', '770.10'),
    hko('Örnek Gayrimenkul Yönetim', '770.20'),
    hko('Örnek Telekom', '770.30'),
  )

  // ── Müşteri (mali_musteriler) + KVKK yetki ──
  const musteri: Row = {
    id: musteriId, musavir_id: musavirId, sirket_adi: ORNEK_SIRKET_ADI, vergi_no: ORNEK_VKN,
    yetkili_kisi: ORNEK_YETKILI, telefon: ORNEK_TELEFON, email: ORNEK_EMAIL, faaliyet_alani: ORNEK_FAALIYET,
    sirket_turu: ORNEK_SIRKET_TURU, is_active: true,
    notlar: `${ORNEK_SENTINEL} Beta tanıtımı için otomatik oluşturulmuş örnek mükellef. Tamamı kurgusaldır — gerçek bir şirket/VKN değildir. VD: ${ORNEK_VERGI_DAIRESI}. Adres: ${ORNEK_ADRES}. ~50 çalışan, 12 aylık örnek veri. "Örnek müşteriyi kaldır" ile tüm örnek kayıtlar temizlenir.`,
    muhasebe_sistemi: 'luca', baglanti_tipi: 'web', son_baglanti_durumu: 'bagli',
    son_baglanti_at: nowIso(), son_basarili_islem_at: nowIso(),
  }
  const yetki: Row = {
    musavir_id: musavirId, musteri_id: musteriId,
    onam_metni: `${ORNEK_SENTINEL} Mükellef, muhasebe otomasyonu kapsamında belge çekme, Z raporu, banka karşılaştırma ve taslak fiş hazırlama işlemlerine (örnek KVKK onamı) izin vermiştir.`,
    onam_surumu: 'v1', yetki_veren: ORNEK_YETKILI, kapsam: ['fatura_cek', 'z_raporu', 'banka_karsilastir', 'taslak_yaz'],
    gecerli_baslangic: nowIso(), gecerli_bitis: null, aktif: true,
  }

  return {
    musteriId, musteri, yetki, transactions, belgeler, beyanTakvimi, gorevler, onayKuyrugu,
    workerIsleri, ekstreSatirlari, hesapKoduOgrenme, bordroOzet,
  }
}

/** Per-table insert order (also the reverse-delete order) + the removal column scoping. */
export const ORNEK_COCUK_TABLOLAR = [
  'normalized_transactions', 'mali_belgeler', 'mali_beyan_takvimi', 'mali_gorevler', 'mali_onay_kuyrugu',
  'mali_worker_isleri', 'mali_is_sonuclari', 'mali_islem_log', 'mali_ekstre_satirlari',
  'mali_hesap_kodu_ogrenme', 'mali_musteri_yetki', 'mali_musteri_kimlik',
] as const
