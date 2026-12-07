'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { kkegOraniGetir, kkegHesapla, KKEG_RATES } from '@/lib/mali/muhasebe/kkeg'
import { formatTRY } from '@/lib/accounting/ledger/money'

// Binek otomobil gider kısıtlaması (KKEG) — GVK 40/1-5, KVK 11/1-b (7194 s.K.).
export default function KkegPage() {
  const router = useRouter()
  const [matrah, setMatrah] = useState('')
  const [kdvOrani, setKdvOrani] = useState('20')
  const [tarih, setTarih] = useState(new Date().toISOString().slice(0, 10))
  const [sonuc, setSonuc] = useState<ReturnType<typeof kkegHesapla> & { kdvKurus: number; matrahKurus: number } | null>(null)

  function hesapla() {
    const m = Number(matrah)
    if (!m || m <= 0) return
    const matrahKurus = Math.round(m * 100)
    const kdvKurus = Math.round((matrahKurus * Number(kdvOrani)) / 100)
    const oranBp = kkegOraniGetir(tarih)
    const r = kkegHesapla(matrahKurus, kdvKurus, oranBp)
    setSonuc({ ...r, kdvKurus, matrahKurus })
  }

  const oranBp = kkegOraniGetir(tarih)
  const dayanak = KKEG_RATES[0]?.dayanak ?? ''

  return (
    <div style={{ minHeight: '100vh', background: '#F1F5F9', fontFamily: 'system-ui, -apple-system, sans-serif', padding: '24px 16px' }}>
      <div style={{ maxWidth: 560, margin: '0 auto' }}>
        <button onClick={() => router.push('/mali-tools')} style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer', fontSize: 13, marginBottom: 16, padding: 0 }}>← Mali Araçlar</button>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: '#0A1628', margin: '0 0 4px' }}>Binek Araç Gider Kısıtlaması (KKEG)</h1>
        <p style={{ color: '#6B7280', fontSize: 13, margin: '0 0 20px' }}>
          Binek otomobil giderinin en fazla %70&apos;i indirilir; {oranBp / 100}&apos;u kanunen kabul edilmeyen giderdir (KKEG). KKEG kısmına düşen KDV de indirilemez.
        </p>

        <div style={{ background: '#fff', borderRadius: 12, padding: 20, border: '1px solid #E5E7EB' }}>
          <label style={lbl}>Gider matrahı (KDV hariç, ₺)</label>
          <input value={matrah} onChange={(e) => setMatrah(e.target.value)} inputMode="decimal" placeholder="örn. 1000" style={inp} />

          <label style={lbl}>KDV oranı (%)</label>
          <select value={kdvOrani} onChange={(e) => setKdvOrani(e.target.value)} style={inp}>
            <option value="1">%1</option>
            <option value="10">%10</option>
            <option value="20">%20</option>
          </select>

          <label style={lbl}>Belge tarihi</label>
          <input type="date" value={tarih} onChange={(e) => setTarih(e.target.value)} style={inp} />

          <button onClick={hesapla} style={{ width: '100%', padding: '11px 0', background: '#065F46', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 600, fontSize: 14, cursor: 'pointer', marginTop: 8 }}>Hesapla</button>
        </div>

        {oranBp === 0 && (
          <p style={{ color: '#B45309', fontSize: 13, marginTop: 12 }}>Bu tarihte binek araç KKEG oranı tanımlı değil (kısıt 01.01.2020&apos;den itibaren uygulanır).</p>
        )}

        {sonuc && (
          <div style={{ background: '#fff', borderRadius: 12, padding: 20, border: '1px solid #E5E7EB', marginTop: 16 }}>
            <Row k={`İndirilebilir gider (%${100 - oranBp / 100})`} v={formatTRY(sonuc.indirilebilirMatrahKurus)} />
            <Row k={`KKEG gider (%${oranBp / 100})`} v={formatTRY(sonuc.kkegMatrahKurus)} vurgu />
            <Row k="İndirilebilir KDV" v={formatTRY(sonuc.indirilebilirKdvKurus)} />
            <Row k="İndirilemeyen (KKEG) KDV" v={formatTRY(sonuc.kkegKdvKurus)} vurgu />
            <div style={{ borderTop: '1px solid #E5E7EB', marginTop: 10, paddingTop: 10 }}>
              <Row k="Toplam KKEG (689)" v={formatTRY(sonuc.kkegMatrahKurus + sonuc.kkegKdvKurus)} vurgu />
            </div>
            <p style={{ color: '#9CA3AF', fontSize: 11, marginTop: 14, lineHeight: 1.5 }}>Dayanak: {dayanak}. Örnek/hesaplama aracıdır; nihai muhasebe kaydı için mükellef durumunu kontrol edin.</p>
          </div>
        )}
      </div>
    </div>
  )
}

const lbl: React.CSSProperties = { display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', margin: '12px 0 5px' }
const inp: React.CSSProperties = { width: '100%', padding: '9px 11px', border: '1px solid #D1D5DB', borderRadius: 8, fontSize: 14, boxSizing: 'border-box' }

function Row({ k, v, vurgu }: { k: string; v: string; vurgu?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0' }}>
      <span style={{ fontSize: 13, color: '#6B7280' }}>{k}</span>
      <span style={{ fontSize: 14, fontWeight: 700, color: vurgu ? '#B91C1C' : '#0A1628' }}>{v}</span>
    </div>
  )
}
