'use client'
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import KlinikAracKabugu from '@/components/klinik/KlinikAracKabugu'
import { EstetikOnamStudyo } from '@/specialties/estetik-cerrahi/ui/EstetikOnamStudyo'
import type { AracVurgu } from '@/lib/doktor/aracUi'

export const dynamic = 'force-dynamic'

const VURGU: AracVurgu = { ana: '#E91E8C', anaMetin: '#FDF2F8', yumusak: '#BE185D', baslik: '#BE185D' }

function Icerik() {
  const patientId = useSearchParams().get('patientId') || ''
  return (
    <KlinikAracKabugu
      route="/ozel-branslar/estetik-onam"
      baslik="Estetik Onam · Plan"
      aciklama="İşleme özel bilgilendirilmiş onam kontrol listesi ve ameliyat planı notu. TPRECD / SB çerçevesi; teknik hekimin."
      etiket="Estetik Cerrahi Merkezi"
      vurgu={VURGU}
    >
      <EstetikOnamStudyo patientId={patientId} />
    </KlinikAracKabugu>
  )
}

export default function Page() {
  return <Suspense fallback={null}><Icerik /></Suspense>
}
