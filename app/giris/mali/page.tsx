'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import ZiyaretSayaci from '@/components/ziyaret/ZiyaretSayaci'
import { CHROME_RENK, CHROME_FONT, CHROME_FONT_HREF } from '@/lib/doktor/chromeTheme'

const supabase = createClient(
  'https://anjayzospuurymjmmtim.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFuamF5em9zcHV1cnltam1tdGltIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA2NDc5NzIsImV4cCI6MjA5NjIyMzk3Mn0.J4qRde2QJxxErFIWsO6Zb2TPN8GEIFXloLRpdac4GxE'
)

export default function MaliGiris() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fpAcik, setFpAcik] = useState(false)
  const [fpEmail, setFpEmail] = useState('')
  const [fpDurum, setFpDurum] = useState<'bos'|'gonderiliyor'|'gonderildi'|'hata'>('bos')

  // NOTYA-SIFRE-SIFIRLA-01 (Kaan, 2026-10-20): real Supabase recovery email.
  async function sifreSifirlaGonder() {
    setFpDurum('gonderiliyor')
    const { error: fpErr } = await supabase.auth.resetPasswordForEmail(fpEmail.toLowerCase().trim(), {
      redirectTo: `${window.location.origin}${window.location.pathname.replace(/\/giris.*$/, '')}/sifre-sifirla`,
    })
    setFpDurum(fpErr ? 'hata' : 'gonderildi')
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    if (!email.trim() || !password.trim()) { setError('E-posta ve şifre gereklidir'); setLoading(false); return }
    const { data, error: authError } = await supabase.auth.signInWithPassword({ email: email.toLowerCase().trim(), password })
    if (authError || !data.session) {
      setError(authError?.message || 'Oturum alınamadı')
      setLoading(false)
      return
    }
    router.replace('/dashboard/mali')
  }

  const R = CHROME_RENK
  const inp: React.CSSProperties = {
    width: '100%', background: R.cream, border: `1px solid ${R.border}`,
    borderRadius: 12, padding: '12px 14px', color: R.ink, fontSize: 15,
    outline: 'none', boxSizing: 'border-box', fontFamily: CHROME_FONT.sans
  }

  return (
    <div style={{ minHeight: '100dvh', background: R.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'calc(24px + env(safe-area-inset-top, 0px)) 16px calc(24px + env(safe-area-inset-bottom, 0px))', fontFamily: CHROME_FONT.sans, color: R.ink, boxSizing: 'border-box', position: 'relative', overflow: 'hidden' }}>
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link rel='stylesheet' href={CHROME_FONT_HREF} />
      {/* NOTYA-MALI-ARKAPLAN-01 — papercraft terazi motif, same faded look as the doctor chrome */}
      <div aria-hidden style={{ position: 'absolute', inset: 0, backgroundImage: 'url(/mali/mali-arkaplan.jpg)', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 40px top 0', backgroundSize: 'min(520px, 52%) auto', opacity: 0.3, pointerEvents: 'none', zIndex: 0 }} />
      <ZiyaretSayaci />
      <div style={{ background: R.paper, borderRadius: 24, padding: 'clamp(28px, 6vw, 44px)', maxWidth: 420, width: '100%', border: `1px solid ${R.border}`, boxSizing: 'border-box', boxShadow: '0 18px 50px rgba(58,44,34,0.08)', position: 'relative', zIndex: 1 }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src='/mali/notya-mali-logo.png' alt='Notya Mali' style={{ height: 44, width: 'auto', objectFit: 'contain', margin: '0 auto 10px' }} />
          <div style={{ fontFamily: CHROME_FONT.serif, fontStyle: 'italic', fontSize: 16, color: R.muted, marginTop: 2 }}>Mali Müşavirlik girişi</div>
        </div>
        <form onSubmit={handleLogin} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ fontSize: 13, color: R.muted, marginBottom: 6, display: 'block' }}>E-posta</label>
            <input type='text' value={email} onChange={e=>setEmail(e.target.value)} placeholder='smmm@ornek.com' autoCapitalize='none' autoCorrect='off' autoComplete='email' inputMode='email' spellCheck={false} style={inp} />
          </div>
          <div>
            <label style={{ fontSize: 13, color: R.muted, marginBottom: 6, display: 'block' }}>Şifre</label>
            <input type='password' value={password} onChange={e=>setPassword(e.target.value)} placeholder='Şifrenizi girin' autoComplete='current-password' style={inp} />
            <button type='button' onClick={() => { setFpAcik(v => !v); setFpEmail(email) }} style={{ background: 'transparent', border: 'none', color: R.pine, fontSize: 12.5, cursor: 'pointer', padding: '8px 0 0', textAlign: 'left', fontFamily: CHROME_FONT.sans, fontWeight: 600 }}>Şifremi unuttum</button>
            {fpAcik && (
              <div style={{ marginTop: 8, padding: 12, background: R.cream, border: `1px solid ${R.border}`, borderRadius: 10 }}>
                {fpDurum==='gonderildi' ? (
                  <div style={{ fontSize: 12.5, color: R.pine, fontWeight: 600 }}>Sıfırlama bağlantısı e-postanıza gönderildi.</div>
                ) : (
                  <>
                    <input type='email' value={fpEmail} onChange={e=>setFpEmail(e.target.value)} placeholder='E-posta adresiniz' autoCapitalize='none' autoCorrect='off' spellCheck={false} style={{ ...inp, marginBottom: 8 }} />
                    <button type='button' disabled={fpDurum==='gonderiliyor' || !fpEmail.trim()} onClick={sifreSifirlaGonder} style={{ padding: '9px 14px', background: R.pine, border: 'none', borderRadius: 8, color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', opacity: fpDurum==='gonderiliyor'?0.7:1, fontFamily: CHROME_FONT.sans }}>
                      {fpDurum==='gonderiliyor' ? 'Gönderiliyor…' : 'Sıfırlama bağlantısı gönder'}
                    </button>
                    {fpDurum==='hata' && <div style={{ marginTop: 6, fontSize: 12, color: R.warn }}>Gönderilemedi. Tekrar deneyin.</div>}
                  </>
                )}
              </div>
            )}
          </div>
          {error && (
            <div style={{ background: 'rgba(164,91,62,0.08)', border: '1px solid rgba(164,91,62,0.25)', borderRadius: 10, padding: '10px 12px', color: R.warn, fontSize: 13 }}>{error}</div>
          )}
          <button type='submit' disabled={loading} style={{ padding: 14, background: R.pine, border: 'none', borderRadius: 12, color: '#fff', fontSize: 15, fontWeight: 600, cursor: 'pointer', marginTop: 4, opacity: loading?0.7:1, fontFamily: CHROME_FONT.sans, letterSpacing: 0.2 }}>
            {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
          </button>
        </form>
        <div style={{ textAlign: 'center', marginTop: 20, fontSize: 12, color: R.muted }}>
          <a href='/giris' style={{ color: R.muted }}>Genel giriş</a>{' | '}
          <a href='/giris/doktor' style={{ color: R.pine }}>Doktor</a>{' | '}
          <a href='/giris/notya-klinik' style={{ color: R.pine }}>Notya Klinik</a>{' | '}
          <a href='/giris/avukat' style={{ color: R.pine }}>Avukat</a>
        </div>
      </div>
    </div>
  )
}
