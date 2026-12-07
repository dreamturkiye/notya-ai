"use client"
import { useEffect, useState } from 'react'

type Kayit = { kategori: string; anahtar: string; deger: string }
type Hafiza = {
  seans: number
  asama: string
  asamaEtiket: string
  meslektasMi: boolean
  bildiklerim: Kayit[]
  izlediklerim: Kayit[]
  stilProfili: string | null
}

function tokenAl(): string | null {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(Object.keys(localStorage).find(k => k.includes('auth-token')) || '') : null
    return raw ? JSON.parse(raw).access_token : null
  } catch { return null }
}

/**
 * Derya'nın "sizi tanıyorum" paneli — paylaşılan Ayşe hafıza motorundan okunur. ~10. oturumda
 * MESLEKTAŞ olur; öğrendiği hitap/üslup/tercihleri görünür kılar.
 */
export default function DeryaHafiza() {
  const [h, setH] = useState<Hafiza | null>(null)

  useEffect(() => {
    const token = tokenAl()
    if (!token) return
    fetch('/api/mali/derya-hafiza', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => { if (d.success) setH(d) })
      .catch(() => {})
  }, [])

  if (!h) return null
  const renk = h.meslektasMi ? '#0F766E' : h.asama === 'alisma' ? '#1e3a5f' : '#64748B'

  return (
    <section style={{ border: '1px solid #e2e2e2', borderRadius: 10, padding: 16, marginBottom: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
        <div style={{ width: 36, height: 36, borderRadius: '50%', background: renk, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>D</div>
        <div>
          <div style={{ fontWeight: 700 }}>Derya — {h.asamaEtiket}</div>
          <div style={{ fontSize: 12, color: '#64748B' }}>{h.seans}. oturum{h.meslektasMi ? ' · sizi tanıyorum' : ''}</div>
        </div>
      </div>

      {h.bildiklerim.length > 0 ? (
        <>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Sizin hakkınızda bildiklerim</div>
          <ul style={{ margin: 0, paddingInlineStart: 18, fontSize: 13, lineHeight: 1.7 }}>
            {h.bildiklerim.slice(0, 8).map((k, i) => <li key={i}><span style={{ color: '#64748B' }}>[{k.kategori}]</span> {k.deger}</li>)}
          </ul>
        </>
      ) : (
        <div style={{ fontSize: 13, color: '#64748B' }}>Henüz sizi tanımaya başlıyorum — çalıştıkça hitap, üslup ve tercihlerinizi öğreneceğim.</div>
      )}

      {h.stilProfili && <div style={{ marginTop: 8, fontSize: 12, color: '#4C1D95' }}>Üslup: {h.stilProfili}</div>}
      {h.izlediklerim.length > 0 && (
        <div style={{ marginTop: 8, fontSize: 12, color: '#94A3B8' }}>İzlediğim (henüz kesin değil): {h.izlediklerim.slice(0, 4).map(k => k.anahtar).join(', ')}</div>
      )}
    </section>
  )
}
