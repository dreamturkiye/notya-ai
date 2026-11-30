'use client'
import { Suspense } from 'react'
import MbysKuyrugu from '@/components/doktor/MbysKuyrugu'
import { toolsShell } from '@/lib/doktor/toolsUi'

export const dynamic = 'force-dynamic'

/**
 * MBYS-YARDIMCI-01 — Gün sonu MBYS kuyruğu, inside the e-Nabız tool; SEKRETER-01 — Günün MBYS listesi.
 * Suspense: the list reads ?gun= (SEKRETER-10 "En eskisine git") with useSearchParams.
 */
export default function MbysKuyruguSayfa() {
  return (
    <div style={toolsShell}>
      <Suspense fallback={null}>
        <MbysKuyrugu />
      </Suspense>
    </div>
  )
}
