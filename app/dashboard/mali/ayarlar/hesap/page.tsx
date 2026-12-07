'use client'
export const dynamic = 'force-dynamic'
/**
 * MALI-AYARLAR-PARITE-01 — Hesabım: profil fotoğrafı + e-posta + şifre + çıkış.
 *
 * Doktor "Hesabım" (app/dashboard/doktor/hesap) sayfasının mali karşılığı; aynı görünüm dili ve aynı
 * yuvarlak avatar bileşeni (DoktorAvatar) kullanılır (görünüm paritesi). Fotoğraf
 * `/api/mali/profil/avatar`'a (şifreli, mali_musavir_ayarlari.profil) gider ve üst çubukta "M" baş
 * harfinin yerine geçer. Şifre, müşavirin kendi Supabase oturumundan güncellenir. Türkiye only.
 */
import { useEffect, useRef, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import DoktorAvatar from '@/components/doktor/DoktorAvatar'
import FotoKirp from '@/components/mali/FotoKirp'
import { AVATAR_IZINLI_MIME, AVATAR_MAX_BYTES, avatarDogrula, AvatarGecersizError } from '@/lib/doktor/avatar'
import { CHROME_RENK as R, CHROME_FONT } from '@/lib/doktor/chromeTheme'

const AVATAR_OLAY = 'notya-mali-avatar-guncellendi'
const AVATAR_ONBELLEK = 'notya_mali_avatar'

async function kucultGorsel(dosya: Blob): Promise<Blob> {
  if (!dosya.type.startsWith('image/')) return dosya
  const url = URL.createObjectURL(dosya)
  try {
    const img = await new Promise<HTMLImageElement>((cz, rd) => {
      const i = new Image(); i.onload = () => cz(i); i.onerror = () => rd(new Error('gorsel okunamadi')); i.src = url
    })
    const enBuyuk = 1024
    const olcek = Math.min(1, enBuyuk / Math.max(img.width, img.height))
    const w = Math.max(1, Math.round(img.width * olcek)), h = Math.max(1, Math.round(img.height * olcek))
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h
    const ctx = canvas.getContext('2d'); if (!ctx) return dosya
    ctx.drawImage(img, 0, 0, w, h)
    const blob = await new Promise<Blob | null>((cz) => canvas.toBlob(cz, 'image/jpeg', 0.85))
    return blob && blob.size > 0 ? blob : dosya
  } finally { URL.revokeObjectURL(url) }
}

function sb() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
}

export default function MaliHesabimPage() {
  const [token, setToken] = useState<string | null>(null)
  const [eposta, setEposta] = useState('')
  const [adSoyad, setAdSoyad] = useState('')
  const [fotoUrl, setFotoUrl] = useState<string | null>(null)
  const [avatarDurum, setAvatarDurum] = useState<'yukleniyor' | 'bos' | 'kaydediyor' | 'kaydedildi'>('yukleniyor')
  const [avatarHata, setAvatarHata] = useState('')
  const [kirpDosya, setKirpDosya] = useState<File | null>(null)
  const dosyaRef = useRef<HTMLInputElement>(null)

  const [yeni, setYeni] = useState('')
  const [tekrar, setTekrar] = useState('')
  const [durum, setDurum] = useState<'bos' | 'kaydediyor' | 'kaydedildi' | 'hata'>('bos')
  const [hata, setHata] = useState('')

  useEffect(() => {
    (async () => {
      const client = sb()
      const { data: { session } } = await client.auth.getSession()
      if (!session) { window.location.href = '/giris/mali'; return }
      setToken(session.access_token)
      setEposta(session.user.email || '')
      try {
        const { data: u } = await client.from('users').select('full_name,first_name,last_name').eq('id', session.user.id).single()
        const isim = String(u?.full_name || `${u?.first_name ?? ''} ${u?.last_name ?? ''}` || '').trim()
        setAdSoyad(isim || 'Müşavir')
      } catch { setAdSoyad('Müşavir') }
      try {
        const r = await fetch('/api/mali/profil/avatar', { headers: { Authorization: 'Bearer ' + session.access_token }, cache: 'no-store' })
        const j = await r.json().catch(() => ({}))
        setFotoUrl(j?.avatar?.dataUrl || null)
      } catch { /* baş harf avatarı geçerli son durum */ }
      setAvatarDurum('bos')
    })()
  }, [])

  function onbellegeYaz(deger: string | null) {
    try { if (deger) localStorage.setItem(AVATAR_ONBELLEK, deger); else localStorage.removeItem(AVATAR_ONBELLEK) } catch { /* yok */ }
    try { window.dispatchEvent(new CustomEvent(AVATAR_OLAY, { detail: { dataUrl: deger } })) } catch { /* yok */ }
  }

  // Fotoğraf seçilince DOĞRUDAN yükleme yok: önce kırpma/konumlandırma penceresi açılır (MALI-FOTO-KIRP-01).
  function fotoSecildi(dosya: File | undefined) {
    if (!dosya || !token) return
    setAvatarHata('')
    if (!(AVATAR_IZINLI_MIME as readonly string[]).includes(dosya.type || '')) {
      setAvatarHata('JPEG, PNG veya WebP bir görsel seçin.')
      if (dosyaRef.current) dosyaRef.current.value = ''
      return
    }
    setKirpDosya(dosya)
  }

  // Kırpma penceresinden gelen (ortalanmış, 512×512 JPEG) blob'u MEVCUT akışla yükler.
  async function avatarYukle(blob: Blob) {
    if (!token) return
    setAvatarHata('')
    setAvatarDurum('kaydediyor')
    let gonderilecek: Blob = blob
    try { gonderilecek = await kucultGorsel(blob) } catch { gonderilecek = blob }
    try { avatarDogrula(gonderilecek.type || 'image/jpeg', gonderilecek.size) }
    catch (e) { setAvatarDurum('bos'); setAvatarHata(e instanceof AvatarGecersizError ? e.message : 'Fotoğraf kabul edilmedi'); return }
    try {
      const form = new FormData()
      form.append('file', gonderilecek, 'avatar.jpg')
      const r = await fetch('/api/mali/profil/avatar', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: form })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || 'Fotoğraf yüklenemedi')
      setFotoUrl(j.avatar.dataUrl)
      onbellegeYaz(j.avatar.dataUrl)
      setAvatarDurum('kaydedildi')
      setTimeout(() => setAvatarDurum('bos'), 3000)
    } catch (e) {
      setAvatarDurum('bos')
      setAvatarHata(e instanceof Error ? e.message : 'Fotoğraf yüklenemedi')
    } finally {
      if (dosyaRef.current) dosyaRef.current.value = ''
    }
  }

  async function fotoKaldir() {
    if (!token) return
    setAvatarHata(''); setAvatarDurum('kaydediyor')
    try {
      const r = await fetch('/api/mali/profil/avatar', { method: 'DELETE', headers: { Authorization: 'Bearer ' + token } })
      if (!r.ok) throw new Error('Fotoğraf kaldırılamadı')
      setFotoUrl(null); onbellegeYaz(null); setAvatarDurum('bos')
    } catch (e) {
      setAvatarDurum('bos')
      setAvatarHata(e instanceof Error ? e.message : 'Fotoğraf kaldırılamadı')
    }
  }

  async function sifreKaydet() {
    setHata('')
    if (yeni.length < 8) { setHata('Şifre en az 8 karakter olmalıdır.'); return }
    if (yeni !== tekrar) { setHata('Şifreler birbirini tutmuyor.'); return }
    setDurum('kaydediyor')
    try {
      const { error } = await sb().auth.updateUser({ password: yeni })
      if (error) throw new Error(error.message || 'Şifre güncellenemedi')
      setDurum('kaydedildi'); setYeni(''); setTekrar('')
      setTimeout(() => setDurum('bos'), 3000)
    } catch (e) {
      setDurum('hata')
      setHata(e instanceof Error ? e.message : 'Şifre güncellenemedi')
    }
  }

  async function cikis() {
    try { await sb().auth.signOut() } catch { /* yönlendirmeye düş */ }
    try {
      Object.keys(localStorage).filter((k) => k.includes('auth-token') || k.includes('supabase')).forEach((k) => localStorage.removeItem(k))
    } catch { /* yok */ }
    window.location.href = '/giris/mali'
  }

  const kutu: React.CSSProperties = { width: '100%', background: '#FFFFFF', border: `1px solid ${R.border}`, borderRadius: 8, color: R.ink, fontSize: 14, padding: '10px 12px', boxSizing: 'border-box' }
  const dugme: React.CSSProperties = { background: R.pine, border: 'none', color: '#FAF8F4', borderRadius: 999, padding: '9px 18px', fontSize: 13, fontWeight: 700, cursor: 'pointer' }

  return (
    <div style={{ fontFamily: CHROME_FONT.sans, color: R.ink }}>
      <a href="/dashboard/mali/ayarlar" style={{ fontFamily: CHROME_FONT.serif, fontStyle: 'italic', fontSize: 15, color: '#6d6055', marginBottom: 4, display: 'inline-block', textDecoration: 'none' }}>‹ Ayarlar</a>
      <h1 style={{ fontFamily: CHROME_FONT.serif, fontWeight: 500, fontSize: 30, margin: '0 0 6px', color: '#2e251d', letterSpacing: '-0.02em' }}>Hesabım</h1>
      <p style={{ fontSize: 14, color: R.muted, marginBottom: 24 }}>Giriş bilgileriniz, profil fotoğrafınız ve şifreniz.</p>
      <div style={{ maxWidth: 480 }}>

        <div style={{ background: '#FFFFFF', border: `1px solid ${R.border}`, borderRadius: 16, padding: 18, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', boxShadow: '0 8px 18px rgba(58,44,34,0.045)' }}>
          <DoktorAvatar ad={adSoyad || 'Müşavir'} fotoUrl={fotoUrl} boyut={56} unvanli={false} />
          <div style={{ flex: 1, minWidth: 180 }}>
            <div style={{ fontSize: 13, color: R.muted, marginBottom: 8 }}>
              {avatarDurum === 'yukleniyor' ? 'Yükleniyor…' : fotoUrl ? 'Üst çubukta bu şekilde görünür.' : 'Şu an baş harfli avatar kullanılıyor.'}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" style={{ ...dugme, opacity: avatarDurum === 'kaydediyor' ? 0.6 : 1 }} disabled={avatarDurum === 'kaydediyor'} onClick={() => dosyaRef.current?.click()}>
                {avatarDurum === 'kaydediyor' ? 'Yükleniyor…' : fotoUrl ? 'Fotoğrafı değiştir' : 'Fotoğraf yükle'}
              </button>
              {fotoUrl && (
                <button type="button" onClick={fotoKaldir} disabled={avatarDurum === 'kaydediyor'} style={{ ...dugme, background: 'transparent', border: `1px solid ${R.border}`, color: R.ink }}>Kaldır</button>
              )}
              <input ref={dosyaRef} type="file" accept={AVATAR_IZINLI_MIME.join(',')} style={{ display: 'none' }} onChange={(e) => fotoSecildi(e.target.files?.[0])} />
            </div>
            <p style={{ fontSize: 11, color: R.muted, marginTop: 8 }}>JPEG, PNG veya WebP · en fazla {Math.round(AVATAR_MAX_BYTES / (1024 * 1024))} MB</p>
            {avatarDurum === 'kaydedildi' && <p style={{ fontSize: 12, color: '#2E6E4E', marginTop: 6 }}>Fotoğrafınız kaydedildi.</p>}
            {avatarHata && <p style={{ fontSize: 12, color: R.warn, marginTop: 6 }}>{avatarHata}</p>}
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 12, color: R.muted, display: 'block', marginBottom: 4 }}>Ad Soyad</label>
          <div style={{ ...kutu, background: '#F6F0E4' }}>{adSoyad || '—'}</div>
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 12, color: R.muted, display: 'block', marginBottom: 4 }}>E-posta</label>
          <div style={{ ...kutu, background: '#F6F0E4' }}>{eposta || '—'}</div>
        </div>

        <div style={{ background: '#FFFFFF', border: `1px solid ${R.border}`, borderRadius: 16, padding: 18, boxShadow: '0 8px 18px rgba(58,44,34,0.045)' }}>
          <div style={{ fontWeight: 700, marginBottom: 12, color: R.ink }}>Şifreyi değiştir</div>
          <label style={{ fontSize: 12, color: R.muted, display: 'block', marginBottom: 4 }}>Yeni şifre</label>
          <input type="password" value={yeni} onChange={(e) => setYeni(e.target.value)} placeholder="En az 8 karakter" style={{ ...kutu, marginBottom: 12 }} />
          <label style={{ fontSize: 12, color: R.muted, display: 'block', marginBottom: 4 }}>Yeni şifre (tekrar)</label>
          <input type="password" value={tekrar} onChange={(e) => setTekrar(e.target.value)} style={{ ...kutu, marginBottom: 14 }} />
          {hata && <div style={{ color: R.warn, fontSize: 13, marginBottom: 10 }}>{hata}</div>}
          <button type="button" onClick={sifreKaydet} disabled={durum === 'kaydediyor'} style={{ ...dugme, borderRadius: 8 }}>
            {durum === 'kaydediyor' ? 'Kaydediliyor…' : durum === 'kaydedildi' ? '✓ Şifre değiştirildi' : 'Şifreyi Kaydet'}
          </button>
        </div>

        <button type="button" onClick={cikis} style={{ marginTop: 24, background: 'transparent', border: `1px solid ${R.warn}55`, color: R.warn, borderRadius: 8, padding: '10px 18px', fontWeight: 600, cursor: 'pointer', width: '100%' }}>
          Çıkış Yap
        </button>
      </div>

      {kirpDosya && (
        <FotoKirp
          dosya={kirpDosya}
          kaydediliyor={avatarDurum === 'kaydediyor'}
          onKaydet={async (blob) => { await avatarYukle(blob); setKirpDosya(null) }}
          onVazgec={() => { setKirpDosya(null); if (dosyaRef.current) dosyaRef.current.value = '' }}
        />
      )}
    </div>
  )
}
