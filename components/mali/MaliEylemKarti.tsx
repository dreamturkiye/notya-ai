'use client'
/**
 * MALI-DERYA-EYLEM-01 — Derya'nın onay kartı (müşavir ONAYLAR). core EylemKarti'nin mali karşılığı,
 * mükellef-ortak ve sade. Kart saf bir renderer'dır: alan/etiket/zorunlu metası öneriyle gelir.
 * Kaydet → POST /api/mali/eylem (onayla); Vazgeç → vazgec; başarıdan sonra "Geri al" (24 saat, T1).
 */
import { useState } from 'react'
import { CHROME_RENK as R } from '@/lib/doktor/chromeTheme'

type Alan = { anahtar: string; etiket: string; tip: string; birim?: string; secenekler?: { deger: string; etiket: string }[] }
export interface MaliOneriKart {
  id: string
  eylem_anahtar: string
  etiket: string
  kademe: 'T1' | 'T2'
  veri: Record<string, unknown>
  eksik_alanlar: string[]
  uyarilar: string[]
  alanlar: Alan[]
  zorunlu: string[]
}

export function MaliEylemKarti({ oneri, token, onBitti }: { oneri: MaliOneriKart; token: string; onBitti?: (durum: 'onaylandi' | 'vazgecildi') => void }) {
  const [veri, setVeri] = useState<Record<string, unknown>>({ ...oneri.veri })
  const [durum, setDurum] = useState<'taslak' | 'kaydediliyor' | 'onaylandi' | 'vazgecildi'>('taslak')
  const [hata, setHata] = useState('')
  const [sonuc, setSonuc] = useState<{ etiket?: string; yol?: string } | null>(null)
  const [geriAlindi, setGeriAlindi] = useState(false)

  const eksik = new Set(oneri.eksik_alanlar)
  const bosZorunlu = oneri.zorunlu.filter((k) => { const v = veri[k]; return v === undefined || v === null || v === '' })

  async function karar(adim: 'onayla' | 'vazgec') {
    setHata(''); setDurum('kaydediliyor')
    try {
      const r = await fetch('/api/mali/eylem', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ adim, oneriId: oneri.id, duzeltmeler: adim === 'onayla' ? veri : undefined }) })
      const b = await r.json().catch(() => ({}))
      if (!r.ok) { setHata(b.error || 'İşlem tamamlanamadı.'); setDurum('taslak'); return }
      if (adim === 'onayla') { setSonuc(b.sonuc?.ilgiliSekme || null); setDurum('onaylandi'); onBitti?.('onaylandi') }
      else { setDurum('vazgecildi'); onBitti?.('vazgecildi') }
    } catch { setHata('Bağlantı hatası.'); setDurum('taslak') }
  }

  async function geriAl() {
    setHata('')
    try {
      const r = await fetch('/api/mali/eylem', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ adim: 'geri_al', oneriId: oneri.id }) })
      const b = await r.json().catch(() => ({}))
      if (!r.ok) { setHata(b.error || 'Geri alınamadı.'); return }
      setGeriAlindi(true)
    } catch { setHata('Bağlantı hatası.') }
  }

  const kutu: React.CSSProperties = { background: '#FFFFFF', border: `1px solid ${R.border}`, borderRadius: 14, padding: 14, maxWidth: 420, boxShadow: '0 8px 18px rgba(58,44,34,0.05)' }

  if (durum === 'vazgecildi') return <div style={{ ...kutu, color: R.muted, fontSize: 13 }}>Vazgeçildi — {oneri.etiket}.</div>
  if (durum === 'onaylandi') return (
    <div style={{ ...kutu, borderColor: '#3f7d5a' }}>
      <div style={{ fontSize: 14, fontWeight: 700, color: '#2f4334' }}>✓ Kaydedildi — {oneri.etiket}</div>
      {sonuc?.yol && !geriAlindi && <a href={sonuc.yol} style={{ fontSize: 12, color: R.pine, marginTop: 6, display: 'inline-block' }}>{sonuc.etiket} ›</a>}
      {!geriAlindi ? (
        <button onClick={() => void geriAl()} style={{ marginInlineStart: 10, fontSize: 12, color: R.muted, background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>Geri al</button>
      ) : <div style={{ fontSize: 12, color: R.muted, marginTop: 6 }}>Geri alındı.</div>}
      {hata && <div style={{ fontSize: 12, color: R.warn, marginTop: 6 }}>{hata}</div>}
    </div>
  )

  return (
    <div style={kutu}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <span style={{ fontSize: 14, fontWeight: 700, color: R.ink }}>{oneri.etiket}</span>
        <span style={{ fontSize: 10, color: R.muted, border: `1px solid ${R.border}`, borderRadius: 6, padding: '1px 6px' }}>{oneri.kademe === 'T2' ? 'Değişiklik' : 'Yeni kayıt'}</span>
      </div>
      {oneri.uyarilar.map((u, i) => (
        <div key={i} style={{ fontSize: 12, color: '#8a5a1a', background: '#FBF3E3', border: '1px solid #EBD9B6', borderRadius: 8, padding: '6px 9px', marginBottom: 8 }}>{u}</div>
      ))}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {oneri.alanlar.map((a) => {
          const bos = eksik.has(a.anahtar)
          const deger = veri[a.anahtar]
          const ortak: React.CSSProperties = { width: '100%', padding: '7px 9px', borderRadius: 8, border: `1px solid ${bos ? '#E3B341' : R.border}`, background: bos ? '#FEFBF0' : '#fff', fontSize: 13, boxSizing: 'border-box', color: R.ink }
          return (
            <label key={a.anahtar} style={{ display: 'block' }}>
              <span style={{ fontSize: 11, color: R.muted, display: 'block', marginBottom: 3 }}>{a.etiket}{oneri.zorunlu.includes(a.anahtar) ? ' *' : ''}{a.birim ? ` (${a.birim})` : ''}</span>
              {a.tip === 'secim' ? (
                <select value={String(deger ?? '')} onChange={(e) => setVeri((p) => ({ ...p, [a.anahtar]: e.target.value }))} style={ortak}>
                  <option value="">Seçin</option>
                  {(a.secenekler || []).map((s) => <option key={s.deger} value={s.deger}>{s.etiket}</option>)}
                </select>
              ) : a.tip === 'uzunMetin' ? (
                <textarea value={String(deger ?? '')} onChange={(e) => setVeri((p) => ({ ...p, [a.anahtar]: e.target.value }))} rows={2} style={{ ...ortak, resize: 'vertical' }} />
              ) : a.tip === 'mantik' ? (
                <input type="checkbox" checked={Boolean(deger)} onChange={(e) => setVeri((p) => ({ ...p, [a.anahtar]: e.target.checked }))} />
              ) : (
                <input type={a.tip === 'tarih' ? 'date' : a.tip === 'sayi' ? 'number' : 'text'} value={String(deger ?? '')} onChange={(e) => setVeri((p) => ({ ...p, [a.anahtar]: a.tip === 'sayi' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value }))} style={ortak} />
              )}
            </label>
          )
        })}
      </div>
      {hata && <div style={{ fontSize: 12, color: R.warn, marginTop: 8 }}>{hata}</div>}
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button disabled={durum === 'kaydediliyor' || bosZorunlu.length > 0} onClick={() => void karar('onayla')} style={{ flex: 1, padding: '9px', background: bosZorunlu.length ? R.border : R.pine, color: '#fff', border: 'none', borderRadius: 8, cursor: bosZorunlu.length ? 'not-allowed' : 'pointer', fontWeight: 600, fontSize: 13 }}>{durum === 'kaydediliyor' ? 'Kaydediliyor...' : 'Kaydet'}</button>
        <button disabled={durum === 'kaydediliyor'} onClick={() => void karar('vazgec')} style={{ padding: '9px 16px', background: '#EFE9DC', color: R.ink, border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13 }}>Vazgeç</button>
      </div>
      {bosZorunlu.length > 0 && <div style={{ fontSize: 11, color: R.muted, marginTop: 6 }}>Kaydetmeden önce sarı alanları doldurun.</div>}
    </div>
  )
}
