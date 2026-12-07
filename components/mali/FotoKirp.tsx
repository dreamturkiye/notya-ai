'use client'

/**
 * MALI-FOTO-KIRP-01 (Kaan, 2026-12-07) — profil fotoğrafı kırpma / konumlandırma penceresi.
 *
 * Önceden Hesabım'da fotoğraf seçilince dosya DOĞRUDAN yükleniyor, kare dışı alan yalnızca
 * `object-fit: cover` ile (yani merkeze göre) kırpılıyordu; müşavir yüzünü ortalayamıyordu.
 * Bu bileşen seçilen görseli bir pencerede açar: kullanıcı SÜRÜKLEYEREK konumlandırır ve
 * YAKINLAŞTIRMA kaydırıcısıyla (fare tekerleği de çalışır) ölçekler; "Kaydet" seçilen bölgeyi
 * ortalanmış bir kare tuvale (varsayılan 512×512) çizip JPEG ~0.85 olarak yeniden kodlar — sonuç
 * her zaman küçük kalır (kucultGorsel ile aynı teknik). "Vazgeç" hiçbir şey yüklemeden kapatır.
 *
 * Bağımlılık yok: yalnız canvas + pointer olayları (masaüstü fare + dokunmatik). Yüklenen blob,
 * Hesabım'ın MEVCUT şifreleme/API/önbellek/olay akışına verilir — bu bileşen ağ işi yapmaz.
 * Türkiye only (mali ülke yapılarında yok). Sesli/ses-omurga koduna DOKUNMAZ.
 */

import { useEffect, useRef, useState } from 'react'
import { CHROME_RENK as R, CHROME_FONT } from '@/lib/doktor/chromeTheme'

type Offset = { x: number; y: number }

export default function FotoKirp({
  dosya,
  boyut = 512,
  kaydediliyor = false,
  onKaydet,
  onVazgec,
}: {
  dosya: File
  /** Çıktı kare kenarı (px). */
  boyut?: number
  /** Dış akış yüklerken buton meşgul gösterilir. */
  kaydediliyor?: boolean
  onKaydet: (blob: Blob) => void | Promise<void>
  onVazgec: () => void
}) {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [vp, setVp] = useState(288)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 })
  const [hata, setHata] = useState('')

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const surukle = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)

  // Görünen pencere kenarı — mobilde ekrana sığsın.
  useEffect(() => {
    const hesapla = () => setVp(Math.max(220, Math.min(300, (typeof window !== 'undefined' ? window.innerWidth : 360) - 72)))
    hesapla()
    window.addEventListener('resize', hesapla)
    return () => window.removeEventListener('resize', hesapla)
  }, [])

  // Esc ile vazgeç.
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !kaydediliyor) onVazgec() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [kaydediliyor, onVazgec])

  // Görseli yükle; zoom=1'de merkeze oturt.
  useEffect(() => {
    const url = URL.createObjectURL(dosya)
    const i = new Image()
    i.onload = () => { setImg(i); setZoom(1) }
    i.onerror = () => setHata('Görsel okunamadı. Başka bir dosya deneyin.')
    i.src = url
    return () => URL.revokeObjectURL(url)
  }, [dosya])

  const iw = img?.naturalWidth || 1
  const ih = img?.naturalHeight || 1
  // Görseli pencereyi KAPLAYACAK biçimde (object-fit: cover) ölçekleyen taban.
  const kaplamaOlcek = Math.max(vp / iw, vp / ih)

  function sinirla(o: Offset, z: number): Offset {
    const s = kaplamaOlcek * z
    const dW = iw * s, dH = ih * s
    return {
      x: Math.min(0, Math.max(vp - dW, o.x)),
      y: Math.min(0, Math.max(vp - dH, o.y)),
    }
  }

  // Görsel yüklenince / pencere boyutu değişince ortala.
  useEffect(() => {
    if (!img) return
    const s = kaplamaOlcek * 1
    setZoom(1)
    setOffset(sinirla({ x: (vp - iw * s) / 2, y: (vp - ih * s) / 2 }, 1))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, vp])

  // Canlı önizleme çizimi.
  useEffect(() => {
    if (!img) return
    const c = canvasRef.current
    if (!c) return
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
    c.width = Math.round(vp * dpr)
    c.height = Math.round(vp * dpr)
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, vp, vp)
    ctx.fillStyle = '#1b1b1b'
    ctx.fillRect(0, 0, vp, vp)
    const s = kaplamaOlcek * zoom
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, offset.x, offset.y, iw * s, ih * s)
  }, [img, zoom, offset, vp, iw, ih, kaplamaOlcek])

  function zoomDegistir(nz: number) {
    const z = Math.max(1, Math.min(3, nz))
    const eski = kaplamaOlcek * zoom
    const yeni = kaplamaOlcek * z
    // Pencere merkezindeki noktayı sabit tut.
    const cx = (vp / 2 - offset.x) / eski
    const cy = (vp / 2 - offset.y) / eski
    setZoom(z)
    setOffset(sinirla({ x: vp / 2 - cx * yeni, y: vp / 2 - cy * yeni }, z))
  }

  function onPointerDown(e: React.PointerEvent) {
    if (kaydediliyor) return
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* yok */ }
    surukle.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y }
  }
  function onPointerMove(e: React.PointerEvent) {
    const d = surukle.current
    if (!d) return
    setOffset(sinirla({ x: d.ox + (e.clientX - d.x), y: d.oy + (e.clientY - d.y) }, zoom))
  }
  function onPointerUp(e: React.PointerEvent) {
    surukle.current = null
    try { e.currentTarget.releasePointerCapture(e.pointerId) } catch { /* yok */ }
  }
  function onWheel(e: React.WheelEvent) {
    if (kaydediliyor) return
    zoomDegistir(zoom - e.deltaY * 0.0015)
  }

  async function kaydet() {
    if (!img || kaydediliyor) return
    const out = document.createElement('canvas')
    out.width = boyut
    out.height = boyut
    const ctx = out.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#1b1b1b'
    ctx.fillRect(0, 0, boyut, boyut)
    ctx.imageSmoothingQuality = 'high'
    const r = boyut / vp
    const s = kaplamaOlcek * zoom
    // Önizlemede görünen kareyi birebir çıktı ölçeğine taşı.
    ctx.drawImage(img, offset.x * r, offset.y * r, iw * s * r, ih * s * r)
    const blob = await new Promise<Blob | null>((res) => out.toBlob(res, 'image/jpeg', 0.85))
    if (blob) await onKaydet(blob)
  }

  const dugme: React.CSSProperties = { borderRadius: 999, padding: '10px 20px', fontSize: 13.5, fontWeight: 700, cursor: 'pointer', border: 'none' }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Profil fotoğrafını kırp"
      style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(24,18,12,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, fontFamily: CHROME_FONT.sans }}
      onClick={(e) => { if (e.target === e.currentTarget && !kaydediliyor) onVazgec() }}
    >
      <div style={{ background: '#FFFFFF', border: `1px solid ${R.border}`, borderRadius: 20, padding: 20, width: '100%', maxWidth: 360, boxShadow: '0 24px 60px rgba(40,30,20,0.28)', color: R.ink }}>
        <h2 style={{ fontFamily: CHROME_FONT.serif, fontWeight: 500, fontSize: 21, margin: '0 0 2px', color: '#2e251d', letterSpacing: '-0.01em' }}>Fotoğrafı ortala</h2>
        <p style={{ fontSize: 12.5, color: R.muted, margin: '0 0 16px' }}>Sürükleyerek konumlandırın, yakınlaştırmayı ayarlayın.</p>

        {hata ? (
          <p style={{ fontSize: 13, color: R.warn, margin: '12px 0' }}>{hata}</p>
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
              <div style={{ position: 'relative', width: vp, height: vp, touchAction: 'none' }}>
                <canvas
                  ref={canvasRef}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerUp}
                  onWheel={onWheel}
                  style={{ width: vp, height: vp, display: 'block', borderRadius: 12, cursor: surukle.current ? 'grabbing' : 'grab', touchAction: 'none' }}
                />
                {/* Dairesel kırpma maskesi önizlemesi: köşeleri karartır, çıktı yine karedir. */}
                <div aria-hidden style={{ position: 'absolute', inset: 0, borderRadius: '50%', boxShadow: '0 0 0 2000px rgba(255,255,255,0.78)', border: '2px solid rgba(255,255,255,0.9)', pointerEvents: 'none' }} />
                <div aria-hidden style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `1px solid ${R.border}`, pointerEvents: 'none' }} />
              </div>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <span style={{ fontSize: 16, color: R.muted }} aria-hidden>−</span>
              <input
                type="range"
                min={1}
                max={3}
                step={0.01}
                value={zoom}
                disabled={kaydediliyor}
                aria-label="Yakınlaştır"
                onChange={(e) => zoomDegistir(Number(e.target.value))}
                style={{ flex: 1, accentColor: R.pine, cursor: 'pointer' }}
              />
              <span style={{ fontSize: 18, color: R.muted }} aria-hidden>+</span>
            </label>
          </>
        )}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button type="button" onClick={onVazgec} disabled={kaydediliyor} style={{ ...dugme, background: 'transparent', border: `1px solid ${R.border}`, color: R.ink, opacity: kaydediliyor ? 0.6 : 1 }}>Vazgeç</button>
          <button type="button" onClick={kaydet} disabled={kaydediliyor || !img || !!hata} style={{ ...dugme, background: R.pine, color: '#FAF8F4', opacity: (kaydediliyor || !img || !!hata) ? 0.6 : 1 }}>{kaydediliyor ? 'Kaydediliyor…' : 'Kaydet'}</button>
        </div>
      </div>
    </div>
  )
}
