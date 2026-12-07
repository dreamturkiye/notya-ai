'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/portal/toolsUi'
import { KonsolBaslik, AracIzgara, AracKart, KonsolKart, KonsolButon, CHROME_RENK } from '@/components/doktor/konsol/KonsolUI'


// Mali-vertical BASE tiles (every müşavir sees them; this is a separate vertical from the doctor
// app — no branş gating, no field leak into the 40 branches). Magic-trio tiles added 2026-12-06
// (MALI-SIHIRLI-UCLU-01): Z Raporu/Fiş and Banka Mutabakatı were NOT tiles before — önce doğrula.
const TOOLS = [
  { letter: 'ZF', title: 'Z Raporu & Fiş', desc: 'Z raporu ve gider belgesi → dip-toplam doğrulama + otomatik fiş/yevmiye taslağı; Derya işler, siz onaylarsınız', color: '#0F766E', route: '/dashboard/mali/sihirli-uclu' },
  { letter: 'BM', title: 'Banka Mutabakatı', desc: 'Banka/POS ekstresi satırlarını sınıflandırıp Z raporu, fatura ve fişle eşleştirir; farkları kırmızı gösterir', color: '#1e3a5f', route: '/dashboard/mali/sihirli-uclu' },
  { letter: 'TL', title: 'Bordro Hesaplayıcı', desc: '2026 parametreleriyle anında net maaş, SGK, kıdem ve işveren maliyeti hesabı', color: '#1B4332', route: '/mali-tools/bordro' },
  { letter: 'KD', title: 'Beyan Takvimi', desc: 'Tüm müşterileriniz için yaklaşan KDV, Muhtasar ve kurumlar vergisi tarihleri', color: '#1e3a5f', route: '/mali-tools/takvim' },
  { letter: 'MA', title: 'MASAK Analiz', desc: '30.000 TL nakit sınırı ve şüpheli işlem uyumluluk kontrolü, anlık risk analizi', color: '#7C2D12', route: '/mali-tools/masak' },
  { letter: 'GİB', title: 'GİB e-Beyan', desc: 'KDV hesaplama, iade tespiti ve GİB e-beyan sistemi entegrasyon rehberi', color: '#065F46', route: '/mali-tools/ebeyan' },
  { letter: 'eD', title: 'e-Devlet Rehberi', desc: 'Vergi borcu, SGK prim, KOSGEB belgesi ve ticaret sicil sorgulama adım adım', color: '#1e40af', route: '/mali-tools/edevlet' },
  { letter: 'MP', title: 'Müşteri Portalı', desc: 'Müşterilerinize özel Uzman Derya Yılmaz — 7/24 soru-cevap, sizi aramadan', color: '#4C1D95', route: '/mali-tools/portal' },
  { route: '/mali-tools/enflasyon', letter: 'EF', color: '#8B5CF6', title: 'Enflasyon Muhasebesi', desc: 'VUK 555 TÜFE bazlı enflasyon düzeltme hesabı. Büyükşehir esnafı için zorunlu.' },
  { route: '/mali-tools/vergi-cezasi', letter: 'VC', color: '#DC2626', title: 'Vergi Cezası Hesaplayıcı', desc: 'Gecikme faizi, vergi ziyaı cezası, usulsüzlük. 2026 oranları.' },
  { route: '/mali-tools/kkeg', letter: 'KG', color: '#065F46', title: 'Binek Araç KKEG', desc: 'Binek otomobil giderinde %70 indirim / %30 KKEG ayrımı; KKEG kısmına düşen KDV dahil. 7194 s.K.' },
]

export default function MaliToolsPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!getAccessToken()) router.push('/giris/mali')
    else setLoading(false)
  }, [router])

  if (loading) return <div style={{ padding: 60, textAlign: 'center', color: CHROME_RENK.muted, fontSize: 15 }}>Yükleniyor...</div>

  return (
    <div>
      <KonsolBaslik kicker="Mali Araçlar" baslik="Araçlar" aciklama="Zaman kazandıran güçler — her biri ayrı bir mali iş akışı." />

      <AracIzgara>
        {TOOLS.map((tool) => (
          <AracKart key={tool.route} baslik={tool.title} aciklama={tool.desc} kisa={tool.letter} renk={tool.color} onClick={() => router.push(tool.route)} />
        ))}
      </AracIzgara>

      <KonsolKart stil={{ marginTop: 20, display: 'flex', alignItems: 'center', gap: 14, borderInlineStart: `4px solid ${CHROME_RENK.pine}` }}>
        <div style={{ width: 36, height: 36, background: CHROME_RENK.pine, borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 11, color: '#fff', fontWeight: 700 }}>MP</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ color: CHROME_RENK.ink, fontWeight: 700, fontSize: 14, marginBottom: 3 }}>Yeni: Müşteri Portalı</div>
          <div style={{ color: CHROME_RENK.muted, fontSize: 13, lineHeight: 1.5 }}>Müşterileriniz sizi aramadan Uzman Derya Yılmaz&rsquo;a sorabilir.</div>
        </div>
        <KonsolButon onClick={() => router.push('/mali-tools/portal')}>İncele</KonsolButon>
      </KonsolKart>
    </div>
  )
}
