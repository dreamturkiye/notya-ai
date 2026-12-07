'use client'
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import KlinikAracKabugu from '@/components/klinik/KlinikAracKabugu'
import { OnceSonraGaleri } from '@/specialties/estetik-cerrahi/ui/OnceSonraGaleri'
import type { AracVurgu } from '@/lib/doktor/aracUi'

export const dynamic = 'force-dynamic'

const VURGU: AracVurgu = { ana: '#E91E8C', anaMetin: '#FDF2F8', yumusak: '#BE185D', baslik: '#BE185D' }

function Icerik() {
  const patientId = useSearchParams().get('patientId') || ''
  return (
    <KlinikAracKabugu
      route="/ozel-branslar/once-sonra"
      baslik="Önce · Sonra Galeri"
      aciklama="İşleme ve açıya göre önce/sonra fotoğraf çiftleri; yan yana ve sürgülü karşılaştırma. Her fotoğrafta ayrı KVKK rızası."
      etiket="Estetik Cerrahi Merkezi"
      vurgu={VURGU}
    >
      <OnceSonraGaleri patientId={patientId} />
    </KlinikAracKabugu>
  )
}

export default function Page() {
  return <Suspense fallback={null}><Icerik /></Suspense>
}
