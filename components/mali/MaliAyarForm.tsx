'use client'
/**
 * MALI-AYARLAR-01 — paylaşılan müşavir-ayar formu. Bir bölümü (profil/asistan/bildirim/kvkk)
 * /api/mali/ayarlar'dan yükler, alanları çizer ve PUT ile kaydeder. Görünüm doktor Ayarlar ile aynı.
 */
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CHROME_RENK as R, CHROME_FONT } from '@/lib/doktor/chromeTheme'

export type AyarAlan = {
  anahtar: string
  etiket: string
  tip: 'metin' | 'uzunMetin' | 'secim' | 'mantik' | 'sayi'
  secenekler?: { deger: string; etiket: string }[]
  aciklama?: string
  birim?: string
}

export function MaliAyarForm({ bolum, baslik, aciklama, alanlar }: { bolum: string; baslik: string; aciklama: string; alanlar: AyarAlan[] }) {
  const router = useRouter()
  const [token, setToken] = useState<string | null>(null)
  const [deger, setDeger] = useState<Record<string, unknown>>({})
  const [durum, setDurum] = useState<'yukleniyor' | 'hazir' | 'kaydediliyor' | 'kaydedildi'>('yukleniyor')
  const [hata, setHata] = useState('')

  useEffect(() => {
    if (typeof window === 'undefined') return
    const raw = localStorage.getItem(Object.keys(localStorage).find((k) => k.includes('auth-token')) || '')
    const s = raw ? JSON.parse(raw) : null
    if (!s?.access_token) { router.push('/giris/mali'); return }
    setToken(s.access_token)
    fetch('/api/mali/ayarlar', { headers: { Authorization: 'Bearer ' + s.access_token } })
      .then((r) => r.json()).then((b) => { setDeger((b?.data?.[bolum] as Record<string, unknown>) || {}); setDurum('hazir') })
      .catch(() => { setHata('Ayarlar yüklenemedi.'); setDurum('hazir') })
  }, [bolum])

  async function kaydet() {
    if (!token) return
    setDurum('kaydediliyor'); setHata('')
    try {
      const r = await fetch('/api/mali/ayarlar', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ bolum, deger }) })
      const b = await r.json().catch(() => ({}))
      if (!r.ok) { setHata(b.error || 'Kaydedilemedi.'); setDurum('hazir'); return }
      setDurum('kaydedildi'); setTimeout(() => setDurum('hazir'), 1800)
    } catch { setHata('Bağlantı hatası.'); setDurum('hazir') }
  }

  const ortak: React.CSSProperties = { width: '100%', padding: '9px 11px', borderRadius: 10, border: `1px solid ${R.border}`, background: '#fff', fontSize: 14, boxSizing: 'border-box', color: R.ink }

  return (
    <div style={{ fontFamily: CHROME_FONT.sans, color: R.ink, maxWidth: 560 }}>
      <a href="/dashboard/mali/ayarlar" style={{ fontSize: 13, color: R.muted, textDecoration: 'none' }}>‹ Ayarlar</a>
      <h1 style={{ fontFamily: CHROME_FONT.serif, fontWeight: 500, fontSize: 28, margin: '8px 0 4px', color: '#2e251d' }}>{baslik}</h1>
      <p style={{ fontSize: 13, color: R.muted, marginBottom: 20 }}>{aciklama}</p>
      {durum === 'yukleniyor' ? (
        <div style={{ fontSize: 13, color: R.muted }}>Yükleniyor…</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {alanlar.map((a) => (
            <label key={a.anahtar} style={{ display: 'block' }}>
              <span style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 4 }}>{a.etiket}{a.birim ? ` (${a.birim})` : ''}</span>
              {a.aciklama && <span style={{ fontSize: 12, color: R.muted, display: 'block', marginBottom: 6 }}>{a.aciklama}</span>}
              {a.tip === 'secim' ? (
                <select value={String(deger[a.anahtar] ?? '')} onChange={(e) => setDeger((p) => ({ ...p, [a.anahtar]: e.target.value }))} style={ortak}>
                  <option value="">Seçin</option>
                  {(a.secenekler || []).map((s) => <option key={s.deger} value={s.deger}>{s.etiket}</option>)}
                </select>
              ) : a.tip === 'uzunMetin' ? (
                <textarea value={String(deger[a.anahtar] ?? '')} onChange={(e) => setDeger((p) => ({ ...p, [a.anahtar]: e.target.value }))} rows={3} style={{ ...ortak, resize: 'vertical' }} />
              ) : a.tip === 'mantik' ? (
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <input type="checkbox" checked={Boolean(deger[a.anahtar])} onChange={(e) => setDeger((p) => ({ ...p, [a.anahtar]: e.target.checked }))} /> Açık
                </label>
              ) : (
                <input type={a.tip === 'sayi' ? 'number' : 'text'} value={String(deger[a.anahtar] ?? '')} onChange={(e) => setDeger((p) => ({ ...p, [a.anahtar]: a.tip === 'sayi' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value }))} style={ortak} />
              )}
            </label>
          ))}
          {hata && <div style={{ fontSize: 13, color: R.warn }}>{hata}</div>}
          <div>
            <button onClick={() => void kaydet()} disabled={durum === 'kaydediliyor'} style={{ padding: '10px 22px', background: durum === 'kaydedildi' ? '#3f7d5a' : R.pine, color: '#fff', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 600, fontSize: 14 }}>
              {durum === 'kaydediliyor' ? 'Kaydediliyor…' : durum === 'kaydedildi' ? '✓ Kaydedildi' : 'Kaydet'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
