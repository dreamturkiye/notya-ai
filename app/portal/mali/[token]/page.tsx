'use client'
export const dynamic = "force-dynamic"
import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams } from 'next/navigation'

/*
 * MALI-PORTAL-PREMIUM-01 + MALI-PORTAL-OTP-01 (2026-12-07)
 * Public müşteri (mükellef) portal — premium Notya Mali look (navy + teal, client-simple) behind a KVKK
 * access gate. Nothing identifying renders until the second factor (e-mail OTP or müşavir PIN) passes.
 * Brand = the OWNING müşavir's büro (from the token's müşteri → that müşavir's profil), never a global
 * app/product name — so the old "firma adı = PhishSimAi" cross-product leak cannot recur.
 */

type BeyanItem = { id: string; beyan_turu: string; son_gun: string; tamamlandi: boolean; aciklama: string }
type Musteri = { sirket_adi: string; yetkili_kisi: string; faaliyet_alani: string; sirket_turu: string }
type Buro = { ad: string; unvan: string; lisans: string }
type Eksik = { turu: string; ad: string }
type Durum = { pinVar: boolean; otpKullanilabilir: boolean; kilitli: boolean; kalanSaniye: number }

// Notya Mali palette (matches the /mali landing tokens) — self-contained; this page has no chrome.
const C = {
  navyDeep: '#07131f', navy: '#0b1f33', ink: '#0a1a2b', ink2: '#16314a',
  teal: '#10b3a3', tealDeep: '#0a7a71', tealBright: '#27d6c3',
  paper: '#f4f8f7', paper2: '#e7f0ee', slate: '#3e5a66',
  onNavy: '#eaf3f2', onNavyDim: '#9fbac1',
  line: 'rgba(10,26,43,0.12)', amber: '#b4791a', amberBg: '#fbf3e2', crimson: '#b4182d', crimsonBg: '#fbecee',
}
const FONT = "'Segoe UI',system-ui,-apple-system,sans-serif"

export default function MusteriPortalPage() {
  const { token } = useParams() as { token: string }
  const [faz, setFaz] = useState<'yukleniyor' | 'kapi' | 'veri' | 'hata'>('yukleniyor')
  const [error, setError] = useState('')

  // gate state
  const [durum, setDurum] = useState<Durum | null>(null)
  const [kapiAsama, setKapiAsama] = useState<'secim' | 'otp' | 'pin'>('secim')
  const [kod, setKod] = useState('')
  const [kapiMesaj, setKapiMesaj] = useState('')
  const [kapiHata, setKapiHata] = useState('')
  const [islemde, setIslemde] = useState(false)

  // data state
  const [musteri, setMusteri] = useState<Musteri | null>(null)
  const [buro, setBuro] = useState<Buro | null>(null)
  const [beyanlar, setBeyanlar] = useState<BeyanItem[]>([])
  const [eksik, setEksik] = useState<Eksik[]>([])
  const [donem, setDonem] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadMsg, setUploadMsg] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const kapiDurumYukle = useCallback(async () => {
    try {
      const r = await fetch('/api/mali/portal/erisim', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, action: 'durum' }) })
      const d = await r.json()
      if (d.success) { setDurum(d.data); setFaz('kapi') }
      else { setError(d.error || 'Geçersiz veya süresi dolmuş link'); setFaz('hata') }
    } catch { setError('Bağlantı hatası'); setFaz('hata') }
  }, [token])

  const veriYukle = useCallback(async () => {
    try {
      const r = await fetch('/api/mali/portal?token=' + token)
      if (r.status === 401) { await kapiDurumYukle(); return }
      const d = await r.json()
      if (d.success) {
        setMusteri(d.data.musteri); setBuro(d.data.buro || null)
        setBeyanlar(d.data.beyanlar || []); setEksik(d.data.eksikBelgeler || []); setDonem(d.data.donem || '')
        setFaz('veri')
      } else { setError(d.error || 'Geçersiz veya süresi dolmuş link'); setFaz('hata') }
    } catch { setError('Bağlantı hatası'); setFaz('hata') }
  }, [token, kapiDurumYukle])

  useEffect(() => { if (token) veriYukle() }, [token, veriYukle])

  async function otpIste() {
    setIslemde(true); setKapiHata(''); setKapiMesaj('')
    try {
      const r = await fetch('/api/mali/portal/erisim', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, action: 'otp-gonder' }) })
      const d = await r.json()
      if (d.success) { setKapiAsama('otp'); setKapiMesaj(d.message || 'Kod gönderildi.'); setKod('') }
      else setKapiHata(d.error || 'Kod gönderilemedi.')
    } catch { setKapiHata('Bağlantı hatası') } finally { setIslemde(false) }
  }

  async function dogrula(yontem: 'otp' | 'pin') {
    if (!/^\d{6}$/.test(kod)) { setKapiHata('6 haneli kodu girin.'); return }
    setIslemde(true); setKapiHata('')
    try {
      const r = await fetch('/api/mali/portal/erisim', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, action: 'dogrula', yontem, kod }) })
      const d = await r.json()
      if (d.success) { setFaz('yukleniyor'); await veriYukle() }
      else {
        setKapiHata(d.error || 'Kod hatalı.')
        if (d.kilitli) setDurum((p) => p ? { ...p, kilitli: true, kalanSaniye: d.kalanSaniye || 0 } : p)
      }
    } catch { setKapiHata('Bağlantı hatası') } finally { setIslemde(false) }
  }

  async function belgeYukle() {
    const files = fileRef.current?.files
    if (!files || !files.length) { setUploadMsg('Lütfen en az bir belge seçin'); return }
    setUploading(true); setUploadMsg('')
    const form = new FormData()
    form.append('token', token)
    if (donem) form.append('donem', donem)
    Array.from(files).forEach((f) => form.append('files', f))
    try {
      const r = await fetch('/api/mali/portal', { method: 'POST', body: form })
      if (r.status === 401) { setUploading(false); setFaz('yukleniyor'); await kapiDurumYukle(); return }
      const d = await r.json()
      setUploadMsg(d.success ? d.message : (d.error || 'Yükleme başarısız'))
      if (d.success) { if (fileRef.current) fileRef.current.value = ''; veriYukle() }
    } catch { setUploadMsg('Bağlantı hatası') } finally { setUploading(false) }
  }

  // ---- loading / error ----
  if (faz === 'yukleniyor') return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100dvh', fontFamily: FONT, background: C.paper, color: C.slate }}>Yükleniyor…</div>
  )
  if (faz === 'hata') return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100dvh', fontFamily: FONT, flexDirection: 'column', gap: 12, background: C.paper, padding: 24, textAlign: 'center' }}>
      <img src="/mali/notya-mali-mark.png" alt="Notya Mali" width={48} height={48} style={{ opacity: .9 }} />
      <div style={{ fontWeight: 800, fontSize: 18, color: C.ink }}>Geçersiz veya süresi dolmuş bağlantı</div>
      <div style={{ color: C.slate, fontSize: 14, maxWidth: 360 }}>{error || 'Mali müşavirinizden yeni bir portal bağlantısı isteyin.'}</div>
    </div>
  )

  // ---- KVKK access gate (no identifying data shown here) ----
  if (faz === 'kapi') {
    const kilitli = durum?.kilitli
    const dk = durum ? Math.ceil((durum.kalanSaniye || 0) / 60) : 0
    return (
      <div style={{ minHeight: '100dvh', background: `linear-gradient(160deg, ${C.navyDeep}, ${C.navy})`, fontFamily: FONT, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <div style={{ width: '100%', maxWidth: 420, background: '#fff', borderRadius: 18, padding: '32px 26px', boxShadow: '0 24px 60px rgba(7,19,31,0.4)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 6, marginBottom: 20 }}>
            <img src="/mali/notya-mali-mark.png" alt="Notya Mali" width={52} height={52} />
            <div style={{ fontSize: 12, letterSpacing: 1.5, color: C.tealDeep, fontWeight: 700, textTransform: 'uppercase' }}>Güvenli Giriş</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: C.ink }}>Mali Müşavirlik Portalı</div>
            <div style={{ fontSize: 13, color: C.slate, lineHeight: 1.5 }}>Bilgileriniz KVKK kapsamında korunur. Devam etmek için kimliğinizi doğrulayın.</div>
          </div>

          {kilitli ? (
            <div style={{ background: C.crimsonBg, border: `1px solid ${C.crimson}33`, borderRadius: 12, padding: 16, color: C.crimson, fontSize: 14, textAlign: 'center' }}>
              Çok fazla hatalı deneme. Lütfen yaklaşık {dk} dakika sonra tekrar deneyin.
            </div>
          ) : kapiAsama === 'secim' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {durum?.otpKullanilabilir && (
                <button onClick={otpIste} disabled={islemde} style={btnBirincil}>
                  {islemde ? 'Gönderiliyor…' : 'E-posta ile kod al'}
                </button>
              )}
              {durum?.pinVar && (
                <button onClick={() => { setKapiAsama('pin'); setKod(''); setKapiHata(''); setKapiMesaj('') }} style={durum?.otpKullanilabilir ? btnIkincil : btnBirincil}>
                  Müşavirinizin verdiği PIN ile gir
                </button>
              )}
              {!durum?.otpKullanilabilir && !durum?.pinVar && (
                <div style={{ fontSize: 13, color: C.slate, textAlign: 'center', lineHeight: 1.5 }}>
                  Giriş için kayıtlı bir e-posta ya da PIN bulunmuyor. Lütfen mali müşavirinizle iletişime geçin.
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 13, color: C.slate, textAlign: 'center' }}>
                {kapiAsama === 'otp' ? 'E-postanıza gönderilen 6 haneli kodu girin.' : 'Müşavirinizin verdiği 6 haneli PIN’i girin.'}
              </div>
              <input
                value={kod}
                onChange={(e) => setKod(e.target.value.replace(/\D/g, '').slice(0, 6))}
                inputMode="numeric" autoComplete="one-time-code" placeholder="••••••"
                style={{ fontSize: 26, letterSpacing: 10, textAlign: 'center', padding: '12px 10px', border: `1.5px solid ${C.line}`, borderRadius: 12, fontFamily: FONT, color: C.ink }}
              />
              <button onClick={() => dogrula(kapiAsama === 'otp' ? 'otp' : 'pin')} disabled={islemde || kod.length !== 6} style={{ ...btnBirincil, opacity: (islemde || kod.length !== 6) ? .6 : 1 }}>
                {islemde ? 'Doğrulanıyor…' : 'Doğrula ve gir'}
              </button>
              {kapiAsama === 'otp' && (
                <button onClick={otpIste} disabled={islemde} style={btnDuz}>Kodu tekrar gönder</button>
              )}
              <button onClick={() => { setKapiAsama('secim'); setKapiHata(''); setKapiMesaj('') }} style={btnDuz}>Geri</button>
            </div>
          )}

          {kapiMesaj && !kapiHata && <div style={{ marginTop: 14, fontSize: 13, color: C.tealDeep, textAlign: 'center' }}>{kapiMesaj}</div>}
          {kapiHata && <div style={{ marginTop: 14, fontSize: 13, color: C.crimson, textAlign: 'center' }}>{kapiHata}</div>}
          <div style={{ marginTop: 22, textAlign: 'center', fontSize: 11, color: '#9fb0b7' }}>Notya Mali · KVKK uyumlu</div>
        </div>
      </div>
    )
  }

  // ---- data (verified) ----
  if (!musteri) return null
  const today = new Date()
  const upcoming = beyanlar.filter((b) => !b.tamamlandi && new Date(b.son_gun) >= today).sort((a, b) => new Date(a.son_gun).getTime() - new Date(b.son_gun).getTime())
  const completed = beyanlar.filter((b) => b.tamamlandi)
  const overdue = beyanlar.filter((b) => !b.tamamlandi && new Date(b.son_gun) < today)
  const gunKaldi = (iso: string) => Math.ceil((new Date(iso).getTime() - today.getTime()) / 86400000)
  const renkBeyan = (iso: string) => { const g = gunKaldi(iso); return g <= 1 ? C.crimson : g <= 3 ? C.amber : C.tealDeep }
  const buroAd = buro?.ad || 'Mali Müşavirlik'

  return (
    <div style={{ minHeight: '100dvh', background: C.paper, fontFamily: FONT }}>
      {/* Brand header — the OWNING müşavir büro, then the mükellef */}
      <div style={{ background: `linear-gradient(140deg, ${C.navyDeep}, ${C.navy})`, padding: '22px 20px 26px', color: C.onNavy }}>
        <div style={{ maxWidth: 680, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <img src="/mali/notya-mali-mark.png" alt="" width={40} height={40} style={{ flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 11, letterSpacing: 1.4, color: C.tealBright, fontWeight: 700, textTransform: 'uppercase' }}>Mali Müşavirlik Müşteri Portalı</div>
              <div style={{ fontSize: 19, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{buroAd}</div>
            </div>
          </div>
          <div style={{ marginTop: 16, background: 'rgba(234,243,242,0.08)', border: `1px solid ${C.line.replace('0.12', '0.18').replace('10,26,43', '234,243,242')}`, borderRadius: 12, padding: '12px 14px' }}>
            <div style={{ fontSize: 11, color: C.onNavyDim, marginBottom: 2 }}>Mükellef</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#fff' }}>{musteri.sirket_adi}</div>
            <div style={{ fontSize: 12, color: C.onNavyDim, marginTop: 2 }}>{[musteri.yetkili_kisi, musteri.faaliyet_alani].filter(Boolean).join(' · ')}</div>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 680, margin: '0 auto', padding: '18px 16px 40px' }}>
        {/* status cards */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 18 }}>
          {([['Bekleyen', upcoming.length, C.tealDeep], ['Tamamlanan', completed.length, C.teal], ['Geciken', overdue.length, C.crimson]] as const).map(([l, v, c]) => (
            <div key={l} style={{ background: '#fff', borderRadius: 14, padding: '16px 10px', textAlign: 'center', border: `1px solid ${C.line}`, boxShadow: '0 1px 2px rgba(10,26,43,0.04)' }}>
              <div style={{ fontSize: 30, fontWeight: 800, color: c }}>{v}</div>
              <div style={{ fontSize: 12, color: C.slate, marginTop: 2 }}>{l}</div>
            </div>
          ))}
        </div>

        {/* upload */}
        <div style={{ background: '#fff', border: `1px solid ${C.line}`, borderRadius: 14, padding: 16, marginBottom: 16, boxShadow: '0 1px 2px rgba(10,26,43,0.04)' }}>
          <div style={{ fontWeight: 800, fontSize: 15, color: C.ink, marginBottom: 10 }}>Belge Yükle{donem ? ` · ${donem}` : ''}</div>
          {eksik.length > 0 ? (
            <div style={{ background: C.amberBg, border: `1px solid ${C.amber}33`, borderRadius: 10, padding: '10px 12px', marginBottom: 12 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: C.amber, marginBottom: 4 }}>Bu dönem eksik görünen belgeler</div>
              {eksik.map((e, i) => <div key={i} style={{ fontSize: 13, color: C.amber }}>• {e.ad}</div>)}
            </div>
          ) : (
            <div style={{ fontSize: 13, color: C.tealDeep, marginBottom: 12 }}>Bu dönem için eksik belge görünmüyor. Yine de yükleyebilirsiniz.</div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <input ref={fileRef} type="file" multiple accept="image/*,application/pdf,.xlsx,.xls,.xml" style={{ fontSize: 13, color: C.slate }} />
            <button onClick={belgeYukle} disabled={uploading} style={{ ...btnBirincil, width: 'auto', padding: '9px 18px', opacity: uploading ? .6 : 1 }}>{uploading ? 'Yükleniyor…' : 'Gönder'}</button>
          </div>
          {uploadMsg && <div style={{ marginTop: 10, fontSize: 13, color: C.ink }}>{uploadMsg}</div>}
        </div>

        {/* overdue */}
        {overdue.length > 0 && (
          <div style={{ background: C.crimsonBg, border: `1px solid ${C.crimson}33`, borderRadius: 14, padding: '14px 16px', marginBottom: 16 }}>
            <div style={{ fontWeight: 800, color: C.crimson, marginBottom: 8 }}>Geciken Beyanlar ({overdue.length})</div>
            {overdue.map((b) => <div key={b.id} style={{ fontSize: 13, color: '#7a1322', marginBottom: 4 }}>• {b.beyan_turu} — {new Date(b.son_gun).toLocaleDateString('tr-TR')}</div>)}
          </div>
        )}

        {/* upcoming */}
        <div style={{ fontWeight: 800, fontSize: 15, color: C.ink, marginBottom: 12 }}>Yaklaşan Beyanlar</div>
        {upcoming.length === 0 ? (
          <div style={{ background: '#fff', borderRadius: 14, padding: 24, textAlign: 'center', color: C.slate, border: `1px solid ${C.line}` }}>Yaklaşan beyan yok</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {upcoming.slice(0, 10).map((b) => {
              const g = gunKaldi(b.son_gun); const renk = renkBeyan(b.son_gun)
              return (
                <div key={b.id} style={{ background: '#fff', borderRadius: 12, padding: '14px 16px', border: `1px solid ${C.line}`, borderInlineStart: `4px solid ${renk}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 14, color: C.ink }}>{b.beyan_turu}</div>
                    {b.aciklama && <div style={{ fontSize: 12, color: C.slate, marginTop: 2 }}>{b.aciklama}</div>}
                  </div>
                  <div style={{ textAlign: 'end', flexShrink: 0 }}>
                    <div style={{ fontWeight: 800, color: renk, fontSize: 14 }}>{g === 0 ? 'BUGÜN' : g === 1 ? 'YARIN' : g + ' GÜN'}</div>
                    <div style={{ fontSize: 11, color: '#90a4ab' }}>{new Date(b.son_gun).toLocaleDateString('tr-TR')}</div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* completed */}
        {completed.length > 0 && (
          <div style={{ marginTop: 20 }}>
            <div style={{ fontWeight: 800, fontSize: 15, color: C.ink, marginBottom: 12 }}>Tamamlanan Beyanlar</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {completed.slice(0, 5).map((b) => (
                <div key={b.id} style={{ background: C.paper2, borderRadius: 10, padding: '10px 14px', border: `1px solid ${C.line}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, color: C.ink2 }}>{b.beyan_turu}</span>
                  <span style={{ fontSize: 12, color: C.tealDeep, fontWeight: 700 }}>Tamamlandı</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ textAlign: 'center', marginTop: 28, fontSize: 11, color: '#90a4ab', lineHeight: 1.6 }}>
          {buroAd} · Mali Müşavirlik<br />KVKK uyumlu · Notya Mali ile güçlendirilmiştir
        </div>
      </div>
    </div>
  )
}

const btnBirincil: React.CSSProperties = { width: '100%', padding: '12px 16px', background: '#0a7a71', color: '#fff', border: 'none', borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: FONT }
const btnIkincil: React.CSSProperties = { width: '100%', padding: '12px 16px', background: '#fff', color: '#0b1f33', border: '1.5px solid rgba(10,26,43,0.16)', borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: FONT }
const btnDuz: React.CSSProperties = { width: '100%', padding: '8px', background: 'transparent', color: '#3e5a66', border: 'none', borderRadius: 10, fontSize: 13, cursor: 'pointer', fontFamily: FONT }
