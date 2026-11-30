'use client'

/**
 * Founder console — email campaign block. Loaded only after /api/kurucu/ozet admits the founder
 * (next/dynamic, ssr:false), then reads /api/pazarlama/ozet (same FOUNDER_EMAILS gate). Counts only;
 * list e-mails never enter the payload.
 */
import React, { useEffect, useState } from 'react'
import { ensureDoctorAccessToken } from '@/lib/doktor/clientAuth'
import { kurucuVerisiniAl } from '@/lib/kurucu/oturumBekle'
import { CHROME_FONT, CHROME_RENK as R } from '@/lib/doktor/chromeTheme'
import { doktorFetch } from '@/lib/doktor/oturumFetch'
import { KampanyaOzeti } from '@/components/pazarlama/KampanyaOzeti'
import type { PazarlamaOzet } from '@/lib/pazarlama/ozet'

type Durum = { tur: 'yukleniyor' } | { tur: 'yok' } | { tur: 'hata' } | { tur: 'tamam'; veri: PazarlamaOzet }

export default function KampanyaBolumu() {
  const [d, setD] = useState<Durum>({ tur: 'yukleniyor' })
  useEffect(() => {
    let iptal = false
    ;(async () => {
      const sonuc = await kurucuVerisiniAl<PazarlamaOzet>({
        tokenAl: (o) => ensureDoctorAccessToken(o),
        getir: () => doktorFetch('/api/pazarlama/ozet', { cache: 'no-store' }),
        iptalMi: () => iptal,
      })
      if (!iptal) setD(sonuc)
    })()
    return () => { iptal = true }
  }, [])

  return (
    <section style={{ marginTop: 28 }} data-bolum="kampanya">
      <h2 style={{ fontFamily: CHROME_FONT.serif, fontSize: 22, color: R.ink, margin: '0 0 10px' }}>Email campaign</h2>
      {d.tur === 'yukleniyor' ? <p style={{ color: R.muted }}>Loading campaign…</p>
        : d.tur === 'yok' || d.tur === 'hata' ? <p style={{ color: R.warn }}>Campaign stats unavailable.</p>
          : <KampanyaOzeti o={d.veri} tamSayfaBag />}
    </section>
  )
}
