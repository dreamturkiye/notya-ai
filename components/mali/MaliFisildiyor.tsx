'use client'

/**
 * MALI-FISILTI-01 — "Derya fısıldıyor": the mali proactive whisper card, the mali analogue of the
 * doctor's NotyaFisildiyor. One most-urgent item at a time (beyan/belge/onay/iş/mevzuat). Shares the
 * doctor Fısıltı's light-blue visual identity (Kaan, 2026-12-07: "doktorlar gibi aynı renk, açık
 * mavi"). "Gizle" / "7 gün sonra hatırlat" (reused fact-bound hide — the item returns when the fact
 * changes and self-clears when resolved). Calls /api/mali/fisilti. Müşavir-scoped by the token.
 */
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CHROME_FONT } from '@/lib/doktor/chromeTheme'

// Light-blue Fısıltı palette — identical to the doctor NotyaFisildiyor identity (sampled blue-green leaf tones).
const FIS_BG1 = '#d0d8d5'
const FIS_BG2 = '#dde3e0'
const FIS_BORDER = 'rgba(30,51,54,0.18)'
const FIS_INK = '#1e3336'
const FIS_VURGU = '#2f5155'
const FIS_MUTED = '#3f5b5f'

type Item = { id: string; kaynak: string; musteriId: string; musteriAd: string; baslik: string; detay: string[]; enErkenTarih: string | null; hedefYol: string; toplamBekleyen: number }

export default function MaliFisildiyor() {
  const router = useRouter()
  const [item, setItem] = useState<Item | null>(null)
  const [toplam, setToplam] = useState(0)
  const [ozet, setOzet] = useState('')
  const [yukleniyor, setYukleniyor] = useState(true)
  const [menu, setMenu] = useState(false)
  const [mesgul, setMesgul] = useState(false)

  const token = useCallback(() => {
    if (typeof window === 'undefined') return ''
    const raw = localStorage.getItem(Object.keys(localStorage).find(k => k.includes('auth-token')) || '')
    try { return raw ? JSON.parse(raw).access_token || '' : '' } catch { return '' }
  }, [])

  const yukle = useCallback(async () => {
    const t = token(); if (!t) { setYukleniyor(false); return }
    try {
      const r = await fetch('/api/mali/fisilti', { headers: { Authorization: 'Bearer ' + t }, cache: 'no-store' })
      const j = await r.json()
      setItem(j.item || null); setToplam(j.toplam || 0); setOzet(j.ozet || '')
    } catch { /* fısıltı kritik değil */ }
    setYukleniyor(false)
  }, [token])

  useEffect(() => { yukle() }, [yukle])

  async function gizle(sure: 'kalici' | '7gun') {
    if (!item) return
    setMesgul(true); setMenu(false)
    await fetch('/api/mali/fisilti', { method: 'POST', headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: JSON.stringify({ eylem: 'gizle', id: item.id, baslik: item.baslik, detay: item.detay, musteriId: item.musteriId, sure }) })
    setMesgul(false); yukle()
  }

  if (yukleniyor || !item) return null

  const tarih = item.enErkenTarih ? new Date(item.enErkenTarih).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : ''

  return (
    <div style={{ background: `linear-gradient(165deg, ${FIS_BG1}, ${FIS_BG2})`, border: `1px solid ${FIS_BORDER}`, borderInlineStart: `4px solid ${FIS_VURGU}`, borderRadius: 14, padding: '16px 18px', marginBottom: 16, fontFamily: CHROME_FONT.sans, boxShadow: '0 12px 28px rgba(30,51,54,0.1)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: FIS_VURGU, letterSpacing: 0.3 }}>DERYA FISILDIYOR{toplam > 1 ? ` · ${toplam} bekleyen` : ''}</div>
        <div style={{ position: 'relative' }}>
          <button onClick={() => setMenu(v => !v)} disabled={mesgul} style={{ background: 'transparent', border: `1px solid ${FIS_BORDER}`, borderRadius: 999, color: FIS_MUTED, fontSize: 12, padding: '4px 10px', cursor: 'pointer', fontFamily: 'inherit' }}>Gizle</button>
          {menu && (
            <div style={{ position: 'absolute', insetInlineEnd: 0, top: 34, background: '#eef2f1', border: `1px solid ${FIS_BORDER}`, borderRadius: 10, boxShadow: '0 8px 24px rgba(30,51,54,0.12)', zIndex: 5, minWidth: 180 }}>
              <button onClick={() => gizle('7gun')} style={menuBtn}>7 gün sonra hatırlat</button>
              <button onClick={() => gizle('kalici')} style={{ ...menuBtn, borderTop: `1px solid ${FIS_BORDER}` }}>Kalıcı gizle</button>
            </div>
          )}
        </div>
      </div>
      <div onClick={() => router.push(item.hedefYol)} style={{ cursor: 'pointer' }}>
        <div style={{ fontSize: 16, fontWeight: 600, color: FIS_INK, fontFamily: CHROME_FONT.serif }}>{item.baslik}</div>
        {item.musteriAd && <div style={{ fontSize: 13, color: FIS_MUTED, marginTop: 2 }}>{item.musteriAd}{tarih ? ` · ${tarih}` : ''}</div>}
        {item.detay.length > 0 && <ul style={{ margin: '8px 0 0', paddingInlineStart: 18, color: FIS_INK, fontSize: 13 }}>{item.detay.slice(0, 4).map((d, i) => <li key={i}>{d}</li>)}</ul>}
        <div style={{ fontSize: 12, color: FIS_VURGU, fontWeight: 600, marginTop: 8 }}>Aç →</div>
      </div>
      {ozet && <div style={{ fontSize: 12, color: FIS_MUTED, marginTop: 10, borderTop: `1px solid ${FIS_BORDER}`, paddingTop: 8 }}>{ozet}</div>}
    </div>
  )
}

const menuBtn: React.CSSProperties = { display: 'block', width: '100%', textAlign: 'start', background: 'transparent', border: 'none', color: FIS_INK, fontSize: 13, padding: '10px 14px', cursor: 'pointer', fontFamily: 'inherit' }
