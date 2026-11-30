'use client'

/**
 * SEKRETER-DENETIM-2026-11 — "Çalıştığım hekim: [seçici]" for a staff member who works for several doctors (a shared
 * secretary, a Notya Klinik front desk). Renders nothing for a doctor or for staff of one doctor.
 *
 * The choice is remembered on the device (lib/doktor/hekimSecimi.ts) and sent with every request; the server accepts
 * it only for a doctor that employs this account. Switching opens Ana Sayfa so no screen of the previous doctor's
 * practice stays on view.
 */
import React from 'react'
import { CHROME_RENK } from '@/lib/doktor/chromeTheme'
import { hekimSec } from '@/lib/doktor/hekimSecimi'

export type HekimSecenegi = { doktorId: string; doktorAdi: string }

export default function HekimDegistir({ hekimler, seciliId, mobil = false }: { hekimler: HekimSecenegi[]; seciliId: string; mobil?: boolean }) {
  if (hekimler.length < 2) return null
  const id = mobil ? 'hekim-secimi-mobil' : 'hekim-secimi'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, minWidth: 0 }}>
      <label htmlFor={id} style={{ color: CHROME_RENK.muted, fontSize: mobil ? 11 : 12, fontWeight: 500, whiteSpace: 'nowrap' }}>
        Hekim:
      </label>
      <select
        id={id}
        value={seciliId}
        onChange={(e) => {
          hekimSec(e.target.value)
          window.location.href = '/dashboard/doktor'
        }}
        title="Hangi hekim adına çalıştığınızı seçin"
        style={{
          background: '#F6F0E4',
          color: CHROME_RENK.ink,
          border: '1px solid rgba(58,44,34,0.14)',
          borderRadius: 8,
          padding: mobil ? '5px 6px' : '6px 8px',
          fontSize: mobil ? 11 : 12,
          width: mobil ? 140 : 160,
          maxWidth: mobil ? 140 : 160,
          minHeight: 36,
          cursor: 'pointer',
        }}
      >
        {hekimler.map((h) => (
          <option key={h.doktorId} value={h.doktorId} style={{ background: '#FFFFFF' }}>
            {h.doktorAdi}
          </option>
        ))}
      </select>
    </div>
  )
}
