'use client'

/**
 * PAZARLAMA-AJAN-01 — founder outreach dashboard. English chrome (same rule as /kurucu).
 * Not linked from the doctor app. 404 for anyone not on FOUNDER_EMAILS.
 */
import React, { useEffect, useState } from 'react'
import { notFound } from 'next/navigation'
import { ensureDoctorAccessToken } from '@/lib/doktor/clientAuth'
import { kurucuVerisiniAl } from '@/lib/kurucu/oturumBekle'
import { CHROME_FONT, CHROME_FONT_HREF, CHROME_RENK as R } from '@/lib/doktor/chromeTheme'
import { doktorFetch } from '@/lib/doktor/oturumFetch'
import type { PazarlamaOzet } from '@/lib/pazarlama/ozet'

type Durum = { tur: 'yukleniyor' } | { tur: 'yok' } | { tur: 'hata' } | { tur: 'tamam'; veri: PazarlamaOzet }

const kutu: React.CSSProperties = { background: R.paper, border: `1px solid ${R.border}`, borderRadius: 14, padding: '14px 16px' }
const hucre: React.CSSProperties = { padding: '8px 10px', borderBottom: `1px solid ${R.borderSoft}`, fontSize: 13, textAlign: 'left' }

function Kutu({ etiket, deger }: { etiket: string; deger: number | string }) {
  return (
    <div style={kutu}>
      <div style={{ fontSize: 12, color: R.muted }}>{etiket}</div>
      <div style={{ fontFamily: CHROME_FONT.serif, fontSize: 28, color: R.pine, marginTop: 4 }}>{deger}</div>
    </div>
  )
}

function Hun({ o }: { o: PazarlamaOzet['hun'] }) {
  const adimlar: [string, number][] = [
    ['Cold', o.cold],
    ['Opened', o.opened],
    ['Clicked', o.clicked],
    ['Video watched', o.video],
    ['Demo', o.demo],
    ['Trial', o.trial],
    ['Paid', o.paid],
  ]
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 10 }}>
      {adimlar.map(([e, d]) => <Kutu key={e} etiket={e} deger={d} />)}
    </div>
  )
}

export default function PazarlamaKonsolu() {
  const [d, setD] = useState<Durum>({ tur: 'yukleniyor' })
  const [yaziyor, setYaziyor] = useState(false)

  async function yukle() {
    const sonuc = await kurucuVerisiniAl<PazarlamaOzet>({
      tokenAl: (o) => ensureDoctorAccessToken(o),
      getir: () => doktorFetch('/api/pazarlama/ozet', { cache: 'no-store' }),
    })
    setD(sonuc)
  }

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

  async function gonderimiCevvir(acik: boolean) {
    setYaziyor(true)
    try {
      const r = await doktorFetch('/api/pazarlama/ozet', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ gonderimAcik: acik }) })
      if (r.ok) setD({ tur: 'tamam', veri: await r.json() as PazarlamaOzet })
    } finally { setYaziyor(false) }
  }

  if (d.tur === 'yok') notFound()
  return (
    <div style={{ minHeight: '100dvh', background: R.cream, color: R.ink, fontFamily: CHROME_FONT.sans, padding: 'calc(24px + env(safe-area-inset-top, 0px)) 16px 40px', boxSizing: 'border-box' }}>
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link rel="stylesheet" href={CHROME_FONT_HREF} />
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ fontFamily: CHROME_FONT.serif, fontSize: 30, color: R.pine, marginBottom: 6 }}>Notya · Outreach</div>
        <p style={{ color: R.muted, fontSize: 14, margin: '0 0 22px' }}>Pediatrician list — isolated from the doctor app. Copy is draft until you approve brand voice.</p>
        {d.tur === 'yukleniyor' ? <p style={{ color: R.muted }}>Loading…</p>
          : d.tur === 'hata' ? <p style={{ color: R.warn }}>Could not load.</p>
          : (
            <>
              <Hun o={d.veri.hun} />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, marginTop: 12 }}>
                <Kutu etiket="Unsubscribed" deger={d.veri.unsub} />
                <Kutu etiket="Bounced" deger={d.veri.bounce} />
                <Kutu etiket="Dr. Mamur demo slots left" deger={`${d.veri.mamurKalan} / ${d.veri.mamurToplam}`} />
                <Kutu etiket="Queue" deger={d.veri.kuyrukBekleyen} />
                <Kutu etiket="Intent average" deger={d.veri.niyet.ortalama} />
              </div>
              <div style={{ ...kutu, marginTop: 16, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ fontSize: 14 }}>Sending is <strong>{d.veri.gonderimAcik ? 'on' : 'off'}</strong> (warmup + throttle still apply).</span>
                <button type="button" disabled={yaziyor} onClick={() => gonderimiCevvir(!d.veri.gonderimAcik)} style={{ background: R.pine, color: R.cream, border: 0, borderRadius: 10, padding: '8px 14px', cursor: 'pointer' }}>
                  {d.veri.gonderimAcik ? 'Pause sending' : 'Enable sending'}
                </button>
                <button type="button" onClick={() => { void yukle() }} style={{ background: 'transparent', color: R.pine, border: `1px solid ${R.border}`, borderRadius: 10, padding: '8px 14px', cursor: 'pointer' }}>Refresh</button>
              </div>
              <h2 style={{ fontFamily: CHROME_FONT.serif, fontSize: 22, margin: '28px 0 10px' }}>Intent</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(90px, 1fr))', gap: 8 }}>
                {Object.entries(d.veri.niyet.kova).map(([k, v]) => <Kutu key={k} etiket={k} deger={v} />)}
              </div>
              <h2 style={{ fontFamily: CHROME_FONT.serif, fontSize: 22, margin: '28px 0 10px' }}>By segment</h2>
              <div style={{ overflowX: 'auto', ...kutu, padding: 0 }}>
                <table style={{ borderCollapse: 'collapse', width: '100%' }}>
                  <thead><tr>{['Segment', 'Sent', 'Opened', 'Clicked', 'Open %', 'Click %'].map((b) => <th key={b} style={{ ...hucre, color: R.muted }}>{b}</th>)}</tr></thead>
                  <tbody>
                    {Object.entries(d.veri.kesitler.segment).map(([s, v]) => (
                      <tr key={s}>
                        <td style={hucre}>{s}</td>
                        <td style={hucre}>{v.gonderilen}</td>
                        <td style={hucre}>{v.acilan}</td>
                        <td style={hucre}>{v.tiklanan}</td>
                        <td style={hucre}>{v.oranAc}</td>
                        <td style={hucre}>{v.oranTik}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <h2 style={{ fontFamily: CHROME_FONT.serif, fontSize: 22, margin: '28px 0 10px' }}>By subject</h2>
              <div style={{ overflowX: 'auto', ...kutu, padding: 0 }}>
                <table style={{ borderCollapse: 'collapse', width: '100%' }}>
                  <thead><tr>{['Subject', 'Sent', 'Opened'].map((b) => <th key={b} style={{ ...hucre, color: R.muted }}>{b}</th>)}</tr></thead>
                  <tbody>
                    {d.veri.kesitler.konu.map((k) => (
                      <tr key={k.subject}>
                        <td style={hucre}>{k.subject}</td>
                        <td style={hucre}>{k.n}</td>
                        <td style={hucre}>{k.acilan}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <h2 style={{ fontFamily: CHROME_FONT.serif, fontSize: 22, margin: '28px 0 10px' }}>By step / video</h2>
              <p style={{ color: R.muted, fontSize: 13 }}>
                Steps: {d.veri.kesitler.adim.map((a) => `${a.step} sent ${a.n}`).join(' · ') || 'none yet'}.
                Videos: {Object.entries(d.veri.kesitler.video).map(([id, v]) => `${id} × ${v.n}`).join(' · ') || 'none yet'}.
              </p>
            </>
          )}
      </div>
    </div>
  )
}
