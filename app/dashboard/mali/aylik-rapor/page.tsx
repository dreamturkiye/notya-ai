'use client'
export const dynamic = 'force-dynamic'

/**
 * MALI-RAPOR-01 — Raporlar. Bir Türk mali müşavirinin (SMMM/YMM) her gün ihtiyaç duyduğu kapsamlı,
 * vazgeçilmez rapor bölümü. Tek READ-ONLY toplayıcı uç nokta /api/mali/rapor'dan beslenir; tüm sayılar
 * REELDİR (portföy, beyan takvimi, KDV/finansal, görev, onay, eksik belge, MASAK eşik izleme) —
 * hiçbir rakam uydurulmaz. Rol bazlı: sekreter finansal rakamları görmez; MASAK yalnız müşavire açıktır.
 *
 * Tasarım: paylaşılan mali kabuk (MaliChrome/KonsolUI, krem/çam) içinde — kabuk fork YOK. Renkli KPI
 * kartları, erişilebilir SVG grafikler (components/mali/rapor/Grafikler), bölümlü yerleşim, filtreler
 * (dönem + mükellef), onurlu boş durumlar. Mobil uyumlu. Türkiye'ye özel (ülke yapılarında yok).
 */
import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import { KonsolBaslik, KonsolBolum, KonsolKart, CHROME_RENK } from '@/components/doktor/konsol/KonsolUI'
import { Halka, YatayCubuk, RaporKpi, KarsilastirmaCubuk, DURUM_RENK, RAPOR_PALET, tl, tlKurus } from '@/components/mali/rapor/Grafikler'
import type { RaporModel } from '@/lib/mali/rapor/tipler'
import { raporCsv, raporYazdirHtml } from '@/lib/mali/rapor/disaAktar'

type Musteri = { id: string; sirket_adi?: string | null; yetkili_kisi?: string | null }

const AY_ADLARI = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
function donemEtiketi(d: string): string {
  const [y, m] = d.split('-').map(Number)
  return m ? `${AY_ADLARI[m - 1]} ${y}` : d
}

export default function RaporlarPage() {
  const router = useRouter()
  const [token, setToken] = useState<string | null>(null)
  const [model, setModel] = useState<RaporModel | null>(null)
  const [musteriler, setMusteriler] = useState<Musteri[]>([])
  const [loading, setLoading] = useState(true)
  const [hata, setHata] = useState<string | null>(null)
  const [donem, setDonem] = useState(() => new Date().toISOString().slice(0, 7))
  const [musteriId, setMusteriId] = useState('')

  // Oturum + mükellef listesi (filtre için).
  useEffect(() => {
    const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
    sb.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.push('/giris/mali'); return }
      setToken(session.access_token)
      try {
        const r = await fetch('/api/mali/musteriler', { headers: { Authorization: 'Bearer ' + session.access_token } }).then((x) => x.json())
        if (r?.success && Array.isArray(r.data)) setMusteriler(r.data as Musteri[])
      } catch { /* filtre mükellefsiz çalışır */ }
    })
  }, [router])

  const yukle = useCallback(async (tok: string, d: string, mid: string) => {
    setLoading(true); setHata(null)
    try {
      const url = `/api/mali/rapor?donem=${d}${mid ? '&musteriId=' + mid : ''}`
      const r = await fetch(url, { headers: { Authorization: 'Bearer ' + tok } }).then((x) => x.json())
      if (r?.success && r.data) setModel(r.data as RaporModel)
      else { setModel(null); setHata(r?.error || 'Rapor yüklenemedi.') }
    } catch { setModel(null); setHata('Rapor yüklenemedi.') }
    setLoading(false)
  }, [])

  useEffect(() => { if (token) yukle(token, donem, musteriId) }, [token, donem, musteriId, yukle])

  function disaAktarCsv() {
    if (!model) return
    const musteriAd = musteriId ? (musteriler.find((m) => m.id === musteriId)?.sirket_adi || '') : ''
    const csv = raporCsv(model, { donemEtiketi: donemEtiketi(model.donem), musteriAd })
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `notya-mali-rapor-${model.donem}${musteriId ? '-' + musteriId.slice(0, 8) : ''}.csv`
    a.click(); URL.revokeObjectURL(a.href)
  }
  function disaAktarYazdir() {
    if (!model) return
    const musteriAd = musteriId ? (musteriler.find((m) => m.id === musteriId)?.sirket_adi || '') : ''
    const html = raporYazdirHtml(model, { donemEtiketi: donemEtiketi(model.donem), musteriAd })
    const w = window.open('', '_blank', 'width=900,height=1000')
    if (!w) return
    w.document.write(html); w.document.close()
    w.focus(); setTimeout(() => w.print(), 350)
  }

  const girdiStil: React.CSSProperties = {
    background: '#fff', border: `1px solid ${CHROME_RENK.border}`, borderRadius: 10,
    padding: '9px 12px', fontSize: 13.5, color: CHROME_RENK.ink, fontFamily: 'inherit',
  }
  const btnStil = (birincil = false): React.CSSProperties => ({
    borderRadius: 999, padding: '9px 16px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
    background: birincil ? CHROME_RENK.pine : 'transparent', color: birincil ? '#FAF8F4' : CHROME_RENK.ink,
    border: birincil ? 'none' : `1.5px solid ${CHROME_RENK.border}`,
  })

  return (
    <div>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 0 24px' }}>
        <KonsolBaslik
          kicker="Mali Müşavir · Raporlar"
          baslik="Raporlar"
          aciklama="Büronuzun tüm gerçek verisi tek yerde: beyan durumu, KDV ve finansal özet, mükellef portföyü, eksik belge, görev ve MASAK izleme — döneme ve mükellefe göre."
          sag={
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button onClick={disaAktarCsv} disabled={!model} style={{ ...btnStil(false), opacity: model ? 1 : 0.5 }}>Excel (CSV)</button>
              <button onClick={disaAktarYazdir} disabled={!model} style={{ ...btnStil(true), opacity: model ? 1 : 0.5 }}>Yazdır / PDF</button>
            </div>
          }
        />

        {/* FİLTRE ÇUBUĞU */}
        <KonsolKart stil={{ padding: '14px 18px', marginBottom: 20, display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, color: CHROME_RENK.muted, fontWeight: 600 }}>
            Dönem
            <input type="month" value={donem} max={new Date().toISOString().slice(0, 7)} onChange={(e) => setDonem(e.target.value)} style={girdiStil} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, color: CHROME_RENK.muted, fontWeight: 600, flex: 1, minWidth: 220 }}>
            Mükellef
            <select value={musteriId} onChange={(e) => setMusteriId(e.target.value)} style={girdiStil}>
              <option value="">Tüm mükellefler ({musteriler.length})</option>
              {musteriler.map((m) => <option key={m.id} value={m.id}>{m.sirket_adi || m.yetkili_kisi || m.id}</option>)}
            </select>
          </label>
          {model ? <div style={{ fontSize: 12, color: CHROME_RENK.muted, paddingBottom: 9 }}>{donemEtiketi(model.donem)}{musteriId ? '' : ' · büro geneli'}</div> : null}
        </KonsolKart>

        {loading ? (
          <div style={{ padding: '56px 0', textAlign: 'center', color: CHROME_RENK.muted }}>Yükleniyor…</div>
        ) : hata ? (
          <KonsolKart stil={{ padding: 28, textAlign: 'center', color: CHROME_RENK.warn }}>{hata}</KonsolKart>
        ) : !model ? null : (
          <RaporIcerik model={model} donem={donem} router={router} />
        )}
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .rapor-ikili { grid-template-columns: 1fr; }
        .rapor-kpi   { grid-template-columns: repeat(2,1fr); }
        @media(min-width:760px){
          .rapor-ikili { grid-template-columns: 1fr 1fr; }
          .rapor-kpi   { grid-template-columns: repeat(3,1fr); }
        }
        @media(min-width:1040px){ .rapor-kpi { grid-template-columns: repeat(6,1fr); } }
      ` }} />
    </div>
  )
}

function RaporIcerik({ model, donem, router }: { model: RaporModel; donem: string; router: ReturnType<typeof useRouter> }) {
  const { portfoy, beyan, gorev, kdv, karsilastirma, eksikBelge, masakIzleme, erisim } = model
  const netKdvRenk = kdv ? (kdv.netKdv > 0 ? DURUM_RENK.gecik : DURUM_RENK.tamam) : CHROME_RENK.ink
  const netKdvKalem = karsilastirma.find((k) => k.etiket === 'Net KDV')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>

      {/* KPI SATIRI */}
      <div className="rapor-kpi" style={{ display: 'grid', gap: 12 }}>
        <RaporKpi etiket="Aktif mükellef" deger={portfoy.aktif} renk={RAPOR_PALET[2]} alt={`${portfoy.toplam} kayıtlı`} onClick={() => router.push('/dashboard/mali/musteriler')} />
        <RaporKpi etiket="Yaklaşan beyan" deger={beyan.yaklasan} renk={beyan.yaklasan > 0 ? DURUM_RENK.bekle : DURUM_RENK.tamam} alt="45 gün içinde" onClick={() => router.push('/dashboard/mali/takvim')} />
        <RaporKpi etiket="Geciken beyan" deger={beyan.geciken} renk={beyan.geciken > 0 ? DURUM_RENK.gecik : DURUM_RENK.tamam} alt={donemEtiketi(donem)} />
        <RaporKpi etiket="Açık görev" deger={gorev.acik + gorev.geciken} renk={gorev.geciken > 0 ? DURUM_RENK.gecik : DURUM_RENK.bekle} alt={gorev.geciken > 0 ? `${gorev.geciken} gecikti` : 'bekleyen'} onClick={() => router.push('/dashboard/mali/gorevler')} />
        <RaporKpi etiket="Onay bekleyen" deger={model.onayBekleyen} renk={model.onayBekleyen > 0 ? DURUM_RENK.onay : DURUM_RENK.tamam} alt="taslak/belge" onClick={() => router.push('/dashboard/mali/review')} />
        {erisim.finansal && kdv ? (
          <RaporKpi etiket="Net KDV" deger={kdv.bosMu ? '—' : tl(kdv.netKdv)} renk={netKdvRenk}
            alt={kdv.bosMu ? donemEtiketi(donem) : (kdv.netKdv > 0 ? 'ödenecek' : 'devreden/iade') + (netKdvKalem ? ` · önceki ${tl(netKdvKalem.onceki)}` : '')} />
        ) : (
          <RaporKpi etiket="Eksik belge" deger={eksikBelge.length} renk={eksikBelge.length > 0 ? DURUM_RENK.bekle : DURUM_RENK.tamam} alt="mükellef" />
        )}
      </div>

      {/* FİNANSAL ÖZET (muhasebe.oku) */}
      {erisim.finansal ? (
        <section>
          <KonsolBolum baslik={`Finansal Özet — ${donemEtiketi(donem)}`} aciklama="Kaynak: normalized_transactions (onaylı/mutabık işlemler)" />
          {!kdv || kdv.bosMu ? (
            <KonsolKart stil={{ padding: 26, textAlign: 'center', color: CHROME_RENK.muted }}>
              Bu dönem için işlem bulunamadı. Belge yükleyip işlemler normalize edildiğinde finansal özet burada görünür.
            </KonsolKart>
          ) : (
            <div className="rapor-ikili" style={{ display: 'grid', gap: 16 }}>
              <KonsolKart>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {([
                    ['Toplam satış', kdv.satisToplami, DURUM_RENK.tamam],
                    ['Toplam gider', kdv.giderToplami, DURUM_RENK.gecik],
                    ['KDV tahsilat', kdv.kdvTahsilat, RAPOR_PALET[2]],
                    ['KDV indirilen', kdv.kdvIndirilen, CHROME_RENK.gold],
                    ['Net KDV', kdv.netKdv, kdv.netKdv > 0 ? DURUM_RENK.gecik : DURUM_RENK.tamam],
                    ['Stopaj (kira)', kdv.stopajToplami, RAPOR_PALET[4]],
                    ['Bordro/SGK gideri', kdv.bordroToplami, RAPOR_PALET[5]],
                    ['İşlem sayısı', kdv.toplamIslem, CHROME_RENK.ink],
                  ] as [string, number, string][]).map(([l, v, c], i) => (
                    <div key={l} style={{ background: i >= 6 ? 'transparent' : '#EFE9DC', borderRadius: 9, padding: '9px 11px' }}>
                      <div style={{ fontSize: 11, color: CHROME_RENK.muted }}>{l}</div>
                      <div style={{ fontWeight: 800, fontSize: 15, color: c, fontVariantNumeric: 'tabular-nums', marginTop: 2 }}>{l === 'İşlem sayısı' ? v : tlKurus(v)}</div>
                    </div>
                  ))}
                </div>
                {kdv.incelemeGereken > 0 ? (
                  <div onClick={() => router.push('/dashboard/mali/review')} style={{ marginTop: 10, padding: '9px 12px', background: 'rgba(164,91,62,0.1)', borderRadius: 9, fontSize: 12.5, color: CHROME_RENK.warn, cursor: 'pointer' }}>
                    {kdv.incelemeGereken} belge onay bekliyor — beyan öncesi kontrol edin
                  </div>
                ) : null}
                {kdv.tavsiye ? <div style={{ marginTop: 8, fontSize: 12.5, color: CHROME_RENK.muted }}>{kdv.tavsiye}</div> : null}
              </KonsolKart>
              <KonsolKart>
                <div style={{ fontSize: 13, fontWeight: 700, color: CHROME_RENK.ink, marginBottom: 12 }}>Belge türü dağılımı (tutar)</div>
                <YatayCubuk birim="tl" kalemler={Object.entries(kdv.belgeTuruOzet).map(([tur, v]) => ({ etiket: tur, deger: v.tutar, ikincilEtiket: `${v.sayi} adet` })).sort((a, b) => b.deger - a.deger).slice(0, 8)} />
              </KonsolKart>
            </div>
          )}
        </section>
      ) : null}

      {/* DÖNEM KARŞILAŞTIRMA (finansal) */}
      {erisim.finansal && kdv && !kdv.bosMu && karsilastirma.length ? (
        <section>
          <KonsolBolum baslik="Dönem Karşılaştırma" aciklama={`${donemEtiketi(model.donem)} ↔ ${donemEtiketi(model.oncekiDonem)}`} />
          <KonsolKart>
            <KarsilastirmaCubuk satirlar={karsilastirma} cariEtiket={donemEtiketi(model.donem)} oncekiEtiket={donemEtiketi(model.oncekiDonem)} />
          </KonsolKart>
        </section>
      ) : null}

      {/* BEYAN DURUMU */}
      <section>
        <KonsolBolum baslik={`Beyan Durumu — ${donemEtiketi(donem)}`} aciklama="KDV-1, Muhtasar, Geçici/Yıllık vb. (mali_beyan_takvimi)" />
        {beyan.toplam === 0 ? (
          <KonsolKart stil={{ padding: 26, textAlign: 'center', color: CHROME_RENK.muted }}>Bu dönem için beyan kaydı bulunmuyor.</KonsolKart>
        ) : (
          <div className="rapor-ikili" style={{ display: 'grid', gap: 16 }}>
            <KonsolKart>
              <Halka baslik="Beyan durumu" merkezEtiket="beyan" dilimler={[
                { etiket: 'Tamamlandı', deger: beyan.tamamlandi, renk: DURUM_RENK.tamam },
                { etiket: 'Bekleyen', deger: beyan.bekleyen, renk: DURUM_RENK.bekle },
                { etiket: 'Geciken', deger: beyan.geciken, renk: DURUM_RENK.gecik },
              ]} />
            </KonsolKart>
            <KonsolKart>
              <div style={{ fontSize: 13, fontWeight: 700, color: CHROME_RENK.ink, marginBottom: 10 }}>Beyan türüne göre</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {beyan.turBazli.map((t) => (
                  <div key={t.tur} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: 12.5, paddingBottom: 7, borderBottom: `1px solid ${CHROME_RENK.border}` }}>
                    <span style={{ color: CHROME_RENK.ink, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.tur}</span>
                    <span style={{ display: 'flex', gap: 10, flexShrink: 0, fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}>
                      <span style={{ color: DURUM_RENK.tamam }} title="Tamamlandı">{t.tamamlandi}✓</span>
                      <span style={{ color: DURUM_RENK.bekle }} title="Bekleyen">{t.bekleyen}</span>
                      {t.geciken > 0 ? <span style={{ color: DURUM_RENK.gecik }} title="Geciken">{t.geciken}!</span> : null}
                    </span>
                  </div>
                ))}
              </div>
            </KonsolKart>
          </div>
        )}
      </section>

      {/* MÜKELLEF PORTFÖYÜ */}
      <section>
        <KonsolBolum baslik="Mükellef Portföyü" aciklama={`${portfoy.toplam} mükellef · ${portfoy.aktif} aktif${portfoy.pasif ? ` · ${portfoy.pasif} pasif` : ''}`} />
        <div className="rapor-ikili" style={{ display: 'grid', gap: 16 }}>
          <KonsolKart>
            <div style={{ fontSize: 13, fontWeight: 700, color: CHROME_RENK.ink, marginBottom: 12 }}>Şirket türü</div>
            <Halka baslik="Şirket türü dağılımı" merkezEtiket="mükellef" dilimler={portfoy.turDagilimi.map((d) => ({ etiket: d.etiket, deger: d.sayi }))} />
          </KonsolKart>
          <KonsolKart>
            <div style={{ fontSize: 13, fontWeight: 700, color: CHROME_RENK.ink, marginBottom: 12 }}>Faaliyet tipi</div>
            <YatayCubuk kalemler={portfoy.faaliyetDagilimi.map((d) => ({ etiket: d.etiket, deger: d.sayi }))} />
          </KonsolKart>
        </div>
      </section>

      {/* EKSİK BELGE */}
      <section>
        <KonsolBolum baslik={`Eksik Belge — ${donemEtiketi(donem)}`} renk={CHROME_RENK.warn} aciklama="İşletme tipine göre beklenen aylık belge seti ile karşılaştırma" />
        {eksikBelge.length === 0 ? (
          <KonsolKart stil={{ padding: 22, color: DURUM_RENK.tamam, fontSize: 13.5 }}>Bu dönem eksik belge tespit edilmedi.</KonsolKart>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {eksikBelge.map((e) => (
              <KonsolKart key={e.musteriId} stil={{ padding: '12px 16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: 13.5, color: CHROME_RENK.ink }}>{e.musteriAd}</span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {e.eksikAdlari.map((a, i) => (
                      <span key={i} style={{ fontSize: 11.5, color: CHROME_RENK.warn, background: 'rgba(164,91,62,0.1)', border: `1px solid rgba(164,91,62,0.2)`, borderRadius: 999, padding: '3px 10px' }}>{a}</span>
                    ))}
                  </div>
                </div>
              </KonsolKart>
            ))}
          </div>
        )}
      </section>

      {/* GÖREV & OTOMASYON */}
      <section>
        <KonsolBolum baslik="Görev & Otomasyon Özeti" aciklama="Büro görevleri (mali_gorevler) — rolünüze atanan görevler" />
        <div className="rapor-ikili" style={{ display: 'grid', gap: 16 }}>
          <KonsolKart>
            <Halka baslik="Görev durumu" merkezEtiket="görev" dilimler={[
              { etiket: 'Açık', deger: gorev.acik, renk: DURUM_RENK.bekle },
              { etiket: 'Geciken', deger: gorev.geciken, renk: DURUM_RENK.gecik },
              { etiket: 'Tamamlanan', deger: gorev.tamamlanan, renk: DURUM_RENK.tamam },
              { etiket: 'İptal', deger: gorev.iptal, renk: DURUM_RENK.iptal },
            ]} />
          </KonsolKart>
          <KonsolKart>
            <div style={{ fontSize: 13, fontWeight: 700, color: CHROME_RENK.ink, marginBottom: 12 }}>Açık görevler (türe göre)</div>
            {gorev.turBazli.length ? <YatayCubuk kalemler={gorev.turBazli.map((d) => ({ etiket: d.etiket, deger: d.sayi }))} /> : <div style={{ fontSize: 13, color: DURUM_RENK.tamam }}>Açık görev yok.</div>}
          </KonsolKart>
        </div>
      </section>

      {/* MASAK (yalnız müşavir) */}
      {erisim.masak ? (
        <section>
          <KonsolBolum baslik="MASAK İzleme" renk={DURUM_RENK.gecik} aciklama={`${tl(model.masakSiniri)} ve üzeri tek işlemler — gözden geçirin (5549 s.K.)`} />
          <KonsolKart>
            <div style={{ fontSize: 12.5, color: CHROME_RENK.muted, marginBottom: 12, lineHeight: 1.5 }}>
              Bu liste yalnızca eşik üstü işlemleri işaretler; bildirim MASAK portalından manuel yapılır. Dayanak: 5549 sayılı Kanun ve MASAK Genel Tebliğleri.
            </div>
            {masakIzleme.length === 0 ? (
              <div style={{ fontSize: 13.5, color: DURUM_RENK.tamam }}>Bu dönem eşik üstü işlem bulunmuyor.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {masakIzleme.map((m, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', padding: '8px 11px', background: '#FDECEA', border: '1px solid rgba(163,32,26,0.18)', borderRadius: 9 }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: CHROME_RENK.ink, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.musteriAd}</div>
                      <div style={{ fontSize: 11, color: CHROME_RENK.muted }}>{m.belgeTuru}{m.tarih ? ` · ${m.tarih}` : ''}</div>
                    </div>
                    <span style={{ fontWeight: 800, fontSize: 14, color: DURUM_RENK.gecik, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>{tlKurus(m.tutar)}</span>
                  </div>
                ))}
              </div>
            )}
          </KonsolKart>
        </section>
      ) : null}

      {/* TAHSİLAT / MÜŞAVİRLİK ÜCRETİ — repoda veri yok: onurlu "Geliştiriliyor" */}
      <section>
        <KonsolBolum baslik="Tahsilat & Müşavirlik Ücreti" aciklama="Geliştiriliyor" />
        <KonsolKart stil={{ padding: 22, color: CHROME_RENK.muted, fontSize: 13.5, lineHeight: 1.6 }}>
          Müşavirlik ücreti, tahsilat ve alacak takibi henüz üründe tutulmuyor; bu nedenle burada rakam gösterilmez (uydurma veri yoktur). Ücret/tahsilat modülü eklendiğinde dönem bazlı tahsilat, açık alacak ve ortalama tahsilat süresi bu bölümde gerçek verilerle raporlanacak.
        </KonsolKart>
      </section>
    </div>
  )
}
