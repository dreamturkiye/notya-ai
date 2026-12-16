/**
 * PAZARLAMA-AJAN-01 — campaign effectiveness (counts only). English chrome, same cream/pine as /kurucu.
 * No contact e-mail is accepted or rendered.
 */
import React from 'react'
import { CHROME_FONT, CHROME_RENK as R } from '@/lib/doktor/chromeTheme'
import { kampanyaTrafikVarMi } from '@/lib/pazarlama/ozetGorunum'
import { YanitKaydet } from '@/components/pazarlama/YanitKaydet'
import type { PazarlamaOzet } from '@/lib/pazarlama/ozet'

const BOS_KAYIT_HUNI = { gorunum: 0, odak: 0, gonder: 0, hata: 0, basari: 0, click: 0, jetonluGorunum: 0 }

const kutu: React.CSSProperties = { background: R.paper, border: `1px solid ${R.border}`, borderRadius: 14, padding: '14px 16px' }
const hucre: React.CSSProperties = { padding: '8px 10px', borderBottom: `1px solid ${R.borderSoft}`, fontSize: 13, textAlign: 'left' }

function Kutu({ etiket, deger, ipucu }: { etiket: string; deger: number | string; ipucu?: string }) {
  return (
    <div style={kutu}>
      <div style={{ fontSize: 12, color: R.muted }}>{etiket}</div>
      <div style={{ fontFamily: CHROME_FONT.serif, fontSize: 28, color: R.pine, marginTop: 4 }}>{deger}</div>
      {ipucu ? <div style={{ fontSize: 11, color: R.muted, marginTop: 4 }}>{ipucu}</div> : null}
    </div>
  )
}

function yuzde(n: number) {
  return `${n.toFixed(1)}%`
}

export function KampanyaOzeti({ o, tamSayfaBag }: { o: PazarlamaOzet; tamSayfaBag?: boolean }) {
  const trafik = kampanyaTrafikVarMi(o)
  const kayitHuni = o.kayitHuni || BOS_KAYIT_HUNI
  const etki: [string, number | string, string][] = [
    ['Site visits', o.etki.ziyaret.goruntuleme, `${o.etki.ziyaret.ziyaretciGun} daily unique-visitor counts on /kayit, /demo, /demo/grup — path only, no UTM`],
    ['Email replies', o.etki.yanit, 'CRM replied events (logged in Outreach, not guessed from opens)'],
    ['Mamur demos', o.etki.mamurDemo, 'Cal.com BOOKING_CREATED matched to a CRM contact (demo-tr / demo-tr-grup)'],
    ['15-day trials', o.etki.deneme15, 'CRM contacts whose e-mail matches a TR doctor trial account'],
    ['Paid subscriptions', o.etki.abonelik, 'CRM contacts whose e-mail matches a paid TR doctor account'],
  ]
  const huni: [string, number, string][] = [
    ['Contacts', o.kisi.toplam, 'CRM rows'],
    ['Sent', o.kisi.sent, `${o.olay.sent} send-event rows`],
    ['Opened', o.kisi.opened, `${o.olay.opened} opens (pixel + Resend; Apple Mail Privacy may inflate)`],
    ['Clicked', o.kisi.clicked, `${o.olay.clicked} clicks (HMAC /tik + Resend)`],
    ['Video', o.kisi.video, `${o.olay.video_watched} watches (HMAC /video; Day 0 has no video link)`],
    ['Demo bookings', o.hun.demo, o.kisi.demoIstenen ? `${o.kisi.demoIstenen} flagged on contact` : 'conversion rows'],
    ['Trial (status)', o.hun.trial, 'contact status'],
    ['Paid (status)', o.hun.paid, 'contact status'],
  ]
  return (
    <div data-kampanya="ozet">
      <p style={{ color: R.muted, fontSize: 14, margin: '0 0 14px' }}>
        Pediatrician outreach. Numbers are live CRM, visit-counter, Cal.com, kayıt and paid rows — not estimates.
        Sending is <strong>{o.gonderimAcik ? 'on' : 'off'}</strong>
        {o.kuyrukBekleyen ? ` · queue ${o.kuyrukBekleyen}` : ''}.
        {tamSayfaBag ? <> Manage contacts: <a href="/pazarlama" style={{ color: R.pine }}>Outreach CRM →</a></> : null}
      </p>
      {tamSayfaBag ? <YanitKaydet /> : null}
      {!trafik ? (
        <p style={{ ...kutu, color: R.muted, fontSize: 14, margin: '0 0 14px' }}>
          No campaign traffic yet. Site visits, replies, Mamur demos, 15-day trials and paid subscriptions stay at zero until those events land. They are not projected.
        </p>
      ) : null}
      <h3 style={{ fontFamily: CHROME_FONT.serif, fontSize: 18, margin: '0 0 8px', color: R.ink }}>Effectiveness</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, marginBottom: 16 }} data-kampanya="etki">
        {etki.map(([e, d, ip]) => <Kutu key={e} etiket={e} deger={d} ipucu={ip} />)}
      </div>
      <h3 style={{ fontFamily: CHROME_FONT.serif, fontSize: 18, margin: '0 0 8px', color: R.ink }}>Funnel</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 10 }}>
        {huni.map(([e, d, ip]) => <Kutu key={e} etiket={e} deger={d} ipucu={ip} />)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, marginTop: 12 }}>
        <Kutu etiket="Unsubscribed" deger={o.unsub} ipucu={`${o.olay.unsubscribed} unsub events`} />
        <Kutu etiket="Bounced" deger={o.bounce} ipucu={`${o.olay.bounced} bounce events`} />
        <Kutu etiket="Complaints" deger={o.olay.complained} />
        <Kutu etiket="Dr. Mamur slots left" deger={`${o.mamurKalan} / ${o.mamurToplam}`} />
        <Kutu etiket="Open rate (people)" deger={yuzde(o.kisi.sent ? (100 * o.kisi.opened) / o.kisi.sent : 0)} />
        <Kutu etiket="Click rate (people)" deger={yuzde(o.kisi.sent ? (100 * o.kisi.clicked) / o.kisi.sent : 0)} />
      </div>
      <h3 style={{ fontFamily: CHROME_FONT.serif, fontSize: 18, margin: '22px 0 8px', color: R.ink }}>Signup funnel</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 10 }} data-kampanya="kayit-huni">
        <Kutu etiket="Page views" deger={kayitHuni.gorunum} ipucu={kayitHuni.jetonluGorunum ? `${kayitHuni.jetonluGorunum} with campaign token` : 'first-party /kayit'} />
        <Kutu etiket="CTA clicks" deger={'click' in kayitHuni ? kayitHuni.click : 0} ipucu="HMAC /tik → funnel (demo + kayıt)" />
        <Kutu etiket="First field" deger={kayitHuni.odak} />
        <Kutu etiket="Submit" deger={kayitHuni.gonder} />
        <Kutu etiket="Validation error" deger={kayitHuni.hata} />
        <Kutu etiket="Account opened" deger={kayitHuni.basari} />
      </div>
      <h3 style={{ fontFamily: CHROME_FONT.serif, fontSize: 18, margin: '22px 0 8px', color: R.ink }}>A vs B</h3>
      {o.ab.length === 0 ? (
        <p style={{ color: R.muted, fontSize: 14 }}>No A/B rows yet. Day-0 is seeded as variant A only; a B row appears when a second variant is sent or stored.</p>
      ) : (
        <div style={{ overflowX: 'auto', ...kutu, padding: 0 }}>
          <table style={{ borderCollapse: 'collapse', width: '100%' }}>
            <thead>
              <tr>{['Test', 'Variant', 'Sent (people)', 'Opened', 'Clicked', 'Open %', 'Click %', 'Status'].map((b) => <th key={b} style={{ ...hucre, color: R.muted }}>{b}</th>)}</tr>
            </thead>
            <tbody>
              {o.ab.map((s) => (
                <tr key={`${s.ad}-${s.varyant}`}>
                  <td style={hucre}>{s.ad}</td>
                  <td style={hucre}>{s.varyant}</td>
                  <td style={hucre}>{s.gonderilen}</td>
                  <td style={hucre}>{s.acilan}</td>
                  <td style={hucre}>{s.tiklanan}</td>
                  <td style={hucre}>{s.oranAc}</td>
                  <td style={hucre}>{s.oranTik}</td>
                  <td style={hucre}>{s.olduruldu ? 'killed' : s.kazanan ? 'winner' : 'running'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
