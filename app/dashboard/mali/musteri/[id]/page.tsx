'use client'
export const dynamic = 'force-dynamic'

/**
 * MALI-MUSTERI-DOSYASI-01 — the per-client Müşteri Dosyası (the detail/file view that was missing;
 * the existing /dashboard/mali/musteriler list now links here). Clean/simple like the patient file.
 * Tabs: Bilgiler · Bağlantı · Onay Bekleyenler · Geçmiş. Reuses the existing mali_musteriler record +
 * onboarding; this page only ADDS the automation layer (connection, vault, consent, approvals, audit).
 */
import { useState, useEffect, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import { MUHASEBE_SISTEMLERI } from '@/lib/mali/musteri-dosyasi/muhasebeSistemleri'
import { KAPSAMLAR } from '@/lib/mali/musteri-dosyasi/tipler'

const R = { cream: '#f4eee3', paper: '#faf6ee', ink: '#3b2e24', muted: '#8b7d70', pine: '#2f4334', gold: '#d4c196', warn: '#a45b3e', border: 'rgba(58,44,34,0.12)' }
type Tab = 'bilgiler' | 'baglanti' | 'onay' | 'gecmis'
const SEKMELER: { k: Tab; ad: string }[] = [
  { k: 'bilgiler', ad: 'Bilgiler' }, { k: 'baglanti', ad: 'Bağlantı' }, { k: 'onay', ad: 'Onay Bekleyenler' }, { k: 'gecmis', ad: 'Geçmiş' },
]
const KAPSAM_AD: Record<string, string> = { fatura_cek: 'Fatura/fiş çek', z_raporu: 'Z raporu', banka_karsilastir: 'Banka karşılaştır', eksik_tespit: 'Eksik tespit', taslak_yaz: 'Taslak yaz', mizan_muavin: 'Mizan/muavin' }

export default function MusteriDosyasi() {
  const router = useRouter()
  const params = useParams()
  const id = String(params?.id || '')
  const [token, setToken] = useState('')
  const [tab, setTab] = useState<Tab>('bilgiler')
  const [m, setM] = useState<Record<string, unknown> | null>(null)
  const [kimlik, setKimlik] = useState<Record<string, unknown>[]>([])
  const [yetki, setYetki] = useState<Record<string, unknown>[]>([])
  const [onaylar, setOnaylar] = useState<Record<string, unknown>[]>([])
  const [gecmis, setGecmis] = useState<{ log: Record<string, unknown>[]; isler: Record<string, unknown>[]; sonuclar: Record<string, unknown>[] }>({ log: [], isler: [], sonuclar: [] })
  const [msg, setMsg] = useState('')

  const h = useCallback((tok: string) => ({ Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }), [])

  const yukle = useCallback(async (tok: string) => {
    const [mr, kr, yr, orr, gr] = await Promise.all([
      fetch('/api/mali/musteriler?id=' + id, { headers: h(tok) }).then(r => r.json()),
      fetch('/api/mali/musteri-dosyasi/kimlik?musteri_id=' + id, { headers: h(tok) }).then(r => r.json()),
      fetch('/api/mali/musteri-dosyasi/yetki?musteri_id=' + id, { headers: h(tok) }).then(r => r.json()),
      fetch('/api/mali/musteri-dosyasi/onay?musteri_id=' + id, { headers: h(tok) }).then(r => r.json()),
      fetch('/api/mali/musteri-dosyasi/gecmis?musteri_id=' + id, { headers: h(tok) }).then(r => r.json()),
    ])
    setM(Array.isArray(mr.data) ? mr.data[0] : mr.data)
    setKimlik(kr.data || []); setYetki(yr.data || []); setOnaylar(orr.data || []); setGecmis(gr.data || { log: [], isler: [], sonuclar: [] })
  }, [id, h])

  useEffect(() => {
    const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
    sb.auth.getSession().then(({ data: { session } }) => {
      if (!session) { router.push('/giris/mali'); return }
      setToken(session.access_token); yukle(session.access_token)
    })
  }, [router, yukle])

  async function onayEylem(onayId: string, eylem: 'onayla' | 'duzelt' | 'reddet') {
    await fetch('/api/mali/musteri-dosyasi/onay', { method: 'POST', headers: h(token), body: JSON.stringify({ id: onayId, eylem }) })
    yukle(token)
  }

  const card: React.CSSProperties = { background: R.paper, border: `1px solid ${R.border}`, borderRadius: 14, padding: 20, marginBottom: 14 }
  const label: React.CSSProperties = { fontSize: 12, color: R.muted, marginBottom: 4 }
  const inp: React.CSSProperties = { width: '100%', padding: '9px 12px', border: `1px solid ${R.border}`, borderRadius: 8, fontSize: 14, background: '#fff', boxSizing: 'border-box', color: R.ink }

  if (!m) return <div style={{ padding: 40, color: R.muted }}>Yükleniyor…</div>
  const ad = String(m.sirket_adi || 'Müşteri')
  const bas = ad.trim().charAt(0).toUpperCase()

  return (
    <div style={{ maxWidth: 820, margin: '0 auto', color: R.ink }}>
      <button onClick={() => router.push('/dashboard/mali/musteriler')} style={{ background: 'none', border: 'none', color: R.muted, cursor: 'pointer', fontSize: 13, fontWeight: 600, marginBottom: 10 }}>← Müşteriler</button>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
        <div style={{ width: 52, height: 52, borderRadius: 14, background: R.pine, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 700 }}>{bas}</div>
        <div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>{ad}</div>
          <div style={{ fontSize: 13, color: R.muted }}>{String(m.vergi_no ? 'VN: ' + m.vergi_no : '')} {m.faaliyet_alani ? '· ' + m.faaliyet_alani : ''}</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 6, marginBottom: 18, overflowX: 'auto' }}>
        {SEKMELER.map(s => (
          <button key={s.k} onClick={() => setTab(s.k)} style={{ padding: '8px 16px', borderRadius: 20, border: `1px solid ${tab === s.k ? R.pine : R.border}`, background: tab === s.k ? R.pine : '#fff', color: tab === s.k ? '#fff' : R.ink, cursor: 'pointer', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap' }}>
            {s.ad}{s.k === 'onay' && onaylar.length > 0 ? ` (${onaylar.length})` : ''}
          </button>
        ))}
      </div>

      {msg && <div style={{ ...card, color: R.pine, fontSize: 13 }}>{msg}</div>}

      {tab === 'bilgiler' && (
        <div style={card}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {[['Şirket Adı', m.sirket_adi], ['Vergi No', m.vergi_no], ['Yetkili', m.yetkili_kisi], ['Telefon', m.telefon], ['E-posta', m.email], ['Şirket Türü', m.sirket_turu], ['Faaliyet', m.faaliyet_alani]].map(([k, v]) => (
              <div key={String(k)}><div style={label}>{String(k)}</div><div style={{ fontSize: 14 }}>{v ? String(v) : '—'}</div></div>
            ))}
          </div>
          {m.notlar ? <div style={{ marginTop: 12 }}><div style={label}>Notlar</div><div style={{ fontSize: 14 }}>{String(m.notlar)}</div></div> : null}
          <button onClick={() => router.push('/dashboard/mali/musteriler')} style={{ marginTop: 16, background: R.cream, border: `1px solid ${R.border}`, color: R.ink, padding: '8px 16px', borderRadius: 8, cursor: 'pointer', fontSize: 13 }}>Bilgileri düzenle (Müşteri Yönetimi)</button>
        </div>
      )}

      {tab === 'baglanti' && (
        <BaglantiSekmesi m={m} kimlik={kimlik} yetki={yetki} token={token} h={h} id={id} card={card} label={label} inp={inp} yukle={yukle} setMsg={setMsg} />
      )}

      {tab === 'onay' && (
        <div style={card}>
          {onaylar.length === 0 ? <div style={{ color: R.muted, fontSize: 14 }}>Onay bekleyen kalem yok.</div> : onaylar.map(o => (
            <div key={String(o.id)} style={{ borderBottom: `1px solid ${R.border}`, padding: '12px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
                <div>
                  <span style={{ fontSize: 11, color: R.pine, fontWeight: 700, textTransform: 'uppercase' }}>{String(o.tur)}</span>
                  <div style={{ fontSize: 14, marginTop: 2 }}>{String(o.ozet)}</div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button onClick={() => onayEylem(String(o.id), 'onayla')} style={{ background: R.pine, color: '#fff', border: 'none', padding: '6px 12px', borderRadius: 7, cursor: 'pointer', fontSize: 12 }}>Onayla</button>
                  <button onClick={() => onayEylem(String(o.id), 'reddet')} style={{ background: '#fff', color: R.warn, border: `1px solid ${R.border}`, padding: '6px 12px', borderRadius: 7, cursor: 'pointer', fontSize: 12 }}>Reddet</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'gecmis' && (
        <div>
          <div style={card}>
            <div style={{ fontWeight: 700, marginBottom: 10 }}>Sonuçlar</div>
            {gecmis.sonuclar.length === 0 ? <div style={{ color: R.muted, fontSize: 14 }}>Henüz sonuç yok.</div> : gecmis.sonuclar.map(s => (
              <div key={String(s.id)} style={{ fontSize: 13, padding: '6px 0', borderBottom: `1px solid ${R.border}` }}>
                <span style={{ color: R.muted }}>{String(s.tur)}</span> · {String(s.baslik)} <span style={{ color: R.gold }}>[{String(s.durum)}]</span>
              </div>
            ))}
          </div>
          <div style={card}>
            <div style={{ fontWeight: 700, marginBottom: 10 }}>İşlem geçmişi (denetim)</div>
            {gecmis.log.length === 0 ? <div style={{ color: R.muted, fontSize: 14 }}>Kayıt yok.</div> : gecmis.log.map(l => (
              <div key={String(l.id)} style={{ fontSize: 12.5, padding: '5px 0', borderBottom: `1px solid ${R.border}`, color: R.ink }}>
                <span style={{ color: R.muted }}>{new Date(String(l.created_at)).toLocaleString('tr-TR')}</span> · <b>{String(l.eylem)}</b>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function BaglantiSekmesi(props: {
  m: Record<string, unknown>; kimlik: Record<string, unknown>[]; yetki: Record<string, unknown>[]; token: string
  h: (t: string) => Record<string, string>; id: string; card: React.CSSProperties; label: React.CSSProperties; inp: React.CSSProperties
  yukle: (t: string) => void; setMsg: (s: string) => void
}) {
  const { m, kimlik, yetki, token, h, id, card, label, inp, yukle, setMsg } = props
  const [sistem, setSistem] = useState(String(m.muhasebe_sistemi || ''))
  const [tip, setTip] = useState(String(m.baglanti_tipi || ''))
  const [kAd, setKAd] = useState(''); const [kParola, setKParola] = useState('')
  const aktifKimlik = kimlik.find(k => k.aktif)
  const aktifYetki = yetki.find(y => y.aktif)

  async function sistemKaydet() {
    await fetch('/api/mali/musteriler', { method: 'PUT', headers: h(token), body: JSON.stringify({ id, muhasebe_sistemi: sistem, baglanti_tipi: tip }) })
    setMsg('Bağlantı tercihleri kaydedildi.'); yukle(token)
  }
  async function kimlikKaydet() {
    if (!sistem || !tip) { setMsg('Önce muhasebe sistemi ve bağlantı tipini seçin.'); return }
    await fetch('/api/mali/musteri-dosyasi/kimlik', { method: 'POST', headers: h(token), body: JSON.stringify({ musteri_id: id, muhasebe_sistemi: sistem, baglanti_tipi: tip, kimlik: { kullanici: kAd, parola: kParola } }) })
    setKAd(''); setKParola(''); setMsg('Kimlik şifrelenerek kaydedildi (yalnızca worker çözebilir).'); yukle(token)
  }
  async function baglantiKes() {
    if (!confirm('Bağlantı kesilsin ve kimlik silinsin mi?')) return
    await fetch('/api/mali/musteri-dosyasi/kimlik?musteri_id=' + id, { method: 'DELETE', headers: h(token) })
    setMsg('Bağlantı kesildi; kimlik silindi.'); yukle(token)
  }
  const secilen = MUHASEBE_SISTEMLERI.find(s => s.anahtar === sistem)

  return (
    <div>
      <div style={card}>
        <div style={{ fontWeight: 700, marginBottom: 12 }}>Muhasebe sistemi & bağlantı</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div><div style={label}>Muhasebe sistemi</div>
            <select value={sistem} onChange={e => { setSistem(e.target.value); const s = MUHASEBE_SISTEMLERI.find(x => x.anahtar === e.target.value); if (s && !s.modlar.includes(tip as never)) setTip(s.modlar[0]) }} style={{ ...inp, cursor: 'pointer' }}>
              <option value=''>Seçin…</option>
              {MUHASEBE_SISTEMLERI.map(s => <option key={s.anahtar} value={s.anahtar}>{s.ad}{s.apiVar ? ' (API)' : ''}</option>)}
            </select>
          </div>
          <div><div style={label}>Bağlantı tipi</div>
            <select value={tip} onChange={e => setTip(e.target.value)} style={{ ...inp, cursor: 'pointer' }}>
              <option value=''>Seçin…</option>
              {(secilen?.modlar || ['api', 'web', 'rdp']).map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}
            </select>
          </div>
        </div>
        <div style={{ fontSize: 12, color: R.muted, marginTop: 8 }}>Çözümleme sırası: API (varsa) → web → rdp. Türk KOBİ'lerin çoğunda API yok; web/rdp birincil yoldur.</div>
        <button onClick={sistemKaydet} style={{ marginTop: 12, background: R.pine, color: '#fff', border: 'none', padding: '9px 18px', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>Kaydet</button>
      </div>

      <div style={card}>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>Kimlik kasası</div>
        <div style={{ fontSize: 12, color: R.muted, marginBottom: 12 }}>Kimlik zarf-şifreleme ile saklanır (AES-256-GCM); düz metin tarayıcıya/loga asla gitmez, yalnızca worker içinde bellekte çözülür.</div>
        {aktifKimlik ? (
          <div style={{ fontSize: 13, marginBottom: 12 }}>
            <span style={{ color: R.pine, fontWeight: 600 }}>Bir kimlik tanımlı</span> — {String(aktifKimlik.muhasebe_sistemi)}/{String(aktifKimlik.baglanti_tipi)} · {Object.entries((aktifKimlik.maske as Record<string, string>) || {}).map(([k, v]) => `${k}: ${v}`).join(', ')}
          </div>
        ) : <div style={{ fontSize: 13, color: R.muted, marginBottom: 12 }}>Kimlik tanımlı değil.</div>}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div><div style={label}>Kullanıcı adı</div><input value={kAd} onChange={e => setKAd(e.target.value)} style={inp} autoComplete='off' /></div>
          <div><div style={label}>Parola</div><input type='password' value={kParola} onChange={e => setKParola(e.target.value)} style={inp} autoComplete='new-password' /></div>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button onClick={kimlikKaydet} style={{ background: R.pine, color: '#fff', border: 'none', padding: '9px 18px', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>Kimliği kaydet/güncelle</button>
          {aktifKimlik && <button onClick={baglantiKes} style={{ background: '#fff', color: R.warn, border: `1px solid ${R.border}`, padding: '9px 18px', borderRadius: 8, cursor: 'pointer', fontSize: 13 }}>Bağlantıyı kes</button>}
        </div>
      </div>

      <YetkiKart aktifYetki={aktifYetki} token={token} h={h} id={id} card={card} label={label} inp={inp} yukle={yukle} setMsg={setMsg} />
    </div>
  )
}

function YetkiKart(props: { aktifYetki: Record<string, unknown> | undefined; token: string; h: (t: string) => Record<string, string>; id: string; card: React.CSSProperties; label: React.CSSProperties; inp: React.CSSProperties; yukle: (t: string) => void; setMsg: (s: string) => void }) {
  const { aktifYetki, token, h, id, card, label, inp, yukle, setMsg } = props
  const [veren, setVeren] = useState(''); const [metin, setMetin] = useState(''); const [kapsam, setKapsam] = useState<string[]>([])
  async function yetkiVer() {
    if (!metin.trim() || kapsam.length === 0) { setMsg('Onam metni ve en az bir kapsam gerekli.'); return }
    await fetch('/api/mali/musteri-dosyasi/yetki', { method: 'POST', headers: h(token), body: JSON.stringify({ musteri_id: id, onam_metni: metin, yetki_veren: veren, kapsam }) })
    setMetin(''); setVeren(''); setKapsam([]); setMsg('Yetki/KVKK onam kaydı oluşturuldu.'); yukle(token)
  }
  return (
    <div style={card}>
      <div style={{ fontWeight: 700, marginBottom: 6 }}>Yetki / KVKK onam kaydı</div>
      <div style={{ fontSize: 12, color: R.muted, marginBottom: 12 }}>Otomasyon yalnızca geçerli bir yetki kaydıyla çalışır (mükellef, müşaviri bu erişim için yetkilendirdi).</div>
      {aktifYetki ? (
        <div style={{ fontSize: 13, marginBottom: 12, color: R.pine }}>Aktif yetki var — kapsam: {((aktifYetki.kapsam as string[]) || []).map(k => KAPSAM_AD[k] || k).join(', ')} {aktifYetki.yetki_veren ? `· ${String(aktifYetki.yetki_veren)}` : ''}</div>
      ) : <div style={{ fontSize: 13, color: R.warn, marginBottom: 12 }}>Aktif yetki yok — otomasyon çalıştırılamaz.</div>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        {KAPSAMLAR.map(k => (
          <button key={k} onClick={() => setKapsam(p => p.includes(k) ? p.filter(x => x !== k) : [...p, k])} style={{ padding: '6px 12px', borderRadius: 18, border: `1px solid ${kapsam.includes(k) ? R.pine : R.border}`, background: kapsam.includes(k) ? R.pine : '#fff', color: kapsam.includes(k) ? '#fff' : R.ink, cursor: 'pointer', fontSize: 12 }}>{KAPSAM_AD[k]}</button>
        ))}
      </div>
      <div style={{ marginBottom: 10 }}><div style={label}>Yetkiyi veren (mükellef yetkilisi)</div><input value={veren} onChange={e => setVeren(e.target.value)} style={inp} /></div>
      <div><div style={label}>Onam metni</div><textarea value={metin} onChange={e => setMetin(e.target.value)} rows={2} style={{ ...inp, resize: 'vertical' }} placeholder='Mükellef, müşavirin bu kimlikle sistemine yetkili erişimini onayladı…' /></div>
      <button onClick={yetkiVer} style={{ marginTop: 12, background: R.pine, color: '#fff', border: 'none', padding: '9px 18px', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>Yetki kaydını oluştur</button>
    </div>
  )
}
