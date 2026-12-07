'use client'
/**
 * ESTETIK-CERRAHI-PLANLAMA-01 — "Cerrahi Planlama / Çizim" tuvali (ana demo aracı).
 *
 * Ameliyat öncesi fotoğraf yüklenir / örnek seçilir ve üzerine kesi hatları, bölge işaretleri,
 * serbest çizim, ölçüm ve metin notları çizilir. Çizim katmanı (planlama engine) JSON olarak
 * saklanır (demo: localStorage) ve düzleştirilmiş PNG dışa aktarılabilir. Branşa kapalıdır
 * (yalnız estetik-cerrahi; app sayfası KlinikAracKabugu ile gated). KVKK: fotoğraf ayrı rıza
 * ister; katman hekimin kendi hasta dosyasında kalır. Tanı / doz / implant seçimi YAZILMAZ.
 *
 * Not: Gerçek hasta kalıcılığı sunucuya henüz bağlı değildir (OPEN-COMMITMENTS:
 * ESTETIK-CERRAHI-FOTO-KALICILIK). Demo için örnek veri + tarayıcı kaydı kullanılır.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  BOS_KATMAN,
  CIZIM_TURLERI,
  katmanDogrula,
  katmandanOku,
  katmanaYaz,
  katmanOzet,
  olcekKalibreEt,
  olcumHesapla,
  sekilEkle,
  sonSekliGeriAl,
  katmanTemizle,
  type CizimSekli,
  type CizimTuru,
  type Nokta,
  type PlanlamaKatmani,
} from '../engines/planlama'
import { ONAM_ISLEMLERI, planlamaNotu, type OnamIslem } from '../engines/onam'
import { ORNEK_FOTOLAR, ORNEK_PLAN, DEMO_UYARI } from '../demo/ornek'
import type { GaleriFoto } from '../engines/galeri'

const RENKLER = ['#b4182d', '#1d4ed8', '#047857', '#9333ea', '#f59e0b', '#111827']

function kimlik(): string {
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

// İki cerrahi branşta da kullanılır (estetik-cerrahi + plastik-cerrahi); örnek set props ile gelir.
export function CerrahiPlanlamaTuvali({ patientId = '', ornekFotolar = ORNEK_FOTOLAR, ornekPlan = ORNEK_PLAN }: { patientId?: string; ornekFotolar?: GaleriFoto[]; ornekPlan?: PlanlamaKatmani }) {
  const onceFotolar = useMemo(() => ornekFotolar.filter((f) => f.faz === 'once'), [ornekFotolar])
  const [fotoKaynak, setFotoKaynak] = useState<string>(onceFotolar[0]?.kaynak || '')
  const [fotoEtiket, setFotoEtiket] = useState<string>(onceFotolar[0] ? `${onceFotolar[0].islem} (ÖRNEK)` : '')
  const [tur, setTur] = useState<CizimTuru>('cizgi')
  const [renk, setRenk] = useState<string>(RENKLER[0])
  const [kalinlik, setKalinlik] = useState<number>(3)
  const [katman, setKatman] = useState<PlanlamaKatmani>(BOS_KATMAN)
  const [aktif, setAktif] = useState<CizimSekli | null>(null)
  const [kalibreMod, setKalibreMod] = useState(false)
  const [durum, setDurum] = useState('')
  const [onamIslem, setOnamIslem] = useState<OnamIslem>('rinoplasti')
  const [planNotu, setPlanNotu] = useState('')

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const [boyut, setBoyut] = useState<{ w: number; h: number }>({ w: 640, h: 480 })
  const saklamaAnahtar = useMemo(() => `estetik-plan:${patientId || 'demo'}:${fotoEtiket}`, [patientId, fotoEtiket])

  // Fotoğraf yüklendiğinde yalnız görüntüyü ve en/boy oranını ayarla — katmana dokunma.
  // (Katman sıfırlama/geri yükleme bilinçli: foto seçimi BOS yapar, kayıt düğmeleri açıkça yükler.
  //  Böylece "örnek planı yükle" gibi bilinçli bir setKatman'ı bu efekt ezemez.)
  useEffect(() => {
    if (!fotoKaynak) return
    const img = new Image()
    img.onload = () => {
      imgRef.current = img
      const oran = img.naturalWidth / img.naturalHeight || 0.8
      const w = 640
      const h = Math.round(w / (oran || 0.8))
      setBoyut({ w, h })
      setKatman((k) => (k.enBoyOrani === oran ? k : { ...k, enBoyOrani: oran }))
    }
    img.src = fotoKaynak
  }, [fotoKaynak])

  // Yeni bir fotoğrafa geçiş: görüntüyü ayarla ve çizim katmanını temizle.
  function fotoSec(kaynak: string, etiket: string) {
    setFotoKaynak(kaynak)
    setFotoEtiket(etiket)
    setKatman({ ...BOS_KATMAN })
    setPlanNotu('')
    setDurum('')
  }

  // Bu fotoğraf için tarayıcıda kayıtlı planı aç.
  function kayitliPlanAc() {
    try {
      const okunan = katmandanOku(window.localStorage.getItem(saklamaAnahtar))
      if (okunan) { setKatman(okunan); setDurum('Kayıtlı plan açıldı.') }
      else setDurum('Bu fotoğraf için kayıtlı plan yok.')
    } catch {
      setDurum('Kayıtlı plan okunamadı.')
    }
  }

  const relNokta = useCallback((e: React.PointerEvent<HTMLCanvasElement>): Nokta => {
    const c = canvasRef.current
    if (!c) return { x: 0, y: 0 }
    const r = c.getBoundingClientRect()
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
    return { x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000 }
  }, [])

  // Tuvali yeniden çiz: fotoğraf + tüm şekiller + aktif şekil.
  const ciz = useCallback(() => {
    const c = canvasRef.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    ctx.clearRect(0, 0, c.width, c.height)
    if (imgRef.current) ctx.drawImage(imgRef.current, 0, 0, c.width, c.height)
    const hepsi = aktif ? [...katman.sekiller, aktif] : katman.sekiller
    for (const s of hepsi) sekilCiz(ctx, s, c.width, c.height, katman)
  }, [katman, aktif])

  useEffect(() => { ciz() }, [ciz, boyut])

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId)
    const n = relNokta(e)
    if (tur === 'metin') {
      const yazi = typeof window !== 'undefined' ? window.prompt('Metin notu (tanı / doz yazmayın):') : ''
      if (yazi) setKatman((k) => sekilEkle(k, { id: kimlik(), tur: 'metin', renk, kalinlik, noktalar: [n], metin: yazi.slice(0, 120) }))
      return
    }
    setAktif({ id: kimlik(), tur: kalibreMod ? 'cizgi' : tur, renk: kalibreMod ? '#f59e0b' : renk, kalinlik, noktalar: [n, n] })
  }

  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!aktif) return
    const n = relNokta(e)
    setAktif((a) => {
      if (!a) return a
      if (a.tur === 'serbest') return { ...a, noktalar: [...a.noktalar, n] }
      return { ...a, noktalar: [a.noktalar[0], n] }
    })
  }

  function onUp() {
    if (!aktif) return
    const bitti = aktif
    setAktif(null)
    if (kalibreMod) {
      const mm = typeof window !== 'undefined' ? window.prompt('Bu çizginin gerçek uzunluğu kaç mm? (hekim girer)') : ''
      const sayi = Number(mm)
      const sonuc = olcekKalibreEt(bitti.noktalar[0], bitti.noktalar[1], sayi, katman.enBoyOrani || 1)
      if ('hata' in sonuc) setDurum(sonuc.hata)
      else { setKatman((k) => ({ ...k, olcek: sonuc })); setDurum(`Ölçek kalibre edildi — ölçümler mm.`) }
      setKalibreMod(false)
      return
    }
    // Tek noktaya çökmüş şekli (kazara tık) ekleme.
    const [a, b] = bitti.noktalar
    if (bitti.tur !== 'serbest' && a && b && a.x === b.x && a.y === b.y) return
    setKatman((k) => sekilEkle(k, bitti))
  }

  function geriAl() { setKatman((k) => sonSekliGeriAl(k)) }
  function temizle() { setKatman((k) => ({ ...katmanTemizle(k), olcek: k.olcek })) }

  function ornekPlanYukle() {
    setFotoKaynak(onceFotolar[0]?.kaynak || '')
    setFotoEtiket(`${onceFotolar[0]?.islem || 'Örnek'} (ÖRNEK)`)
    setKatman({ ...ornekPlan })
    setDurum('Örnek plan yüklendi.')
  }

  function kaydet() {
    const dg = katmanDogrula(katman)
    if (!dg.gecerli) { setDurum(dg.hata || 'Katman geçersiz.'); return }
    try {
      window.localStorage.setItem(saklamaAnahtar, katmanaYaz(katman))
      setDurum(patientId ? 'Plan tarayıcıya kaydedildi (sunucu kalıcılığı yakında).' : 'Örnek plan tarayıcıya kaydedildi.')
    } catch {
      setDurum('Kaydedilemedi.')
    }
  }

  function pngDisaAktar() {
    const c = canvasRef.current
    if (!c) return
    const url = c.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = url
    a.download = 'cerrahi-plan-ORNEK.png'
    a.click()
    setDurum('PNG indirildi (ÖRNEK filigranı dahil).')
  }

  function dosyaSec(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    const okuyucu = new FileReader()
    okuyucu.onload = () => fotoSec(String(okuyucu.result || ''), f.name.slice(0, 40))
    okuyucu.readAsDataURL(f)
    e.target.value = ''
  }

  function planNotuOlustur() {
    const dg = katmanDogrula(katman)
    if (!dg.gecerli) { setDurum(dg.hata || 'Katman geçersiz.'); return }
    const n = planlamaNotu({ islem: onamIslem, cizimOzeti: katmanOzet(katman), hekimNot: katman.not || undefined })
    if ('hata' in n) { setDurum(n.hata); return }
    setPlanNotu(n.not)
    try { window.localStorage.setItem(`estetik-cizim-ozet:${patientId || 'demo'}`, katmanOzet(katman)) } catch { /* yoksay */ }
    setDurum('Plan notu oluşturuldu — ameliyat planına / nota eklenebilir.')
  }

  const gizliInput = useRef<HTMLInputElement | null>(null)

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <p style={{ margin: 0, fontSize: 12, color: '#9f1239' }}>
        Ameliyat öncesi fotoğraf üzerine plan çizimi — kesi hatları, bölge, ölçüm, not. Karar
        desteğidir; kesi / implant / teknik kararı hekimindir. {DEMO_UYARI}
      </p>

      {/* Fotoğraf seçimi */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        {onceFotolar.map((f) => (
          <button key={f.id} type="button" onClick={() => fotoSec(f.kaynak, `${f.islem} (ÖRNEK)`)}
            style={{ fontSize: 12, padding: '6px 10px', borderRadius: 8, border: `1px solid ${fotoKaynak === f.kaynak ? '#be185d' : 'rgba(0,0,0,0.12)'}`, background: fotoKaynak === f.kaynak ? '#fdf2f8' : '#fff', cursor: 'pointer' }}>
            Örnek: {f.islem} · {f.aci}
          </button>
        ))}
        <button type="button" onClick={() => gizliInput.current?.click()} style={{ fontSize: 12, padding: '6px 10px', borderRadius: 8, border: '1px solid rgba(0,0,0,0.12)', background: '#fff', cursor: 'pointer' }}>
          Fotoğraf yükle
        </button>
        <input ref={gizliInput} type="file" accept="image/*" onChange={dosyaSec} style={{ display: 'none' }} />
      </div>

      {/* Araç çubuğu */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
        {CIZIM_TURLERI.map((t) => (
          <button key={t.tur} type="button" onClick={() => { setTur(t.tur); setKalibreMod(false) }}
            style={{ fontSize: 12, padding: '6px 10px', borderRadius: 8, border: `1px solid ${tur === t.tur && !kalibreMod ? '#be185d' : 'rgba(0,0,0,0.12)'}`, background: tur === t.tur && !kalibreMod ? '#fdf2f8' : '#fff', cursor: 'pointer', fontWeight: tur === t.tur && !kalibreMod ? 700 : 500 }}>
            {t.ad}
          </button>
        ))}
        <span style={{ width: 1, height: 20, background: 'rgba(0,0,0,0.12)' }} />
        {RENKLER.map((r) => (
          <button key={r} type="button" aria-label={`Renk ${r}`} onClick={() => setRenk(r)}
            style={{ width: 22, height: 22, borderRadius: '50%', background: r, border: renk === r ? '3px solid #3b2e24' : '2px solid #fff', boxShadow: '0 0 0 1px rgba(0,0,0,0.15)', cursor: 'pointer' }} />
        ))}
        <select value={kalinlik} onChange={(e) => setKalinlik(Number(e.target.value))} style={{ fontSize: 12, padding: '4px 6px', borderRadius: 6 }}>
          {[2, 3, 5, 8].map((k) => <option key={k} value={k}>{k} px</option>)}
        </select>
      </div>

      {/* Tuval */}
      <div style={{ position: 'relative', width: boyut.w, maxWidth: '100%' }}>
        <canvas
          ref={canvasRef}
          width={boyut.w}
          height={boyut.h}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          style={{ width: '100%', height: 'auto', borderRadius: 12, border: '1px solid rgba(0,0,0,0.12)', touchAction: 'none', cursor: 'crosshair', background: '#faf6ee' }}
        />
      </div>

      {/* İşlemler */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button type="button" onClick={geriAl} style={dugme}>Geri al</button>
        <button type="button" onClick={temizle} style={dugme}>Temizle</button>
        <button type="button" onClick={() => setKalibreMod(true)} style={{ ...dugme, borderColor: kalibreMod ? '#f59e0b' : undefined }}>Ölçek kalibre et (mm)</button>
        <button type="button" onClick={ornekPlanYukle} style={dugme}>Örnek planı yükle</button>
        <button type="button" onClick={kayitliPlanAc} style={dugme}>Kayıtlı planı aç</button>
        <button type="button" onClick={kaydet} style={{ ...dugme, background: '#2f4334', color: '#fff', border: 'none' }}>Plana kaydet</button>
        <button type="button" onClick={pngDisaAktar} style={dugme}>PNG dışa aktar</button>
      </div>

      <p style={{ margin: 0, fontSize: 13, color: '#3b2e24' }}>{katmanOzet(katman)}</p>
      {durum && <p style={{ margin: 0, fontSize: 13, color: '#9f1239' }}>{durum}</p>}

      {/* Plana / nota ekleme */}
      <div style={{ display: 'grid', gap: 8, background: '#faf6ee', borderRadius: 12, padding: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <label style={{ fontSize: 12, color: '#9d174d', display: 'flex', gap: 6, alignItems: 'center' }}>
            İşlem
            <select value={onamIslem} onChange={(e) => setOnamIslem(e.target.value as OnamIslem)} style={{ fontSize: 13, padding: '6px 8px', borderRadius: 6, border: '1px solid rgba(0,0,0,0.14)' }}>
              {ONAM_ISLEMLERI.map((i) => <option key={i.kod} value={i.kod}>{i.ad}</option>)}
            </select>
          </label>
          <button type="button" onClick={planNotuOlustur} style={{ ...dugme }}>Plan notuna ekle</button>
        </div>
        {planNotu && <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 13, color: '#3b2e24' }}>{planNotu}</pre>}
      </div>
    </div>
  )
}

const dugme: React.CSSProperties = { fontSize: 13, padding: '8px 12px', borderRadius: 8, border: '1px solid rgba(0,0,0,0.14)', background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }

function nokPx(n: Nokta, w: number, h: number): [number, number] {
  return [n.x * w, n.y * h]
}

function sekilCiz(ctx: CanvasRenderingContext2D, s: CizimSekli, w: number, h: number, katman: PlanlamaKatmani) {
  ctx.strokeStyle = s.renk
  ctx.fillStyle = s.renk
  ctx.lineWidth = s.kalinlik
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const p = s.noktalar
  if (!p.length) return
  if (s.tur === 'serbest') {
    ctx.beginPath()
    p.forEach((n, i) => { const [x, y] = nokPx(n, w, h); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y) })
    ctx.stroke()
    return
  }
  if (s.tur === 'metin') {
    const [x, y] = nokPx(p[0], w, h)
    ctx.font = `${Math.max(13, s.kalinlik * 5)}px sans-serif`
    ctx.fillText(s.metin || '', x, y)
    return
  }
  const a = p[0]; const b = p[p.length - 1]
  const [ax, ay] = nokPx(a, w, h); const [bx, by] = nokPx(b, w, h)
  if (s.tur === 'cizgi' || s.tur === 'ok' || s.tur === 'olcum') {
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke()
    if (s.tur === 'ok') {
      const ang = Math.atan2(by - ay, bx - ax); const L = 10 + s.kalinlik * 2
      ctx.beginPath(); ctx.moveTo(bx, by)
      ctx.lineTo(bx - L * Math.cos(ang - Math.PI / 6), by - L * Math.sin(ang - Math.PI / 6))
      ctx.moveTo(bx, by)
      ctx.lineTo(bx - L * Math.cos(ang + Math.PI / 6), by - L * Math.sin(ang + Math.PI / 6))
      ctx.stroke()
    }
    if (s.tur === 'olcum') {
      const { deger, birim } = olcumHesapla(a, b, katman.olcek, katman.enBoyOrani || 1)
      ctx.font = '13px sans-serif'
      const etiket = `${deger} ${birim}${s.metin ? ' · ' + s.metin : ''}`
      ctx.fillText(etiket, (ax + bx) / 2 + 6, (ay + by) / 2 - 6)
    }
    return
  }
  if (s.tur === 'dikdortgen') {
    ctx.strokeRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay))
    return
  }
  if (s.tur === 'elips') {
    ctx.beginPath()
    ctx.ellipse((ax + bx) / 2, (ay + by) / 2, Math.abs(bx - ax) / 2, Math.abs(by - ay) / 2, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
}
