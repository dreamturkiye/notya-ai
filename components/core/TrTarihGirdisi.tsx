'use client'
/**
 * NOTYA-TARIH-TR-01 — core date fields that always read gg.aa.yyyy (and SS:DD, 24 h), whatever the browser
 * locale. A native type="date" / "datetime-local" paints mm/dd/yyyy on an en-US browser; these are text inputs
 * that keep the same ISO values the native fields produced, so callers only swap the element.
 * Core, every branş. Helpers: lib/utils/trTarihGirdi.ts.
 */
import React, { useEffect, useState, type CSSProperties } from 'react'
import { isoGunTr, trGunOku, trSaatOku, yerelTarihSaatAyir, yerelTarihSaatBirlestir } from '@/lib/utils/trTarihGirdi'

/** Day only. value / onChange use ISO yyyy-mm-dd ('' = empty), like type="date". */
export function TrTarihGirdisi({ value, onChange, style, ariaLabel, name, disabled, readOnly }: {
  value: string | null | undefined
  onChange: (iso: string) => void
  style?: CSSProperties
  ariaLabel?: string
  name?: string
  disabled?: boolean
  readOnly?: boolean
}) {
  const [yazi, setYazi] = useState(isoGunTr(value))
  useEffect(() => { setYazi(isoGunTr(value)) }, [value])
  return (
    <input
      type="text"
      inputMode="numeric"
      lang="tr"
      autoComplete="off"
      placeholder="gg.aa.yyyy"
      title="Tarih: gg.aa.yyyy"
      aria-label={ariaLabel}
      name={name}
      disabled={disabled}
      readOnly={readOnly}
      value={yazi}
      onChange={(e) => {
        const v = e.target.value
        setYazi(v)
        if (!v.trim()) onChange('')
        else { const iso = trGunOku(v); if (iso) onChange(iso) }
      }}
      onBlur={() => {
        if (!yazi.trim()) { onChange(''); return }
        const iso = trGunOku(yazi)
        if (iso) { setYazi(isoGunTr(iso)); onChange(iso) } else setYazi(isoGunTr(value))
      }}
      style={style}
    />
  )
}

/** Day + time. value / onChange use local "yyyy-mm-ddTHH:mm" ('' = empty), like type="datetime-local".
 *  enGec (same format): a later moment is not accepted (the previous field's max). */
export function TrTarihSaatGirdisi({ value, onChange, enGec, style, ariaLabel }: {
  value: string
  onChange: (yerel: string) => void
  enGec?: string
  style?: CSSProperties
  ariaLabel?: string
}) {
  const ilk = yerelTarihSaatAyir(value)
  const [gun, setGun] = useState(ilk.gun)
  const [saat, setSaat] = useState(ilk.saat)
  const [uyari, setUyari] = useState('')
  useEffect(() => { const a = yerelTarihSaatAyir(value); setGun(a.gun); setSaat(a.saat) }, [value])
  const bildir = (g: string, s: string) => {
    if (!g.trim()) { setUyari(''); onChange(''); return }
    const yerel = yerelTarihSaatBirlestir(g, s)
    if (!yerel) return
    if (enGec && yerel > enGec) { setUyari('İleri bir tarih seçilemez.'); return }
    setUyari('')
    onChange(yerel)
  }
  const kutu: CSSProperties = { ...style, display: 'block', width: '100%' }
  return (
    <div>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          type="text" inputMode="numeric" lang="tr" autoComplete="off" placeholder="gg.aa.yyyy" title="Tarih: gg.aa.yyyy"
          aria-label={ariaLabel ? `${ariaLabel} — tarih` : 'Tarih'}
          value={gun}
          onChange={(e) => { setGun(e.target.value); bildir(e.target.value, saat) }}
          onBlur={() => { const iso = trGunOku(gun); if (iso) setGun(isoGunTr(iso)) }}
          style={{ ...kutu, flex: '1 1 60%' }}
        />
        <input
          type="text" inputMode="numeric" lang="tr" autoComplete="off" placeholder="SS:DD" title="Saat: SS:DD (24 saat)"
          aria-label={ariaLabel ? `${ariaLabel} — saat` : 'Saat'}
          value={saat}
          onChange={(e) => { setSaat(e.target.value); bildir(gun, e.target.value) }}
          onBlur={() => { const s = trSaatOku(saat); if (s) setSaat(s) }}
          style={{ ...kutu, flex: '1 1 40%' }}
        />
      </div>
      {uyari ? <div role="alert" style={{ fontSize: 11, color: '#B42318', marginTop: 4 }}>{uyari}</div> : null}
    </div>
  )
}

export default TrTarihGirdisi
