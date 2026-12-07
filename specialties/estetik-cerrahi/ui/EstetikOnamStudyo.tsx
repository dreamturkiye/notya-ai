'use client'
/**
 * ESTETIK-CERRAHI-ONAM-01 — İşleme özel bilgilendirilmiş onam + ameliyat planlama notu stüdyosu.
 * TPRECD / SB Ayakta Teşhis + Hasta Hakları m.26 çerçevesi. Karar desteğidir; teknik hekimde.
 * Branşa kapalıdır (estetik-cerrahi). Kaynak sırası kaynaklar engine'inden gösterilir.
 */
import { useEffect, useMemo, useState } from 'react'
import { ONAM_ISLEMLERI, onamUret, planlamaNotu, type OnamIslem } from '../engines/onam'
import { ESTETIK_CERRAHI_KAYNAKLARI, kaynakOzet } from '../engines/kaynaklar'
import { postopTakvim } from '../engines/postop'

export function EstetikOnamStudyo({ patientId = '' }: { patientId?: string }) {
  const [islem, setIslem] = useState<OnamIslem>('rinoplasti')
  const [hedef, setHedef] = useState('')
  const [taraf, setTaraf] = useState('')
  const [hekimNot, setHekimNot] = useState('')
  const [ameliyat, setAmeliyat] = useState('')
  const [cizimOzeti, setCizimOzeti] = useState('')
  const takvim = useMemo(() => postopTakvim(islem, ameliyat || undefined), [islem, ameliyat])
  useEffect(() => {
    try {
      const o = window.localStorage.getItem(`estetik-cizim-ozet:${patientId || 'demo'}`)
      if (o) setCizimOzeti(o)
    } catch { /* yoksay */ }
  }, [patientId])
  const sonuc = useMemo(() => onamUret(islem, hekimNot), [islem, hekimNot])
  const plan = useMemo(() => planlamaNotu({ islem, hedef, taraf, hekimNot, cizimOzeti: cizimOzeti || undefined }), [islem, hedef, taraf, hekimNot, cizimOzeti])

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <p style={{ margin: 0, fontSize: 12, color: '#9f1239' }}>
        İşleme özel onam ve ameliyat planı taslağı — karar desteği. Otomatik tanı / doz / implant
        seçimi yoktur; yazılı onam iki nüsha (biri hastada, biri dosyada).
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <label style={etik}>İşlem
          <select value={islem} onChange={(e) => setIslem(e.target.value as OnamIslem)} style={giris}>
            {ONAM_ISLEMLERI.map((i) => <option key={i.kod} value={i.kod}>{i.ad}</option>)}
          </select>
        </label>
        <label style={etik}>Taraf / bölge
          <input value={taraf} onChange={(e) => setTaraf(e.target.value)} placeholder="ör. bilateral" style={giris} />
        </label>
        <label style={{ ...etik, flex: '1 1 220px' }}>Hedef / beklenti
          <input value={hedef} onChange={(e) => setHedef(e.target.value)} placeholder="hastanın beklentisi (tanı/doz yazmayın)" style={giris} />
        </label>
      </div>
      <label style={{ ...etik }}>Hekim notu
        <textarea value={hekimNot} onChange={(e) => setHekimNot(e.target.value)} rows={2} style={{ ...giris, resize: 'vertical' }} placeholder="serbest plan notu" />
      </label>

      {'hata' in sonuc ? (
        <p style={{ color: '#a45b3e', margin: 0 }}>{sonuc.hata}</p>
      ) : (
        <section style={{ background: '#fdf2f8', borderRadius: 12, padding: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#9d174d', marginBottom: 8 }}>{sonuc.islemAd} — onam kontrol listesi</div>
          <ul style={{ margin: 0, paddingInlineStart: 18, display: 'grid', gap: 4 }}>
            {sonuc.maddeler.map((m) => <li key={m} style={{ fontSize: 13, color: '#3b2e24' }}>{m}</li>)}
          </ul>
          <p style={{ margin: '10px 0 0', fontSize: 11, color: '#8b7d70' }}>{sonuc.dipnot}</p>
        </section>
      )}

      {!('hata' in plan) && (
        <section style={{ background: '#faf6ee', borderRadius: 12, padding: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#3b2e24', marginBottom: 8 }}>Ameliyat planı notu (karar desteği)</div>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 13, color: '#3b2e24' }}>{plan.not}</pre>
        </section>
      )}

      <section style={{ background: '#fdf2f8', borderRadius: 12, padding: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 8 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#9d174d' }}>Ameliyat sonrası izlem takvimi</div>
          <label style={{ fontSize: 12, color: '#9d174d', display: 'flex', gap: 6, alignItems: 'center' }}>
            Ameliyat tarihi
            <input type="date" value={ameliyat} onChange={(e) => setAmeliyat(e.target.value)} style={giris} />
          </label>
        </div>
        <div style={{ display: 'grid', gap: 4 }}>
          {takvim.map((s) => (
            <div key={`${s.gun}-${s.ad}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13, color: '#3b2e24', background: '#fff', borderRadius: 8, padding: '7px 10px' }}>
              <span>{s.gun}. gün — {s.ad}</span>
              <b style={{ color: s.durum === 'gecikti' ? '#b4182d' : s.durum === 'bugun' ? '#047857' : '#8b7d70', whiteSpace: 'nowrap' }}>
                {s.iso ? `${s.iso} · ${s.durum === 'gecikti' ? 'gecikti' : s.durum === 'bugun' ? 'bugün' : s.durum === 'yaklasiyor' ? 'yaklaşıyor' : 'planlı'}` : 'tarih girin'}
              </b>
            </div>
          ))}
        </div>
        <p style={{ margin: '8px 0 0', fontSize: 11, color: '#8b7d70' }}>Karar desteği; gün sayıları resmî takvim değildir, hekim doğrular.</p>
      </section>

      <section>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#3b2e24', marginBottom: 6 }}>Klinik kaynaklar</div>
        <p style={{ margin: '0 0 8px', fontSize: 12, color: '#8b7d70' }}>{kaynakOzet()}</p>
        <ul style={{ margin: 0, paddingInlineStart: 18, display: 'grid', gap: 3 }}>
          {ESTETIK_CERRAHI_KAYNAKLARI.map((k) => <li key={k.ad} style={{ fontSize: 12, color: '#6b5c50' }}><b>{k.ad}</b> — {k.not}</li>)}
        </ul>
      </section>
    </div>
  )
}

const etik: React.CSSProperties = { display: 'grid', gap: 4, fontSize: 12, color: '#9d174d' }
const giris: React.CSSProperties = { fontSize: 13, padding: '6px 8px', borderRadius: 6, border: '1px solid rgba(0,0,0,0.14)' }
