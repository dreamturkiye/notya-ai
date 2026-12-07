"use client"
export const dynamic = "force-dynamic"
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import DeryaHafiza from '@/components/mali/DeryaHafiza'

function tokenAl(): string | null {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(Object.keys(localStorage).find(k => k.includes('auth-token')) || '') : null
    return raw ? JSON.parse(raw).access_token : null
  } catch { return null }
}

type Istisna = { belgeId: string; tur: string; istisna: string; mesaj: string }
type Ozet = { cumleler: string[]; istisnalar: Istisna[]; aksiyonlar: string[]; zaman: { etiket: string; toplamDakika: number }; toplamBelge: number }
type BankaSatir = { tarih: string | null; aciklama: string; tutar: string; kategori: string; durum: string; fark: boolean; mukellefeSor: boolean }

export default function SihirliUcluPage() {
  const router = useRouter()
  const [donem, setDonem] = useState(new Date().toISOString().slice(0, 7))
  const [ozet, setOzet] = useState<Ozet | null>(null)
  const [yukleniyor, setYukleniyor] = useState(false)
  const [banka, setBanka] = useState<{ mesaj: string; satirlar: BankaSatir[]; ozet: Record<string, unknown> } | null>(null)
  const [bankaHata, setBankaHata] = useState<string | null>(null)
  const dosyaRef = useRef<HTMLInputElement>(null)

  async function feedYukle() {
    const token = tokenAl()
    if (!token) { router.push('/giris/mali'); return }
    setYukleniyor(true)
    try {
      const r = await fetch('/api/mali/sihirli-uclu', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ donem }) })
      const d = await r.json()
      if (d.success) setOzet(d)
    } finally { setYukleniyor(false) }
  }

  useEffect(() => { feedYukle() /* eslint-disable-line react-hooks/exhaustive-deps */ }, [])

  async function ekstreGonder() {
    const token = tokenAl()
    if (!token) { router.push('/giris/mali'); return }
    const f = dosyaRef.current?.files?.[0]
    if (!f) { alert('Banka/POS ekstresi seçin (MT940, Excel veya CSV)'); return }
    setBankaHata(null); setBanka(null)
    const form = new FormData()
    form.append('file', f); form.append('donem', donem)
    const r = await fetch('/api/mali/banka-eslesme', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form })
    const d = await r.json()
    if (d.success) setBanka(d); else setBankaHata(d.error || 'Ekstre işlenemedi')
  }

  return (
    <div style={{ maxWidth: 920, margin: '0 auto', padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontSize: 24, marginBottom: 4 }}>Sihirli Üçlü — Z Raporu · Fiş · Banka</h1>
      <p style={{ color: '#555', marginTop: 0 }}>Derya belgeleri kendi işler, yalnızca istisnaları ve onayları size getirir.</p>

      <DeryaHafiza />

      <div style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '16px 0' }}>
        <label>Dönem:</label>
        <input type="month" value={donem} onChange={e => setDonem(e.target.value)} style={{ padding: 6 }} />
        <button onClick={feedYukle} disabled={yukleniyor} style={{ padding: '6px 14px' }}>{yukleniyor ? 'Yükleniyor…' : 'Yenile'}</button>
      </div>

      {ozet && (
        <section style={{ border: '1px solid #e2e2e2', borderRadius: 10, padding: 16, marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <h2 style={{ fontSize: 18, margin: 0 }}>Derya'nın özeti</h2>
            {ozet.zaman?.toplamDakika > 0 && (
              <span style={{ background: '#1B4332', color: '#fff', borderRadius: 20, padding: '4px 12px', fontSize: 13 }}>
                ⏱ ~{ozet.zaman.etiket} kazandırdım (tahmini)
              </span>
            )}
          </div>
          <ul style={{ lineHeight: 1.7 }}>{ozet.cumleler.map((c, i) => <li key={i}>{c}</li>)}</ul>

          {ozet.istisnalar.length > 0 && (
            <>
              <h3 style={{ fontSize: 15, marginBottom: 6 }}>Dikkatinizi bekleyenler</h3>
              <div style={{ display: 'grid', gap: 6 }}>
                {ozet.istisnalar.map((x, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', background: x.istisna === 'eksik_belge' ? '#FEF2F2' : '#FFFBEB', border: '1px solid #eee', borderRadius: 8, padding: '8px 10px', fontSize: 13 }}>
                    <span>{x.mesaj}</span>
                    {x.tur !== 'z_raporu' && x.istisna !== 'eksik_belge' && (
                      <button onClick={() => fisTaslakGoster(x.belgeId)} style={{ marginLeft: 'auto', fontSize: 12, padding: '3px 8px' }}>Fiş taslağını gör</button>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {ozet.aksiyonlar.length > 0 && (
            <div style={{ marginTop: 12 }}>
              {ozet.aksiyonlar.map((a, i) => <div key={i} style={{ fontStyle: 'italic', color: '#4C1D95' }}>💬 {a}</div>)}
            </div>
          )}
        </section>
      )}

      <section style={{ border: '1px solid #e2e2e2', borderRadius: 10, padding: 16 }}>
        <h2 style={{ fontSize: 18, marginTop: 0 }}>Banka / POS ekstresi mutabakatı</h2>
        <p style={{ color: '#555', fontSize: 13, marginTop: 0 }}>MT940, Excel veya CSV yükleyin — Derya satırları sınıflandırıp Z raporu / fatura / fiş ile eşleştirir, farkları kırmızı gösterir.</p>
        <div style={{ display: 'flex', gap: 8 }}>
          <input ref={dosyaRef} type="file" accept=".xlsx,.xls,.csv,.sta,.mt940,.940,.txt" />
          <button onClick={ekstreGonder} style={{ padding: '6px 14px' }}>Eşleştir</button>
        </div>
        {bankaHata && <p style={{ color: '#B4182D' }}>{bankaHata}</p>}
        {banka && (
          <>
            <p style={{ fontWeight: 600 }}>{banka.mesaj}</p>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead><tr style={{ textAlign: 'left', borderBottom: '2px solid #ddd' }}><th>Tarih</th><th>Açıklama</th><th>Tutar</th><th>Kategori</th><th>Durum</th></tr></thead>
              <tbody>
                {banka.satirlar.map((s, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid #f0f0f0', background: s.fark ? '#FEF2F2' : s.mukellefeSor ? '#FFFBEB' : 'transparent' }}>
                    <td>{s.tarih}</td><td>{s.aciklama}</td><td style={{ textAlign: 'right' }}>{s.tutar}</td>
                    <td>{s.kategori}</td>
                    <td style={{ color: s.fark ? '#B4182D' : '#1B4332' }}>{s.mukellefeSor ? 'Mükellefe sor' : s.durum === 'eslesti' ? 'Eşleşti' : s.durum === 'coklu' ? 'Çoklu' : 'Eşleşmedi'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>
    </div>
  )

  async function fisTaslakGoster(belgeId: string) {
    const token = tokenAl()
    if (!token) return
    const r = await fetch('/api/mali/fis-taslak', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ belgeId }) })
    const d = await r.json()
    if (d.error) { alert(d.error); return }
    const lines = (d.fis?.satirlar || []).map((s: { hesapKodu: string; hesapAdi: string; borc: string; alacak: string }) => `${s.hesapKodu} ${s.hesapAdi}  B:${s.borc}  A:${s.alacak}`).join('\n')
    alert(`Hesap: ${d.hesapKodu || '—'}\n${d.kkeg?.uygulandi ? `KKEG: ${d.kkeg.plaka} (%${d.kkeg.oranBp / 100})\n` : ''}\n${lines}\n\nDenge: ${d.fis?.borcToplam} = ${d.fis?.alacakToplam}`)
  }
}
