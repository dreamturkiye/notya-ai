'use client'
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import KlinikAracKabugu from '@/components/klinik/KlinikAracKabugu'
import { CerrahiPlanlamaTuvali } from '@/specialties/estetik-cerrahi/ui/CerrahiPlanlamaTuvali'
import type { AracVurgu } from '@/lib/doktor/aracUi'

export const dynamic = 'force-dynamic'

const VURGU: AracVurgu = { ana: '#E91E8C', anaMetin: '#FDF2F8', yumusak: '#BE185D', baslik: '#BE185D' }

function Icerik() {
  const patientId = useSearchParams().get('patientId') || ''
  return (
    <KlinikAracKabugu
      route="/ozel-branslar/cerrahi-planlama"
      baslik="Cerrahi Planlama · Çizim"
      aciklama="Ameliyat öncesi fotoğraf üzerine kesi hattı, bölge, ölçüm ve not. Karar desteğidir; kesi ve teknik hekimin."
      etiket="Estetik Cerrahi Merkezi"
      vurgu={VURGU}
    >
      <CerrahiPlanlamaTuvali patientId={patientId} />
    </KlinikAracKabugu>
  )
}

export default function Page() {
  return <Suspense fallback={null}><Icerik /></Suspense>
}
