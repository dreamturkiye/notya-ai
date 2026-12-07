'use client'
export const dynamic = 'force-dynamic'
/**
 * MALI-EKIP-01 — Büro kullanıcıları (ekip): mali müşavirlik bürosu personel yönetimi.
 * Doktor "Personel" bölümünün (app/dashboard/doktor/personel) mali karşılığı — aynı davet + yetki modeli,
 * aynı görünüm dili (CHROME_RENK/FONT, ni-card). Roller: sekreter, ofis asistanı, muhasebe elemanı, stajyer.
 * Müşavir davet eder, rolü ve mükellef erişim kapsamını belirler, pasif yapar veya kaldırır. Türkiye only.
 */
import React, { useEffect, useState, useCallback } from 'react'
import { createClient } from '@supabase/supabase-js'
import { CHROME_RENK as R, CHROME_FONT } from '@/lib/doktor/chromeTheme'
import {
  MALI_PERSONEL_ROLLERI, maliPersonelRoluMu, MALI_ROL_ETIKETI_TR, MALI_ROL_KISA_ETIKETI_TR,
  MALI_ROL_ACIKLAMASI_TR, type MaliPersonelRol,
} from '@/lib/mali/personel/yetki'

type EkipSatiri = {
  id: string; ad: string; soyad: string; adSoyad: string; email: string; rol: string
  aktif: boolean; tumMusteriler: boolean; musteriIds: string[]
  davetBeklemede: boolean; davetSuresiDoldu: boolean
}
type Musteri = { id: string; sirket_adi: string }

function sb() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
}

export default function MaliEkipAyar() {
  const [token, setToken] = useState<string | null>(null)
  const [liste, setListe] = useState<EkipSatiri[]>([])
  const [musteriler, setMusteriler] = useState<Musteri[]>([])
  const [yukleniyor, setYukleniyor] = useState(true)
  const [hata, setHata] = useState('')

  const [ad, setAd] = useState('')
  const [soyad, setSoyad] = useState('')
  const [email, setEmail] = useState('')
  const [yeniRol, setYeniRol] = useState<MaliPersonelRol>('sekreter')
  const [tumMusteriler, setTumMusteriler] = useState(true)
  const [secilenMusteriler, setSecilenMusteriler] = useState<string[]>([])
  const [kaydediyor, setKaydediyor] = useState(false)
  const [sonDavetLinki, setSonDavetLinki] = useState<{ adSoyad: string; link: string } | null>(null)
  const [kopyalandi, setKopyalandi] = useState(false)
  const [kapsamAcik, setKapsamAcik] = useState<string | null>(null)

  const basliklar = useCallback((t: string) => ({ Authorization: 'Bearer ' + t }), [])

  const yukle = useCallback(async (t: string) => {
    setYukleniyor(true); setHata('')
    try {
      const [re, rm] = await Promise.all([
        fetch('/api/mali/ekip', { headers: basliklar(t), cache: 'no-store' }),
        fetch('/api/mali/musteriler', { headers: basliklar(t), cache: 'no-store' }),
      ])
      if (re.status === 403) { setHata('Bu sayfa yalnızca müşavir hesabı içindir.'); setListe([]); return }
      if (!re.ok) { setHata('Ekip listesi alınamadı.'); return }
      const de = await re.json()
      setListe(de.personel || [])
      const dm = await rm.json().catch(() => ({}))
      setMusteriler((dm?.data || []).map((m: { id: string; sirket_adi: string }) => ({ id: String(m.id), sirket_adi: String(m.sirket_adi || 'Mükellef') })))
    } catch { setHata('Ekip listesi alınamadı.') } finally { setYukleniyor(false) }
  }, [basliklar])

  useEffect(() => {
    (async () => {
      const { data: { session } } = await sb().auth.getSession()
      if (!session) { window.location.href = '/giris/mali'; return }
      setToken(session.access_token)
      await yukle(session.access_token)
    })()
  }, [yukle])

  async function davetGonder(e: React.FormEvent) {
    e.preventDefault()
    if (!token) return
    if (!ad.trim() || !soyad.trim() || !email.trim()) { setHata('Ad, soyad ve e-posta zorunludur.'); return }
    setKaydediyor(true); setHata(''); setSonDavetLinki(null)
    try {
      const r = await fetch('/api/mali/ekip', {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...basliklar(token) },
        body: JSON.stringify({ ad: ad.trim(), soyad: soyad.trim(), email: email.trim(), rol: yeniRol, tumMusteriler, musteriIds: tumMusteriler ? [] : secilenMusteriler }),
      })
      const d = await r.json()
      if (!r.ok) { setHata(d.error || 'Personel eklenemedi.'); return }
      setSonDavetLinki({ adSoyad: `${ad.trim()} ${soyad.trim()}`, link: d.davetLinki })
      setAd(''); setSoyad(''); setEmail(''); setTumMusteriler(true); setSecilenMusteriler([])
      await yukle(token)
    } catch { setHata('Personel eklenemedi. Bağlantınızı kontrol edin.') } finally { setKaydediyor(false) }
  }

  async function patch(id: string, govde: Record<string, unknown>): Promise<Record<string, unknown> | null> {
    if (!token) return null
    try {
      const r = await fetch(`/api/mali/ekip/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', ...basliklar(token) }, body: JSON.stringify(govde) })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) { setHata(d.error || 'İşlem tamamlanamadı.'); return null }
      return d
    } catch { setHata('İşlem tamamlanamadı. Bağlantınızı kontrol edin.'); return null }
  }

  async function aktiflikDegistir(id: string, aktif: boolean) { await patch(id, { aktif }); if (token) await yukle(token) }

  async function rolDegistir(id: string, rol: MaliPersonelRol, eski: string) {
    if (rol === eski) return
    if (!confirm(`Bu personelin rolü "${MALI_ROL_KISA_ETIKETI_TR[rol]}" olarak değişsin mi? Yeni yetkiler hemen geçerli olur.`)) { if (token) await yukle(token); return }
    await patch(id, { rol }); if (token) await yukle(token)
  }

  async function davetiYenile(p: EkipSatiri) {
    const d = await patch(p.id, { yeniDavet: true })
    if (d?.davetLinki) setSonDavetLinki({ adSoyad: p.adSoyad || `${p.ad} ${p.soyad}`.trim(), link: String(d.davetLinki) })
    if (token) await yukle(token)
  }

  async function kaldir(id: string) {
    if (!token) return
    if (!confirm('Bu personeli tamamen kaldırmak istiyor musunuz?')) return
    try { await fetch(`/api/mali/ekip/${id}`, { method: 'DELETE', headers: basliklar(token) }); await yukle(token) } catch { /* yok */ }
  }

  async function kapsamKaydet(p: EkipSatiri, tum: boolean, ids: string[]) {
    await patch(p.id, { tumMusteriler: tum, musteriIds: tum ? [] : ids })
    setKapsamAcik(null)
    if (token) await yukle(token)
  }

  function linkiKopyala() {
    if (!sonDavetLinki) return
    navigator.clipboard?.writeText(sonDavetLinki.link).then(() => { setKopyalandi(true); setTimeout(() => setKopyalandi(false), 2000) })
  }

  const kutu: React.CSSProperties = { width: '100%', background: '#fff', border: `1px solid ${R.border}`, borderRadius: 10, color: R.ink, fontSize: 14, padding: '10px 12px', boxSizing: 'border-box' }
  const aksiyonBtn: React.CSSProperties = { background: '#EFE9DC', border: 'none', color: R.ink, borderRadius: 8, padding: '6px 12px', minHeight: 40, fontSize: 12, cursor: 'pointer' }
  const dugme: React.CSSProperties = { background: R.pine, border: 'none', color: '#fff', borderRadius: 10, padding: '11px 20px', fontSize: 14, fontWeight: 600, cursor: 'pointer' }

  return (
    <div style={{ fontFamily: CHROME_FONT.sans, color: R.ink }}>
      <a href="/dashboard/mali/ayarlar" style={{ fontFamily: CHROME_FONT.serif, fontStyle: 'italic', fontSize: 15, color: '#6d6055', marginBottom: 4, display: 'inline-block', textDecoration: 'none' }}>‹ Ayarlar</a>
      <h1 style={{ fontFamily: CHROME_FONT.serif, fontWeight: 500, fontSize: 32, margin: '0 0 4px', color: '#2e251d', letterSpacing: '-0.02em' }}>Büro kullanıcıları</h1>
      <p style={{ color: R.muted, fontSize: 14, marginBottom: 20, maxWidth: 580 }}>
        Büro çalışanlarınızı ad, soyad ve rolleriyle davet edin. Her rol yalnızca kendi işine yetecek kadar erişir:
        hiçbiri kimlik kasasına (mükellef giriş bilgileri), ayarlara ya da silmeye erişemez; beyanname ve MASAK
        bildirimleri yalnız sizde kalır. İstediğiniz personeli yalnızca belirli mükelleflerle de sınırlayabilirsiniz.
        Rolü ya da erişimi istediğiniz an değiştirebilir, erişimi kapatabilirsiniz. Her çalışan kendi e-posta ve
        şifresiyle <strong>notya.io/giris/mali</strong> adresinden giriş yapar.
      </p>

      <div style={{ maxWidth: 680, width: '100%' }}>
        {hata && <div style={{ background: 'rgba(164,91,62,0.08)', border: '1px solid rgba(164,91,62,0.25)', borderRadius: 10, padding: '10px 12px', fontSize: 13, color: R.warn, marginBottom: 16 }}>{hata}</div>}

        {/* Davet formu */}
        <form onSubmit={davetGonder} style={{ background: '#fff', border: `1px solid ${R.border}`, borderRadius: 16, padding: 18, boxShadow: '0 8px 18px rgba(58,44,34,0.045)' }}>
          <h3 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 700 }}>Personel davet et</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label><span style={{ fontSize: 12, color: R.muted, display: 'block', marginBottom: 4 }}>Ad *</span>
              <input style={kutu} value={ad} onChange={(e) => setAd(e.target.value)} placeholder="Örn. Ayşe" autoComplete="given-name" /></label>
            <label><span style={{ fontSize: 12, color: R.muted, display: 'block', marginBottom: 4 }}>Soyad *</span>
              <input style={kutu} value={soyad} onChange={(e) => setSoyad(e.target.value)} placeholder="Örn. Yılmaz" autoComplete="family-name" /></label>
            <label style={{ gridColumn: '1 / -1' }}><span style={{ fontSize: 12, color: R.muted, display: 'block', marginBottom: 4 }}>Rol *</span>
              <select style={{ ...kutu, minHeight: 44 }} value={yeniRol} onChange={(e) => setYeniRol(e.target.value as MaliPersonelRol)}>
                {MALI_PERSONEL_ROLLERI.map((r) => <option key={r} value={r}>{MALI_ROL_ETIKETI_TR[r]}</option>)}
              </select>
              <p style={{ fontSize: 12, color: R.muted, marginTop: 6, lineHeight: 1.5 }}>{MALI_ROL_ACIKLAMASI_TR[yeniRol]}</p>
            </label>
            <label style={{ gridColumn: '1 / -1' }}><span style={{ fontSize: 12, color: R.muted, display: 'block', marginBottom: 4 }}>E-posta *</span>
              <input style={kutu} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="personel@ornek.com" autoComplete="email" /></label>
          </div>

          {/* Mükellef erişim kapsamı */}
          <div style={{ marginTop: 14, padding: 12, background: R.cream, border: `1px solid ${R.border}`, borderRadius: 12 }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Mükellef erişimi</div>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, marginBottom: 6, cursor: 'pointer' }}>
              <input type="radio" checked={tumMusteriler} onChange={() => setTumMusteriler(true)} /> Tüm mükelleflere erişebilir
            </label>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, cursor: 'pointer' }}>
              <input type="radio" checked={!tumMusteriler} onChange={() => setTumMusteriler(false)} /> Yalnızca seçtiğim mükellefler
            </label>
            {!tumMusteriler && (
              <div style={{ marginTop: 10, maxHeight: 180, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
                {musteriler.length === 0 && <span style={{ fontSize: 12, color: R.muted }}>Henüz mükellef eklenmemiş.</span>}
                {musteriler.map((m) => (
                  <label key={m.id} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, cursor: 'pointer' }}>
                    <input type="checkbox" checked={secilenMusteriler.includes(m.id)} onChange={(e) => setSecilenMusteriler((p) => e.target.checked ? [...p, m.id] : p.filter((x) => x !== m.id))} />
                    {m.sirket_adi}
                  </label>
                ))}
              </div>
            )}
          </div>

          <button type="submit" style={{ ...dugme, marginTop: 16 }} disabled={kaydediyor}>{kaydediyor ? 'Gönderiliyor…' : 'Davet linki oluştur'}</button>
        </form>

        {sonDavetLinki && (
          <div style={{ background: '#fff', border: '1px solid #2E6E4E', borderRadius: 16, padding: 16, marginTop: 12 }}>
            <h3 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 700 }}>{sonDavetLinki.adSoyad} için davet hazır</h3>
            <p style={{ fontSize: 12.5, color: R.muted, marginBottom: 8, lineHeight: 1.5 }}>
              Bu linki WhatsApp ya da SMS ile personelinize gönderin — 7 gün geçerlidir, tek kullanımlıktır. Personel linki açıp şifresini belirler, sonra kendi e-posta ve şifresiyle giriş yapar. Link kaybolursa listeden &ldquo;Yeni davet linki&rdquo;ne dokunun.
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <input style={kutu} readOnly value={sonDavetLinki.link} onFocus={(e) => e.target.select()} />
              <button type="button" onClick={linkiKopyala} style={{ ...dugme, width: 'auto', padding: '0 16px' }}>{kopyalandi ? 'Kopyalandı ✓' : 'Kopyala'}</button>
            </div>
          </div>
        )}

        {/* Liste */}
        <div style={{ marginTop: 20 }}>
          {yukleniyor && <p style={{ color: R.muted }}>Yükleniyor…</p>}
          {!yukleniyor && liste.length === 0 && <p style={{ color: R.muted }}>Henüz personel eklenmedi.</p>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {liste.map((p) => (
              <div key={p.id} style={{ background: '#fff', border: `1px solid ${R.border}`, borderRadius: 16, padding: 14, boxShadow: '0 8px 18px rgba(58,44,34,0.045)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>
                      {p.adSoyad || `${p.ad} ${p.soyad}`.trim()}{' '}
                      <span style={{ fontWeight: 400, color: R.muted, fontSize: 12 }}>· {maliPersonelRoluMu(p.rol) ? MALI_ROL_KISA_ETIKETI_TR[p.rol] : 'Personel'}</span>
                    </div>
                    <div style={{ fontSize: 13, color: R.muted }}>{p.email}</div>
                    <div style={{ fontSize: 12, marginTop: 4 }}>
                      {p.davetSuresiDoldu && <span style={{ color: R.warn }}>Davetin süresi doldu</span>}
                      {!p.davetSuresiDoldu && p.davetBeklemede && <span style={{ color: '#B4832F' }}>Davet bekleniyor</span>}
                      {!p.davetBeklemede && <span style={{ color: p.aktif ? '#3F7D4A' : R.muted }}>{p.aktif ? 'Aktif' : 'Pasif'}</span>}
                      <span style={{ color: R.muted }}>{' · '}{p.tumMusteriler ? 'Tüm mükellefler' : `${p.musteriIds.length} mükellef`}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <select aria-label={`${p.adSoyad} rolü`} value={maliPersonelRoluMu(p.rol) ? p.rol : 'sekreter'} onChange={(e) => rolDegistir(p.id, e.target.value as MaliPersonelRol, p.rol)} style={{ ...aksiyonBtn, minHeight: 44, cursor: 'pointer' }}>
                      {MALI_PERSONEL_ROLLERI.map((r) => <option key={r} value={r}>{MALI_ROL_KISA_ETIKETI_TR[r]}</option>)}
                    </select>
                    <button type="button" onClick={() => setKapsamAcik(kapsamAcik === p.id ? null : p.id)} style={aksiyonBtn}>Mükellef erişimi</button>
                    {p.davetBeklemede && <button type="button" onClick={() => davetiYenile(p)} style={aksiyonBtn}>Yeni davet linki</button>}
                    {!p.davetBeklemede && <button type="button" onClick={() => aktiflikDegistir(p.id, !p.aktif)} style={aksiyonBtn}>{p.aktif ? 'Pasif yap' : 'Aktif yap'}</button>}
                    <button type="button" onClick={() => kaldir(p.id)} style={{ ...aksiyonBtn, color: R.warn }}>Kaldır</button>
                  </div>
                </div>
                {kapsamAcik === p.id && (
                  <KapsamDuzenle p={p} musteriler={musteriler} onKaydet={kapsamKaydet} renk={R} dugme={dugme} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function KapsamDuzenle({ p, musteriler, onKaydet, renk, dugme }: {
  p: EkipSatiri; musteriler: Musteri[]
  onKaydet: (p: EkipSatiri, tum: boolean, ids: string[]) => void
  renk: typeof R; dugme: React.CSSProperties
}) {
  const [tum, setTum] = useState(p.tumMusteriler)
  const [ids, setIds] = useState<string[]>(p.musteriIds)
  return (
    <div style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${renk.border}` }}>
      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Mükellef erişimi</div>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, marginBottom: 6, cursor: 'pointer' }}>
        <input type="radio" checked={tum} onChange={() => setTum(true)} /> Tüm mükelleflere erişebilir
      </label>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, cursor: 'pointer' }}>
        <input type="radio" checked={!tum} onChange={() => setTum(false)} /> Yalnızca seçtiğim mükellefler
      </label>
      {!tum && (
        <div style={{ marginTop: 10, maxHeight: 180, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {musteriler.length === 0 && <span style={{ fontSize: 12, color: renk.muted }}>Henüz mükellef eklenmemiş.</span>}
          {musteriler.map((m) => (
            <label key={m.id} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, cursor: 'pointer' }}>
              <input type="checkbox" checked={ids.includes(m.id)} onChange={(e) => setIds((prev) => e.target.checked ? [...prev, m.id] : prev.filter((x) => x !== m.id))} />
              {m.sirket_adi}
            </label>
          ))}
        </div>
      )}
      <button type="button" onClick={() => onKaydet(p, tum, ids)} style={{ ...dugme, marginTop: 12 }}>Erişimi kaydet</button>
    </div>
  )
}
