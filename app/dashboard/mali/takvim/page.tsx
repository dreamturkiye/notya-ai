'use client'
export const dynamic = 'force-dynamic'
/**
 * MALI-TAKVIM-01 — Takvim panosu (Bugün · Bu Hafta · Bu Ay). Read-only aggregation over the office's
 * existing facts (/api/mali/takvim-pano): beyan son günleri (per-mükellef durum), eksik belgeler, onay
 * bekleyenler, personel görevleri, mevzuat ve Türkiye resmî tatilleri. Renkli, önceliğe göre sıralı;
 * bir kaleme tıklamak ilgili Müşteri Dosyası / onay / görev ekranına gider. Türkiye only.
 */
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

type Oge = {
  id: string; kaynak: string; tarih: string | null; baslik: string; altBaslik?: string
  musteriId: string | null; durum?: string; renk: 'kritik' | 'uyari' | 'normal' | 'bilgi'; oncelik: number; gun?: number; hedefYol: string
}
type Pano = { bugun: Oge[]; buHafta: Oge[]; buAy: Oge[]; toplam: number; ozet: string }

const RENK: Record<string, { c: string; bg: string }> = {
  kritik: { c: '#B91C1C', bg: '#FEF2F2' },
  uyari: { c: '#B45309', bg: '#FFFBEB' },
  normal: { c: '#1E6F3C', bg: '#F0FDF4' },
  bilgi: { c: '#5b4f42', bg: '#faf6ee' },
}
const KAYNAK_ETIKET: Record<string, string> = { beyan: 'Beyan', belge: 'Belge', onay: 'Onay', gorev: 'Görev', mevzuat: 'Mevzuat', tatil: 'Tatil' }

function token(): string | null {
  try { const raw = localStorage.getItem(Object.keys(localStorage).find((k) => k.includes('auth-token')) || ''); return raw ? JSON.parse(raw).access_token : null } catch { return null }
}

export default function TakvimPage() {
  const router = useRouter()
  const [pano, setPano] = useState<Pano | null>(null)
  const [loading, setLoading] = useState(true)
  const [hata, setHata] = useState('')

  useEffect(() => { void load() }, [])
  async function load() {
    const t = token()
    if (!t) { router.push('/giris/mali'); return }
    setLoading(true); setHata('')
    try {
      const res = await fetch('/api/mali/takvim-pano', { headers: { Authorization: 'Bearer ' + t }, cache: 'no-store' })
      const data = await res.json()
      if (!res.ok) { setHata(data?.error || 'Takvim yüklenemedi.'); setPano(null) }
      else setPano(data as Pano)
    } catch { setHata('Takvim yüklenemedi.') }
    setLoading(false)
  }

  function kart(o: Oge) {
    const r = RENK[o.renk] || RENK.normal
    const gun = o.gun
    const gunMetni = gun === undefined ? '' : gun < 0 ? `${Math.abs(gun)} gün geçti` : gun === 0 ? 'Bugün' : gun === 1 ? 'Yarın' : `${gun} gün`
    return (
      <button key={o.id} onClick={() => router.push(o.hedefYol)}
        style={{ textAlign: 'start', background: '#fff', border: '1px solid #e7ddcb', borderLeft: `4px solid ${r.c}`, borderRadius: 12, padding: '12px 14px', cursor: 'pointer', fontFamily: 'inherit', display: 'flex', flexDirection: 'column', gap: 4, width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 0.4, color: r.c, background: r.bg, borderRadius: 6, padding: '2px 7px' }}>{KAYNAK_ETIKET[o.kaynak] || o.kaynak}</span>
          {gunMetni && <span style={{ fontSize: 12, fontWeight: 700, color: r.c }}>{gunMetni}</span>}
        </div>
        <div style={{ fontWeight: 700, fontSize: 14, color: '#3b2e24' }}>{o.baslik}</div>
        {o.altBaslik && <div style={{ fontSize: 12.5, color: '#8b7d70' }}>{o.altBaslik}</div>}
        {o.durum && <div style={{ fontSize: 12, color: r.c, fontWeight: 600 }}>{o.durum}</div>}
      </button>
    )
  }

  function kolon(baslik: string, ogeler: Oge[]) {
    return (
      <section style={{ flex: '1 1 300px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#3b2e24' }}>{baslik}</h2>
          <span style={{ fontSize: 12, color: '#8b7d70', background: '#f2ece0', borderRadius: 999, padding: '1px 9px', fontWeight: 600 }}>{ogeler.length}</span>
        </div>
        {ogeler.length === 0
          ? <div style={{ fontSize: 13, color: '#a99e90', background: '#fff', border: '1px dashed #e7ddcb', borderRadius: 10, padding: '14px' }}>Bekleyen yok</div>
          : ogeler.map(kart)}
      </section>
    )
  }

  return (
    <div style={{ maxWidth: 1040, margin: '0 auto', padding: '20px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
        <button onClick={() => router.push('/dashboard/mali')} style={{ background: '#fff', border: '1px solid #e7ddcb', color: '#5b4f42', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 13 }}>← Panel</button>
        <span style={{ fontWeight: 800, fontSize: 18, color: '#3b2e24' }}>Takvim</span>
        <button onClick={() => router.push('/dashboard/mali/gorevler')} style={{ background: '#fff', border: '1px solid #e7ddcb', color: '#5b4f42', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 13 }}>Görevler →</button>
      </div>
      <div style={{ fontSize: 13, color: '#8b7d70', marginBottom: 16 }}>{pano?.ozet || 'Bugün, bu hafta ve bu ay için ofisin bütün işleri — beyanlar, belgeler, onaylar, görevler, mevzuat ve resmî tatiller.'}</div>

      {loading ? <div style={{ textAlign: 'center', padding: 60, color: '#8b7d70' }}>Yükleniyor…</div>
        : hata ? <div style={{ textAlign: 'center', padding: 40, background: '#FEF2F2', border: '1px solid #fecaca', borderRadius: 12, color: '#B91C1C' }}>{hata}</div>
        : (
          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'flex-start' }}>
            {kolon('Bugün', pano?.bugun || [])}
            {kolon('Bu Hafta', pano?.buHafta || [])}
            {kolon('Bu Ay', pano?.buAy || [])}
          </div>
        )}
    </div>
  )
}
