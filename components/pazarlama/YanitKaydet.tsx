'use client'

/**
 * PAZARLAMA-DONUSUM-P0 — founder logs a reply without hunting the contact list.
 * English chrome (same as /kurucu campaign block). Does not render a listed address.
 */
import React, { useState } from 'react'
import { CHROME_FONT, CHROME_RENK as R } from '@/lib/doktor/chromeTheme'
import { doktorFetch } from '@/lib/doktor/oturumFetch'

const kutu: React.CSSProperties = { background: R.paper, border: `1px solid ${R.border}`, borderRadius: 10, padding: '8px 12px', fontFamily: CHROME_FONT.sans }
const btn: React.CSSProperties = { background: R.pine, color: R.cream, border: 0, borderRadius: 10, padding: '8px 14px', cursor: 'pointer', fontFamily: CHROME_FONT.sans }

export function YanitKaydet() {
  const [email, setEmail] = useState('')
  const [metin, setMetin] = useState('')
  const [durum, setDurum] = useState<string | null>(null)
  const [yukleniyor, setYukleniyor] = useState(false)

  async function kaydet(e: React.FormEvent) {
    e.preventDefault()
    setDurum(null)
    setYukleniyor(true)
    try {
      const r = await doktorFetch('/api/pazarlama/yanit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, metin }),
      })
      if (r.status === 404) { setDurum('No CRM contact for that inbox.'); return }
      if (!r.ok) { setDurum('Could not log the reply.'); return }
      setEmail('')
      setMetin('')
      setDurum('Reply logged.')
    } catch {
      setDurum('Could not log the reply.')
    } finally {
      setYukleniyor(false)
    }
  }

  return (
    <form onSubmit={kaydet} data-kampanya="yanit-kaydet" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', margin: '0 0 14px' }}>
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Listed inbox"
        aria-label="Listed inbox"
        autoComplete="off"
        style={{ ...kutu, minWidth: 200 }}
      />
      <input
        value={metin}
        onChange={(e) => setMetin(e.target.value)}
        placeholder="Optional note"
        aria-label="Optional note"
        style={{ ...kutu, flex: 1, minWidth: 160 }}
      />
      <button type="submit" disabled={yukleniyor} style={{ ...btn, opacity: yukleniyor ? 0.55 : 1 }}>
        {yukleniyor ? 'Saving…' : 'Log reply'}
      </button>
      {durum ? <span style={{ fontSize: 13, color: durum === 'Reply logged.' ? R.pine : R.warn }}>{durum}</span> : null}
    </form>
  )
}
