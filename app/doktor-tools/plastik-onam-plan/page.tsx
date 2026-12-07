'use client'
/** Araçlar › Onam · ameliyat planı (işleme özel). Plastik-cerrahi only (PlastikAracKabugu ile gated). */
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import PlastikAracKabugu from '@/specialties/plastik-cerrahi/ui/araclar/PlastikAracKabugu'
import { EstetikOnamStudyo } from '@/specialties/estetik-cerrahi/ui/EstetikOnamStudyo'

export const dynamic = 'force-dynamic'

function Icerik() {
  const patientId = useSearchParams().get('patientId') || ''
  return (
    <PlastikAracKabugu route="/doktor-tools/plastik-onam-plan" baslik="Onam · ameliyat planı" aciklama="İşleme özel bilgilendirilmiş onam kontrol listesi ve ameliyat planı notu. TPRECD / SB çerçevesi; teknik hekimin.">
      <EstetikOnamStudyo patientId={patientId} />
    </PlastikAracKabugu>
  )
}

export default function Page() {
  return <Suspense fallback={null}><Icerik /></Suspense>
}
