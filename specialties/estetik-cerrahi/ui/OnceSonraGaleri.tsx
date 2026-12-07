'use client'
/**
 * ESTETIK-CERRAHI-GALERI-01 — "Önce / Sonra" fotoğraf kütüphanesi + karşılaştırma görünümü.
 *
 * İşleme ve açıya göre önce/sonra fotoğraf çiftleri; yan yana ve sürgülü (slider) karşılaştırma.
 * Performans: lazy yükleme (loading="lazy"), önizleme küçük tutulur, 6 MB tavanı. KVKK: her
 * yükleme ayrı rıza ister. Branşa kapalıdır (estetik-cerrahi). Örnek veri sentetik silüettir.
 *
 * Gerçek hasta kalıcılığı sunucuya henüz bağlı değil (OPEN-COMMITMENTS:
 * ESTETIK-CERRAHI-FOTO-KALICILIK); demo tarayıcı içinde çalışır.
 */
import { useMemo, useRef, useState } from 'react'
import {
  ACILAR,
  FAZLAR,
  GALERI_ISLEMLERI,
  aciAdi,
  ciftleriEsle,
  fotoGecerli,
  galeriOzet,
  kvkkGecerli,
  lazyGerekli,
  tamCiftler,
  FOTO_BOYUT_TAVANI_BYTE,
  type Aci,
  type FazTuru,
  type GaleriFoto,
} from '../engines/galeri'
import { ORNEK_FOTOLAR, DEMO_UYARI } from '../demo/ornek'

function kimlik(): string {
  return `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

// İki cerrahi branşta da kullanılır; başlangıç örnek seti props ile gelir.
export function OnceSonraGaleri({ patientId = '', baslangic = ORNEK_FOTOLAR }: { patientId?: string; baslangic?: GaleriFoto[] }) {
  const [fotolar, setFotolar] = useState<GaleriFoto[]>([...baslangic])
  const [islem, setIslem] = useState<string>(GALERI_ISLEMLERI[0])
  const [faz, setFaz] = useState<FazTuru>('once')
  const [aci, setAci] = useState<Aci>('on')
  const [riza, setRiza] = useState(false)
  const [durum, setDurum] = useState('')
  const [mod, setMod] = useState<'yanyana' | 'surgulu'>('yanyana')
  const gizliInput = useRef<HTMLInputElement | null>(null)

  const ciftler = useMemo(() => ciftleriEsle(fotolar), [fotolar])
  const hazirCiftler = useMemo(() => tamCiftler(fotolar), [fotolar])
  const lazy = lazyGerekli(fotolar)

  function dosyaSec(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) { return }
    const kv = kvkkGecerli(riza)
    if (!kv.gecerli) { setDurum(kv.hata || ''); e.target.value = ''; return }
    if (f.size > FOTO_BOYUT_TAVANI_BYTE) { setDurum('Fotoğraf 6 MB sınırını aşıyor — küçültülmeli.'); e.target.value = ''; return }
    const okuyucu = new FileReader()
    okuyucu.onload = () => {
      const yeni: GaleriFoto = { id: kimlik(), islem, faz, aci, cekim: new Date().toISOString().slice(0, 10), kaynak: String(okuyucu.result || ''), boyut: f.size }
      const dg = fotoGecerli(yeni)
      if (!dg.gecerli) { setDurum(dg.hata || ''); return }
      setFotolar((o) => [...o, yeni])
      setDurum(patientId ? 'Fotoğraf eklendi (sunucu kalıcılığı yakında).' : 'Örnek galeriye eklendi.')
    }
    okuyucu.readAsDataURL(f)
    e.target.value = ''
  }

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <p style={{ margin: 0, fontSize: 12, color: '#9f1239' }}>
        İşleme ve açıya göre önce/sonra fotoğraf kütüphanesi. Her fotoğraf için ayrı KVKK rızası
        zorunlu; fotoğraflar hekimin kendi hasta dosyasındadır. {DEMO_UYARI}
      </p>

      {/* Yükleme satırı */}
      <div style={{ display: 'grid', gap: 8, background: '#fdf2f8', borderRadius: 12, padding: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <label style={etik}>İşlem
            <select value={islem} onChange={(e) => setIslem(e.target.value)} style={giris}>
              {GALERI_ISLEMLERI.map((i) => <option key={i} value={i}>{i}</option>)}
            </select>
          </label>
          <label style={etik}>Faz
            <select value={faz} onChange={(e) => setFaz(e.target.value as FazTuru)} style={giris}>
              {FAZLAR.map((f) => <option key={f.faz} value={f.faz}>{f.ad}</option>)}
            </select>
          </label>
          <label style={etik}>Açı
            <select value={aci} onChange={(e) => setAci(e.target.value as Aci)} style={giris}>
              {ACILAR.map((a) => <option key={a.aci} value={a.aci}>{a.ad}</option>)}
            </select>
          </label>
        </div>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: '#9d174d' }}>
          <input type="checkbox" checked={riza} onChange={(e) => setRiza(e.target.checked)} />
          Bu fotoğraf için yazılı KVKK rızası alındı (iki nüsha)
        </label>
        <div>
          <button type="button" onClick={() => gizliInput.current?.click()} style={{ ...dugme, background: '#be185d', color: '#fff', border: 'none' }}>
            Fotoğraf ekle
          </button>
          <input ref={gizliInput} type="file" accept="image/*" onChange={dosyaSec} style={{ display: 'none' }} />
        </div>
      </div>

      <p style={{ margin: 0, fontSize: 13, color: '#3b2e24' }}>{galeriOzet(fotolar)}{lazy ? ' · lazy yükleme açık' : ''}</p>
      {durum && <p style={{ margin: 0, fontSize: 13, color: '#9f1239' }}>{durum}</p>}

      {/* Kütüphane ızgarası */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10 }}>
        {fotolar.map((f) => (
          <figure key={f.id} style={{ margin: 0, borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(0,0,0,0.1)', background: '#fff' }}>
            <img src={f.kaynak} alt={`${f.islem} ${aciAdi(f.aci)} ${f.faz}`} loading="lazy" style={{ width: '100%', height: 120, objectFit: 'cover', display: 'block' }} />
            <figcaption style={{ fontSize: 11, color: '#6b5c50', padding: '6px 8px' }}>
              {f.faz === 'once' ? 'Önce' : 'Sonra'} · {aciAdi(f.aci)}<br />{f.islem}{f.ornekMi ? ' · ÖRNEK' : ''}
            </figcaption>
          </figure>
        ))}
      </div>

      {/* Karşılaştırma */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <strong style={{ fontSize: 14, color: '#3b2e24' }}>Karşılaştırma</strong>
        <button type="button" onClick={() => setMod('yanyana')} style={{ ...sekme, ...(mod === 'yanyana' ? sekmeAktif : {}) }}>Yan yana</button>
        <button type="button" onClick={() => setMod('surgulu')} style={{ ...sekme, ...(mod === 'surgulu' ? sekmeAktif : {}) }}>Sürgülü</button>
      </div>
      {hazirCiftler.length === 0 && <p style={{ margin: 0, fontSize: 13, color: '#8b7d70' }}>Karşılaştırma için aynı işlem + açıda hem önce hem sonra fotoğrafı gerekli.</p>}
      <div style={{ display: 'grid', gap: 14 }}>
        {hazirCiftler.map((c) => (
          <div key={`${c.islem}-${c.aci}`}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#9d174d', marginBottom: 6 }}>{c.islem} · {aciAdi(c.aci)}</div>
            {mod === 'yanyana'
              ? <YanYana once={c.once!.kaynak} sonra={c.sonra!.kaynak} />
              : <Surgulu once={c.once!.kaynak} sonra={c.sonra!.kaynak} />}
          </div>
        ))}
      </div>
      <p style={{ margin: 0, fontSize: 11, color: '#8b7d70' }}>{ciftler.length} açı/işlem kombinasyonu kayıtlı. Tanı, skor ve doz bu kütüphanede tutulmaz.</p>
    </div>
  )
}

function YanYana({ once, sonra }: { once: string; sonra: string }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
      {[['Önce', once], ['Sonra', sonra]].map(([et, src]) => (
        <figure key={et} style={{ margin: 0 }}>
          <img src={src} alt={et} loading="lazy" style={{ width: '100%', borderRadius: 10, display: 'block' }} />
          <figcaption style={{ fontSize: 12, color: '#6b5c50', marginTop: 4 }}>{et}</figcaption>
        </figure>
      ))}
    </div>
  )
}

function Surgulu({ once, sonra }: { once: string; sonra: string }) {
  const [p, setP] = useState(50)
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <div style={{ position: 'relative', width: '100%', maxWidth: 420, borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(0,0,0,0.1)' }}>
        <img src={sonra} alt="Sonra" style={{ width: '100%', display: 'block' }} />
        <div style={{ position: 'absolute', insetBlock: 0, insetInlineStart: 0, width: `${p}%`, overflow: 'hidden' }}>
          <img src={once} alt="Önce" style={{ width: `${10000 / Math.max(1, p)}%`, maxWidth: 'none', display: 'block' }} />
        </div>
        <div style={{ position: 'absolute', top: 0, bottom: 0, insetInlineStart: `${p}%`, width: 2, background: '#fff', boxShadow: '0 0 0 1px rgba(0,0,0,0.3)' }} />
      </div>
      <input type="range" min={0} max={100} value={p} onChange={(e) => setP(Number(e.target.value))} aria-label="Önce / sonra sürgüsü" style={{ width: '100%', maxWidth: 420 }} />
      <span style={{ fontSize: 11, color: '#8b7d70' }}>Sol: önce · Sağ: sonra</span>
    </div>
  )
}

const dugme: React.CSSProperties = { fontSize: 13, padding: '8px 12px', borderRadius: 8, border: '1px solid rgba(0,0,0,0.14)', background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }
const etik: React.CSSProperties = { display: 'grid', gap: 4, fontSize: 12, color: '#9d174d' }
const giris: React.CSSProperties = { fontSize: 13, padding: '6px 8px', borderRadius: 6, border: '1px solid rgba(0,0,0,0.14)' }
const sekme: React.CSSProperties = { fontSize: 12, padding: '5px 10px', borderRadius: 8, border: '1px solid rgba(0,0,0,0.14)', background: '#fff', cursor: 'pointer' }
const sekmeAktif: React.CSSProperties = { background: '#fdf2f8', borderColor: '#be185d', fontWeight: 700 }
