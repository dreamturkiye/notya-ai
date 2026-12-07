'use client'

/**
 * MALI-FISILTI-01 — "Derya fısıldıyor": the mali proactive whisper card, the mali analogue of the
 * doctor's NotyaFisildiyor. One most-urgent item at a time (beyan/belge/onay/iş/mevzuat), cream/pine,
 * with "Gizle" / "7 gün sonra hatırlat" (reused fact-bound hide — the item returns when the fact
 * changes and self-clears when resolved). Calls /api/mali/fisilti. Müşavir-scoped by the token.
 */
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CHROME_RENK, CHROME_FONT } from '@/lib/doktor/chromeTheme'

const R = CHROME_RENK
type Item = { id: string; kaynak: string; musteriId: string; musteriAd: string; baslik: string; detay: string[]; enErkenTarih: string | null; hedefYol: string; toplamBekleyen: number }

const KAYNAK_RENK: Record<string, string> = { beyan: R.warn, is: R.warn, onay: R.gold, belge: R.pine, mevzuat: R.muted }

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

  const renk = KAYNAK_RENK[item.kaynak] || R.pine
  const tarih = item.enErkenTarih ? new Date(item.enErkenTarih).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : ''

  return (
    <div style={{ background: R.paper, border: `1px solid ${R.border}`, borderInlineStart: `4px solid ${renk}`, borderRadius: 14, padding: '16px 18px', marginBottom: 16, fontFamily: CHROME_FONT.sans }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: renk, letterSpacing: 0.3 }}>DERYA FISILDIYOR{toplam > 1 ? ` · ${toplam} bekleyen` : ''}</div>
        <div style={{ position: 'relative' }}>
          <button onClick={() => setMenu(v => !v)} disabled={mesgul} style={{ background: 'transparent', border: `1px solid ${R.border}`, borderRadius: 999, color: R.muted, fontSize: 12, padding: '4px 10px', cursor: 'pointer', fontFamily: 'inherit' }}>Gizle</button>
          {menu && (
            <div style={{ position: 'absolute', insetInlineEnd: 0, top: 34, background: R.paper, border: `1px solid ${R.border}`, borderRadius: 10, boxShadow: '0 8px 24px rgba(58,44,34,0.12)', zIndex: 5, minWidth: 180 }}>
              <button onClick={() => gizle('7gun')} style={menuBtn}>7 gün sonra hatırlat</button>
              <button onClick={() => gizle('kalici')} style={{ ...menuBtn, borderTop: `1px solid ${R.border}` }}>Kalıcı gizle</button>
            </div>
          )}
        </div>
      </div>
      <div onClick={() => router.push(item.hedefYol)} style={{ cursor: 'pointer' }}>
        <div style={{ fontSize: 16, fontWeight: 600, color: R.ink, fontFamily: CHROME_FONT.serif }}>{item.baslik}</div>
        {item.musteriAd && <div style={{ fontSize: 13, color: R.muted, marginTop: 2 }}>{item.musteriAd}{tarih ? ` · ${tarih}` : ''}</div>}
        {item.detay.length > 0 && <ul style={{ margin: '8px 0 0', paddingInlineStart: 18, color: R.ink, fontSize: 13 }}>{item.detay.slice(0, 4).map((d, i) => <li key={i}>{d}</li>)}</ul>}
        <div style={{ fontSize: 12, color: R.pine, fontWeight: 600, marginTop: 8 }}>Aç →</div>
      </div>
      {ozet && <div style={{ fontSize: 12, color: R.muted, marginTop: 10, borderTop: `1px solid ${R.border}`, paddingTop: 8 }}>{ozet}</div>}
    </div>
  )
}

const menuBtn: React.CSSProperties = { display: 'block', width: '100%', textAlign: 'start', background: 'transparent', border: 'none', color: '#3b2e24', fontSize: 13, padding: '10px 14px', cursor: 'pointer', fontFamily: 'inherit' }
