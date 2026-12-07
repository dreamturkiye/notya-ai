'use client'
/** Araçlar › Cerrahi planlama · çizim. Plastik-cerrahi only (PlastikAracKabugu ile gated). */
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import PlastikAracKabugu from '@/specialties/plastik-cerrahi/ui/araclar/PlastikAracKabugu'
import { CerrahiPlanlamaTuvali } from '@/specialties/estetik-cerrahi/ui/CerrahiPlanlamaTuvali'
import { ORNEK_FOTOLAR_PLASTIK, ORNEK_PLAN_PLASTIK } from '@/specialties/estetik-cerrahi/demo/ornek'

export const dynamic = 'force-dynamic'

function Icerik() {
  const patientId = useSearchParams().get('patientId') || ''
  return (
    <PlastikAracKabugu route="/doktor-tools/plastik-planlama" baslik="Cerrahi planlama · çizim" aciklama="Ameliyat öncesi fotoğraf üzerine kesi hattı, bölge, ölçüm ve not. Karar desteğidir; kesi ve teknik hekimin.">
      <CerrahiPlanlamaTuvali patientId={patientId} ornekFotolar={ORNEK_FOTOLAR_PLASTIK} ornekPlan={ORNEK_PLAN_PLASTIK} />
    </PlastikAracKabugu>
  )
}

export default function Page() {
  return <Suspense fallback={null}><Icerik /></Suspense>
}
