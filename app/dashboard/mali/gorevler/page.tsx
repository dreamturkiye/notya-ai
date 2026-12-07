'use client'
export const dynamic = 'force-dynamic'
/**
 * MALI-GOREV-01 — Görevler ekranı: ofis görev listesi (insan/büro görevleri), yeni görev ekleme,
 * tamamlama ve (müşavir için) atama. Sekreter yalnız kendisine atanmış görevleri, kendi mükellef
 * kapsamında görür (API rol + kapsam ile sınırlar). Auto görevlerde Derya taslak mesajı hazırdır.
 * Türkiye only.
 */
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

type Gorev = {
  id: string; musteri_id: string | null; tur: string; baslik: string; aciklama: string | null
  atanan_personel_id: string | null; kaynak: string; oncelik: number; durum: string
  son_tarih: string | null; taslak_mesaj: string | null
}
type Musteri = { id: string; sirket_adi?: string; yetkili_kisi?: string }

const TUR_ETIKET: Record<string, string> = {
  ara: 'Mükellefi ara', portal_link_gonder: 'Portal linki gönder', belge_topla: 'Belge topla',
  z_raporu: 'Z raporu iste', fis: 'Fiş işle', ekstre: 'Ekstre işle', mutabakat: 'Mutabakat', genel: 'Genel görev',
}
const DURUM_RENK: Record<string, { c: string; bg: string; ad: string }> = {
  bekliyor: { c: '#B45309', bg: '#FFFBEB', ad: 'Bekliyor' },
  gecikti: { c: '#B91C1C', bg: '#FEF2F2', ad: 'Gecikti' },
  yapildi: { c: '#1E6F3C', bg: '#F0FDF4', ad: 'Yapıldı' },
  iptal: { c: '#6b7280', bg: '#f3f4f6', ad: 'İptal' },
}

function token(): string | null {
  try { const raw = localStorage.getItem(Object.keys(localStorage).find((k) => k.includes('auth-token')) || ''); return raw ? JSON.parse(raw).access_token : null } catch { return null }
}

export default function GorevlerPage() {
  const router = useRouter()
  const [gorevler, setGorevler] = useState<Gorev[]>([])
  const [musteriler, setMusteriler] = useState<Musteri[]>([])
  const [rol, setRol] = useState('musavir')
  const [loading, setLoading] = useState(true)
  const [mesgul, setMesgul] = useState<string | null>(null)
  const [hepsi, setHepsi] = useState(false)
  const [form, setForm] = useState<{ ac: boolean; baslik: string; tur: string; musteri_id: string; son_tarih: string }>({ ac: false, baslik: '', tur: 'genel', musteri_id: '', son_tarih: '' })

  useEffect(() => { void load() }, [hepsi])
  async function load() {
    const t = token(); if (!t) { router.push('/giris/mali'); return }
    setLoading(true)
    try {
      const [gr, mr] = await Promise.all([
        fetch('/api/mali/gorev' + (hepsi ? '?hepsi=1' : ''), { headers: { Authorization: 'Bearer ' + t }, cache: 'no-store' }),
        fetch('/api/mali/musteriler', { headers: { Authorization: 'Bearer ' + t }, cache: 'no-store' }),
      ])
      const gd = await gr.json(); const md = await mr.json()
      setGorevler(Array.isArray(gd?.data) ? gd.data : [])
      if (gd?.rol) setRol(gd.rol)
      setMusteriler(Array.isArray(md?.data) ? md.data : [])
    } catch { /* boş liste */ }
    setLoading(false)
  }

  async function durumDegistir(id: string, durum: string) {
    const t = token(); if (!t) return
    setMesgul(id)
    await fetch('/api/mali/gorev', { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ id, durum }) })
    setMesgul(null); await load()
  }

  async function olustur() {
    const t = token(); if (!t) return
    if (!form.baslik.trim()) { alert('Görev başlığı gerekli.'); return }
    setMesgul('yeni')
    const res = await fetch('/api/mali/gorev', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t },
      body: JSON.stringify({ baslik: form.baslik.trim(), tur: form.tur, musteri_id: form.musteri_id || null, son_tarih: form.son_tarih || null }),
    })
    const d = await res.json()
    setMesgul(null)
    if (!res.ok) { alert(d?.error || 'Görev eklenemedi.'); return }
    setForm({ ac: false, baslik: '', tur: 'genel', musteri_id: '', son_tarih: '' })
    await load()
  }

  const musteriAd = (id: string | null) => {
    if (!id) return 'Ofis görevi'
    const m = musteriler.find((x) => x.id === id); return m?.sirket_adi || m?.yetkili_kisi || 'Mükellef'
  }

  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: '20px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
        <button onClick={() => router.push('/dashboard/mali/takvim')} style={{ background: '#fff', border: '1px solid #e7ddcb', color: '#5b4f42', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 13 }}>← Takvim</button>
        <span style={{ fontWeight: 800, fontSize: 18, color: '#3b2e24' }}>Görevler</span>
        <button onClick={() => setForm((f) => ({ ...f, ac: !f.ac }))} style={{ marginInlineStart: 'auto', background: '#54162B', border: 'none', color: '#fff', borderRadius: 8, padding: '7px 14px', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>{form.ac ? 'Kapat' : '+ Yeni görev'}</button>
      </div>
      <div style={{ fontSize: 13, color: '#8b7d70', marginBottom: 14 }}>Büro görevleri — arama, belge toplama, portal linki, hazırlık. Otomatik görevlerde Derya’nın hazırladığı mükellef mesajı hazırdır.</div>

      {form.ac && (
        <div style={{ background: '#fff', border: '1px solid #e7ddcb', borderRadius: 12, padding: 14, marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input value={form.baslik} onChange={(e) => setForm((f) => ({ ...f, baslik: e.target.value }))} placeholder="Görev başlığı" style={{ border: '1px solid #e7ddcb', borderRadius: 8, padding: '9px 11px', fontSize: 14, fontFamily: 'inherit' }} />
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <select value={form.tur} onChange={(e) => setForm((f) => ({ ...f, tur: e.target.value }))} style={{ flex: '1 1 180px', border: '1px solid #e7ddcb', borderRadius: 8, padding: '9px 11px', fontSize: 14, fontFamily: 'inherit' }}>
              {Object.entries(TUR_ETIKET).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select value={form.musteri_id} onChange={(e) => setForm((f) => ({ ...f, musteri_id: e.target.value }))} style={{ flex: '1 1 180px', border: '1px solid #e7ddcb', borderRadius: 8, padding: '9px 11px', fontSize: 14, fontFamily: 'inherit' }}>
              <option value="">Mükellef (opsiyonel)</option>
              {musteriler.map((m) => <option key={m.id} value={m.id}>{m.sirket_adi || m.yetkili_kisi || 'Mükellef'}</option>)}
            </select>
            <input type="date" value={form.son_tarih} onChange={(e) => setForm((f) => ({ ...f, son_tarih: e.target.value }))} style={{ flex: '1 1 150px', border: '1px solid #e7ddcb', borderRadius: 8, padding: '9px 11px', fontSize: 14, fontFamily: 'inherit' }} />
          </div>
          <button onClick={() => void olustur()} disabled={mesgul === 'yeni'} style={{ alignSelf: 'flex-start', background: '#54162B', border: 'none', color: '#fff', borderRadius: 8, padding: '8px 18px', cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>{mesgul === 'yeni' ? 'Ekleniyor…' : 'Görev ekle'}</button>
        </div>
      )}

      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13, color: '#5b4f42', marginBottom: 12, cursor: 'pointer' }}>
        <input type="checkbox" checked={hepsi} onChange={(e) => setHepsi(e.target.checked)} /> Yapılanları ve iptalleri de göster
      </label>

      {loading ? <div style={{ textAlign: 'center', padding: 50, color: '#8b7d70' }}>Yükleniyor…</div>
        : gorevler.length === 0 ? <div style={{ textAlign: 'center', padding: 50, background: '#fff', borderRadius: 12, border: '1px solid #e7ddcb', color: '#8b7d70' }}>Görev yok.</div>
        : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {gorevler.map((g) => {
              const r = DURUM_RENK[g.durum] || DURUM_RENK.bekliyor
              const acik = g.durum === 'bekliyor' || g.durum === 'gecikti'
              return (
                <div key={g.id} style={{ background: '#fff', border: '1px solid #e7ddcb', borderLeft: `4px solid ${r.c}`, borderRadius: 12, padding: '13px 15px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14.5, color: '#3b2e24' }}>{g.baslik}</div>
                      <div style={{ fontSize: 12.5, color: '#8b7d70', marginTop: 2 }}>{TUR_ETIKET[g.tur] || g.tur} · {musteriAd(g.musteri_id)}{g.son_tarih ? ` · Son: ${new Date(g.son_tarih).toLocaleDateString('tr-TR')}` : ''}{g.kaynak !== 'manual' ? ` · ${g.kaynak === 'derya' ? 'Derya' : 'otomatik'}` : ''}</div>
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: r.c, background: r.bg, borderRadius: 6, padding: '2px 8px', whiteSpace: 'nowrap' }}>{r.ad}</span>
                  </div>
                  {g.aciklama && <div style={{ fontSize: 13, color: '#5b4f42', marginTop: 8, whiteSpace: 'pre-wrap' }}>{g.aciklama}</div>}
                  {g.taslak_mesaj && (
                    <details style={{ marginTop: 8 }}>
                      <summary style={{ fontSize: 12.5, color: '#54162B', cursor: 'pointer', fontWeight: 600 }}>Mükellefe taslak mesaj</summary>
                      <div style={{ fontSize: 13, color: '#3b2e24', background: '#faf6ee', border: '1px solid #e7ddcb', borderRadius: 8, padding: 10, marginTop: 6, whiteSpace: 'pre-wrap' }}>{g.taslak_mesaj}</div>
                    </details>
                  )}
                  <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                    {acik && <button onClick={() => void durumDegistir(g.id, 'yapildi')} disabled={mesgul === g.id} style={{ background: '#1E6F3C', border: 'none', color: '#fff', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>Yapıldı</button>}
                    {acik && <button onClick={() => void durumDegistir(g.id, 'iptal')} disabled={mesgul === g.id} style={{ background: '#fff', border: '1px solid #e7ddcb', color: '#6b7280', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', fontSize: 13 }}>İptal</button>}
                    {g.durum === 'yapildi' && <button onClick={() => void durumDegistir(g.id, 'bekliyor')} disabled={mesgul === g.id} style={{ background: '#fff', border: '1px solid #e7ddcb', color: '#5b4f42', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', fontSize: 13 }}>Geri aç</button>}
                  </div>
                </div>
              )
            })}
          </div>
        )}
    </div>
  )
}
