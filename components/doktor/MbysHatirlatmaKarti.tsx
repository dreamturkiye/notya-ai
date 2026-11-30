'use client'
/**
 * SEKRETER-01 / SEKRETER-10 (Kaan, 2026-11-30) — Ana Sayfa reminder for MBYS: "Bugün bildirilmemiş N MBYS kaydı" and
 * "Önceki günlerden M bildirilmemiş kayıt" (last 30 days) with a jump to the oldest unsent day. Shown to the doctor and
 * to a secretary whose MBYS switch is on (the count endpoint answers 403 to everyone else, and the card stays hidden).
 * Hidden when nothing is open.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { CHROME_FONT, CHROME_RENK } from '@/lib/doktor/chromeTheme'
import { doktorFetch } from '@/lib/doktor/oturumFetch'
import { MBYS_SAYAC_YOLU, MBYS_SAYI_OLAY, gunlukHatirlatmaMetni, type MbysSayac } from '@/lib/enabiz/mbys/gunlukListe'

const R = CHROME_RENK
const LISTE = '/doktor-tools/enabiz/mbys'

export default function MbysHatirlatmaKarti({ kartStili }: { kartStili?: React.CSSProperties } = {}) {
  const [s, setS] = useState<MbysSayac | null>(null)
  const yukle = useCallback(async () => {
    try {
      const r = await doktorFetch(MBYS_SAYAC_YOLU, { cache: 'no-store' })
      setS(r.ok ? ((await r.json()) as MbysSayac) : null)
    } catch { setS(null) }
  }, [])
  useEffect(() => {
    void yukle()
    window.addEventListener(MBYS_SAYI_OLAY, yukle)
    return () => window.removeEventListener(MBYS_SAYI_OLAY, yukle)
  }, [yukle])

  if (!s) return null
  const m = gunlukHatirlatmaMetni(s)
  if (!m) return null
  return (
    <div
      style={{
        display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', color: R.ink,
        background: R.paper, border: `1px solid ${R.border}`, borderRadius: 20, padding: '14px 18px',
        boxShadow: '0 16px 34px rgba(58,44,34,0.06)', fontFamily: CHROME_FONT.sans, ...kartStili,
      }}
    >
      <span style={{ flex: 1, minWidth: 200 }}>
        <span style={{ display: 'block', fontSize: 15, fontWeight: 700 }}>{m.bugun || m.onceki}</span>
        {m.bugun && m.onceki && <span style={{ display: 'block', fontSize: 14, fontWeight: 600, color: '#7A5B1E', marginTop: 2 }}>{m.onceki}</span>}
        <span style={{ display: 'block', fontSize: 13, color: R.muted, marginTop: 2 }}>Muayene, reçete ve raporları MBYS’ye girip Günün MBYS listesinde işaretleyin.</span>
      </span>
      <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {s.onceki.sayi > 0 && s.onceki.enEskiGun && (
          <a href={`${LISTE}?gun=${s.onceki.enEskiGun}`} style={{ border: `1px solid ${R.pine}`, color: R.pine, borderRadius: 10, padding: '9px 12px', fontWeight: 700, fontSize: 13, textDecoration: 'none', minHeight: 40, display: 'inline-flex', alignItems: 'center' }}>
            En eskisine git
          </a>
        )}
        <a href={LISTE} style={{ background: R.pine, color: '#FAF8F4', borderRadius: 10, padding: '9px 14px', fontWeight: 700, fontSize: 13, textDecoration: 'none', minHeight: 40, display: 'inline-flex', alignItems: 'center' }}>
          Listeyi aç
        </a>
      </span>
    </div>
  )
}
