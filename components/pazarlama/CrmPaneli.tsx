'use client'

/**
 * PAZARLAMA-AJAN-01 — founder CRM: contacts, sequences, events, unsub.
 * Loaded only on /pazarlama after founder auth. Never mounted on public pages.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { CHROME_FONT, CHROME_RENK as R } from '@/lib/doktor/chromeTheme'
import { doktorFetch } from '@/lib/doktor/oturumFetch'
import type { CrmDizi, CrmKisiOzet, CrmOlay } from '@/lib/pazarlama/crm'
import { YanitKaydet } from '@/components/pazarlama/YanitKaydet'

const kutu: React.CSSProperties = { background: R.paper, border: `1px solid ${R.border}`, borderRadius: 14, padding: '14px 16px' }
const hucre: React.CSSProperties = { padding: '8px 10px', borderBottom: `1px solid ${R.borderSoft}`, fontSize: 13, textAlign: 'left' }
const btn: React.CSSProperties = { background: R.pine, color: R.cream, border: 0, borderRadius: 10, padding: '8px 14px', cursor: 'pointer' }
const btnCizgi: React.CSSProperties = { background: 'transparent', color: R.pine, border: `1px solid ${R.border}`, borderRadius: 10, padding: '8px 14px', cursor: 'pointer' }

type Sekme = 'kisiler' | 'diziler' | 'olaylar' | 'unsub'
type KisiDetay = {
  kisi: CrmKisiOzet & { uzmanlik: string | null; telefon: string | null; source: string | null; sequence_id: string | null }
  olaylar: CrmOlay[]
  donusumler: { tur: string; kaynak: string | null; created_at: string }[]
  kuyruk: { id: string; status: string; subject: string | null; scheduled_at: string; a_b_variant: string | null }[]
}

const tarih = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—')

export function CrmPaneli() {
  const [sekme, setSekme] = useState<Sekme>('kisiler')
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [kisiler, setKisiler] = useState<CrmKisiOzet[]>([])
  const [toplam, setToplam] = useState(0)
  const [sayfa, setSayfa] = useState(1)
  const [olaylar, setOlaylar] = useState<CrmOlay[]>([])
  const [diziler, setDiziler] = useState<CrmDizi[]>([])
  const [detay, setDetay] = useState<KisiDetay | null>(null)
  const [hata, setHata] = useState<string | null>(null)
  const [not, setNot] = useState<string | null>(null)
  const [yukleniyor, setYukleniyor] = useState(false)
  const [yanit, setYanit] = useState('')

  const yukleKisiler = useCallback(async (s = sayfa, st = status, arama = q) => {
    setYukleniyor(true)
    const p = new URLSearchParams()
    p.set('bolum', st === 'unsub' ? 'unsub' : 'kisiler')
    p.set('sayfa', String(s))
    if (st && st !== 'unsub') p.set('status', st)
    if (arama.trim()) p.set('q', arama.trim())
    const r = await doktorFetch(`/api/pazarlama/crm?${p}`, { cache: 'no-store' })
    if (!r.ok) { setHata('Could not load contacts.'); setYukleniyor(false); return }
    const v = await r.json() as { kisiler: CrmKisiOzet[]; toplam: number; sayfa: number }
    setKisiler(v.kisiler || [])
    setToplam(v.toplam || 0)
    setSayfa(v.sayfa || s)
    setYukleniyor(false)
  }, [q, sayfa, status])

  useEffect(() => {
    if (sekme === 'kisiler' || sekme === 'unsub') void yukleKisiler(1, sekme === 'unsub' ? 'unsub' : status)
    else if (sekme === 'olaylar') {
      void (async () => {
        const r = await doktorFetch('/api/pazarlama/crm?bolum=olaylar', { cache: 'no-store' })
        if (r.ok) {
          const v = await r.json() as { olaylar: CrmOlay[] }
          setOlaylar(v.olaylar || [])
        }
      })()
    } else if (sekme === 'diziler') {
      void (async () => {
        const r = await doktorFetch('/api/pazarlama/crm?bolum=diziler', { cache: 'no-store' })
        if (r.ok) {
          const v = await r.json() as { diziler: CrmDizi[] }
          setDiziler(v.diziler || [])
        }
      })()
    }
  }, [sekme]) // eslint-disable-line react-hooks/exhaustive-deps — load on tab change only

  async function acDetay(id: string) {
    const r = await doktorFetch(`/api/pazarlama/crm/${id}`, { cache: 'no-store' })
    if (!r.ok) return
    setDetay(await r.json() as KisiDetay)
    setYanit('')
  }

  async function islem(id: string, hangi: 'unsub' | 'yanit' | 'demo') {
    const r = await doktorFetch(`/api/pazarlama/crm/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ islem: hangi, metin: hangi === 'yanit' ? yanit : undefined }),
    })
    if (!r.ok) return
    setDetay(await r.json() as KisiDetay)
    void yukleKisiler()
  }

  async function yukleDosya(f: File) {
    const fd = new FormData()
    fd.set('dosya', f)
    const r = await doktorFetch('/api/pazarlama/ingest', { method: 'POST', body: fd })
    if (!r.ok) { setHata('Ingest failed.'); return }
    const v = await r.json() as { upsert?: number; hatalar?: number }
    setHata(null)
    setNot(`Ingested ${v.upsert ?? 0} contacts (${v.hatalar ?? 0} row errors).`)
    void yukleKisiler(1)
  }

  const sekmeler: [Sekme, string][] = [
    ['kisiler', 'Contacts'],
    ['diziler', 'Sequences'],
    ['olaylar', 'Events'],
    ['unsub', 'Unsubscribed'],
  ]

  return (
    <section data-crm="pazarlama" style={{ marginTop: 32 }}>
      <h2 style={{ fontFamily: CHROME_FONT.serif, fontSize: 22, margin: '0 0 10px' }}>CRM</h2>
      <p style={{ color: R.muted, fontSize: 14, margin: '0 0 12px' }}>
        Contacts, sequences, events and unsubscribes live in pazarlama_* tables. List e-mails stay on this founder page — never on /kurucu.
      </p>
      <YanitKaydet />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        {sekmeler.map(([id, ad]) => (
          <button key={id} type="button" onClick={() => { setSekme(id); setDetay(null) }} style={sekme === id ? btn : btnCizgi}>{ad}</button>
        ))}
      </div>
      {hata ? <p style={{ color: R.warn }}>{hata}</p> : null}
      {not ? <p style={{ color: R.pine, fontSize: 13 }}>{not}</p> : null}

      {(sekme === 'kisiler' || sekme === 'unsub') && (
        <>
          {sekme === 'kisiler' ? (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12, alignItems: 'center' }}>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search e-mail" onKeyDown={(e) => { if (e.key === 'Enter') void yukleKisiler(1, status, q) }} style={{ ...kutu, padding: '8px 12px', minWidth: 220 }} />
              <select value={status} onChange={(e) => { setStatus(e.target.value); void yukleKisiler(1, e.target.value, q) }} style={{ ...kutu, padding: '8px 12px' }}>
                <option value="">All statuses</option>
                {['cold', 'trial', 'paid', 'unsub', 'bounced'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <button type="button" onClick={() => void yukleKisiler(1, status, q)} style={btnCizgi}>Search</button>
              <label style={{ ...btnCizgi, display: 'inline-block' }}>
                Import list
                <input type="file" accept=".xlsx,.xls,.csv,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void yukleDosya(f); e.target.value = '' }} />
              </label>
              <span style={{ color: R.muted, fontSize: 13 }}>{toplam} contacts{yukleniyor ? ' · loading' : ''}</span>
            </div>
          ) : <p style={{ color: R.muted, fontSize: 13 }}>{toplam} unsubscribed.</p>}
          <div style={{ overflowX: 'auto', ...kutu, padding: 0 }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead>
                <tr>{['Name', 'Email', 'Status', 'Segment', 'Intent', 'Step', 'Last touch', 'Demo', 'Trial', 'Paid'].map((b) => <th key={b} style={{ ...hucre, color: R.muted }}>{b}</th>)}</tr>
              </thead>
              <tbody>
                {kisiler.map((k) => (
                  <tr key={k.id} onClick={() => void acDetay(k.id)} style={{ cursor: 'pointer' }}>
                    <td style={hucre}>{k.ad_soyad || '—'}</td>
                    <td style={hucre}>{k.email}</td>
                    <td style={hucre}>{k.status}</td>
                    <td style={hucre}>{k.segment}</td>
                    <td style={hucre}>{k.intent_score}</td>
                    <td style={hucre}>{k.sequence_step_index}</td>
                    <td style={hucre}>{tarih(k.last_touch)}</td>
                    <td style={hucre}>{k.demo_requested ? 'Yes' : '—'}</td>
                    <td style={hucre}>{k.trial_started ? tarih(k.trial_started) : '—'}</td>
                    <td style={hucre}>{k.paid_at ? tarih(k.paid_at) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {toplam > 50 ? (
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <button type="button" disabled={sayfa <= 1} onClick={() => void yukleKisiler(sayfa - 1)} style={btnCizgi}>Previous</button>
              <button type="button" disabled={sayfa * 50 >= toplam} onClick={() => void yukleKisiler(sayfa + 1)} style={btnCizgi}>Next</button>
            </div>
          ) : null}
        </>
      )}

      {sekme === 'diziler' && diziler.map((d) => (
        <div key={d.id} style={{ ...kutu, marginBottom: 12 }}>
          <strong>{d.ad}</strong> <span style={{ color: R.muted }}>({d.slug}{d.aktif ? '' : ' · inactive'})</span>
          <p style={{ color: R.muted, fontSize: 13, margin: '6px 0 8px' }}>{d.aciklama}</p>
          <table style={{ borderCollapse: 'collapse', width: '100%' }}>
            <thead><tr>{['Step', 'Delay h', 'Variant', 'Subject'].map((b) => <th key={b} style={{ ...hucre, color: R.muted }}>{b}</th>)}</tr></thead>
            <tbody>
              {d.adimlar.map((a) => (
                <tr key={a.id}>
                  <td style={hucre}>{a.sira}</td>
                  <td style={hucre}>{a.delay_hours}</td>
                  <td style={hucre}>{a.a_b_variant || '—'}</td>
                  <td style={hucre}>{a.subject_template}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      {sekme === 'olaylar' && (
        <div style={{ overflowX: 'auto', ...kutu, padding: 0 }}>
          <table style={{ borderCollapse: 'collapse', width: '100%' }}>
            <thead><tr>{['When', 'Event', 'Email', 'Subject', 'Variant'].map((b) => <th key={b} style={{ ...hucre, color: R.muted }}>{b}</th>)}</tr></thead>
            <tbody>
              {olaylar.map((o) => (
                <tr key={o.id}>
                  <td style={hucre}>{tarih(o.created_at)}</td>
                  <td style={hucre}>{o.event}</td>
                  <td style={hucre}>{o.email || '—'}</td>
                  <td style={hucre}>{o.subject || '—'}</td>
                  <td style={hucre}>{o.a_b_variant || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {detay ? (
        <div style={{ ...kutu, marginTop: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontFamily: CHROME_FONT.serif, fontSize: 20 }}>{detay.kisi.ad_soyad || detay.kisi.email}</div>
              <p style={{ color: R.muted, fontSize: 13, margin: '4px 0 0' }}>
                {detay.kisi.email} · {detay.kisi.status} · {detay.kisi.segment} · intent {detay.kisi.intent_score}
                {detay.kisi.telefon ? ` · ${detay.kisi.telefon}` : ''}
              </p>
            </div>
            <button type="button" onClick={() => setDetay(null)} style={btnCizgi}>Close</button>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '12px 0' }}>
            <button type="button" onClick={() => void islem(detay.kisi.id, 'unsub')} style={btnCizgi}>Unsubscribe</button>
            <button type="button" onClick={() => void islem(detay.kisi.id, 'demo')} style={btnCizgi}>Flag Mamur demo</button>
          </div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <input value={yanit} onChange={(e) => setYanit(e.target.value)} placeholder="Log an e-mail reply…" style={{ ...kutu, padding: '8px 12px', flex: 1 }} />
            <button type="button" onClick={() => void islem(detay.kisi.id, 'yanit')} style={btn}>Log reply</button>
          </div>
          <h3 style={{ fontFamily: CHROME_FONT.serif, fontSize: 16, margin: '8px 0' }}>Timeline</h3>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
            {detay.olaylar.map((o) => <li key={o.id}>{tarih(o.created_at)} — {o.event}{o.subject ? ` · ${o.subject}` : ''}</li>)}
            {!detay.olaylar.length ? <li style={{ color: R.muted }}>No events yet.</li> : null}
          </ul>
          {detay.donusumler.length ? (
            <p style={{ fontSize: 13, marginTop: 10 }}>
              Conversions: {detay.donusumler.map((d) => `${d.tur}${d.kaynak ? ` (${d.kaynak})` : ''}`).join(' · ')}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
