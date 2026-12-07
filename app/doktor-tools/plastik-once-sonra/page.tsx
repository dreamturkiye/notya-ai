'use client'
/** Araçlar › Önce · sonra galeri. Plastik-cerrahi only (PlastikAracKabugu ile gated). */
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import PlastikAracKabugu from '@/specialties/plastik-cerrahi/ui/araclar/PlastikAracKabugu'
import { OnceSonraGaleri } from '@/specialties/estetik-cerrahi/ui/OnceSonraGaleri'
import { ORNEK_FOTOLAR_PLASTIK } from '@/specialties/estetik-cerrahi/demo/ornek'

export const dynamic = 'force-dynamic'

function Icerik() {
  const patientId = useSearchParams().get('patientId') || ''
  return (
    <PlastikAracKabugu route="/doktor-tools/plastik-once-sonra" baslik="Önce · sonra galeri" aciklama="İşleme ve açıya göre önce/sonra fotoğraf çiftleri; yan yana ve sürgülü karşılaştırma. Her fotoğrafta ayrı KVKK rızası.">
      <OnceSonraGaleri patientId={patientId} baslangic={ORNEK_FOTOLAR_PLASTIK} />
    </PlastikAracKabugu>
  )
}

export default function Page() {
  return <Suspense fallback={null}><Icerik /></Suspense>
}
