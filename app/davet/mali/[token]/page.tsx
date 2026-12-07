'use client';

/** MALI-EKIP-01 — büro kullanıcısı (sekreter / ofis asistanı / muhasebe elemanı / stajyer) davet kabul sayfası.
 *  Public — token kendisi kimlik doğrulamadır. Doktor davet kabul sayfasının mali karşılığı (aynı görünüm dili). */

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import { CHROME_RENK, CHROME_FONT, CHROME_FONT_HREF } from '@/lib/doktor/chromeTheme';
import { maliPersonelRoluMu, MALI_ROL_KISA_ETIKETI_TR, MALI_ROL_DAVET_CUMLESI_TR } from '@/lib/mali/personel/yetki';

export const dynamic = 'force-dynamic';

function sb() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}

export default function MaliDavetKabulPage() {
  const params = useParams();
  const router = useRouter();
  const token = String(params?.token || '');

  const [durum, setDurum] = useState<'yukleniyor' | 'gecerli' | 'gecersiz' | 'tamamlandi'>('yukleniyor');
  const [bilgi, setBilgi] = useState<{ adSoyad: string; email: string; musavirAdi: string; rol?: string } | null>(null);
  const [hataMesaji, setHataMesaji] = useState('');
  const [sifre, setSifre] = useState('');
  const [sifreTekrar, setSifreTekrar] = useState('');
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [formHata, setFormHata] = useState('');

  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        const r = await fetch(`/api/mali/ekip/davet/${encodeURIComponent(token)}`);
        const d = await r.json();
        if (!r.ok) { setHataMesaji(d.error || 'Davet bulunamadı.'); setDurum('gecersiz'); return; }
        setBilgi(d);
        setDurum('gecerli');
      } catch {
        setHataMesaji('Davet doğrulanamadı. Bağlantınızı kontrol edin.');
        setDurum('gecersiz');
      }
    })();
  }, [token]);

  async function kabulEt(e: React.FormEvent) {
    e.preventDefault();
    setFormHata('');
    if (sifre.length < 8) { setFormHata('Şifre en az 8 karakter olmalıdır.'); return; }
    if (sifre !== sifreTekrar) { setFormHata('Şifreler eşleşmiyor.'); return; }
    setGonderiliyor(true);
    try {
      const r = await fetch('/api/mali/ekip/kabul', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, sifre }),
      });
      const d = await r.json();
      if (!r.ok) { setFormHata(d.error || 'Hesap oluşturulamadı.'); return; }
      const email = String(d.email || bilgi?.email || '').trim().toLowerCase();
      if (email) {
        try {
          const client = sb();
          const { data: oturum, error: girisHata } = await client.auth.signInWithPassword({ email, password: sifre });
          if (!girisHata && oturum.session) {
            setDurum('tamamlandi');
            router.replace('/dashboard/mali');
            return;
          }
        } catch { /* giriş sayfasına düş */ }
      }
      setDurum('tamamlandi');
      setTimeout(() => router.push('/giris/mali'), 1500);
    } catch {
      setFormHata('Hesap oluşturulamadı. Bağlantınızı kontrol edin.');
    } finally {
      setGonderiliyor(false);
    }
  }

  const R = CHROME_RENK;
  const inp: React.CSSProperties = { width: '100%', background: R.paper, border: '1px solid ' + R.border, borderRadius: 12, padding: '12px 14px', color: R.ink, fontSize: 15, outline: 'none', boxSizing: 'border-box', fontFamily: CHROME_FONT.sans };
  const etiket: React.CSSProperties = { fontSize: 13, color: R.muted, marginBottom: 6, display: 'block', fontWeight: 600, letterSpacing: 0.2 };
  const baslik: React.CSSProperties = { fontFamily: CHROME_FONT.serif, fontSize: 22, fontWeight: 560, color: R.ink, margin: '0 0 12px' };
  const hata: React.CSSProperties = { background: 'rgba(164,91,62,0.08)', border: '1px solid rgba(164,91,62,0.25)', borderRadius: 10, padding: '10px 12px', fontSize: 13, color: R.warn, marginBottom: 14 };
  const btn: React.CSSProperties = { width: '100%', padding: 14, background: gonderiliyor ? 'rgba(47,67,52,0.35)' : R.pine, border: 'none', borderRadius: 12, color: '#fff', fontSize: 15, fontWeight: 600, cursor: gonderiliyor ? 'not-allowed' : 'pointer', fontFamily: CHROME_FONT.sans, letterSpacing: 0.2 };

  return (
    <div style={{ minHeight: '100dvh', background: R.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: CHROME_FONT.sans, color: R.ink, padding: 'calc(20px + env(safe-area-inset-top, 0px)) 16px calc(20px + env(safe-area-inset-bottom, 0px))', boxSizing: 'border-box' }}>
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link rel="stylesheet" href={CHROME_FONT_HREF} />
      <div style={{ background: R.paper, borderRadius: 24, padding: 'clamp(28px, 6vw, 44px)', width: '100%', maxWidth: 420, boxSizing: 'border-box', border: '1px solid ' + R.border, boxShadow: '0 18px 50px rgba(58,44,34,0.08)' }}>
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/mali/notya-mali-logo.png" alt="Notya Mali" style={{ height: 40, width: 'auto', objectFit: 'contain', margin: '0 auto' }} />
        </div>
        {durum === 'yukleniyor' && <p style={{ color: R.muted, margin: 0 }}>Davet kontrol ediliyor…</p>}

        {durum === 'gecersiz' && (
          <>
            <h3 style={baslik}>Davet Kullanılamıyor</h3>
            <div style={hata}>{hataMesaji}</div>
          </>
        )}

        {durum === 'gecerli' && bilgi && (
          <>
            <h3 style={baslik}>{maliPersonelRoluMu(bilgi.rol) ? `${MALI_ROL_KISA_ETIKETI_TR[bilgi.rol]} Daveti` : 'Büro Kullanıcısı Daveti'}</h3>
            <p style={{ fontSize: 14, color: R.ink, lineHeight: 1.55, marginBottom: 16 }}>
              Merhaba <strong>{bilgi.adSoyad}</strong>, <strong>{bilgi.musavirAdi || 'Müşaviriniz'}</strong> sizi Notya Mali üzerinde{' '}
              {maliPersonelRoluMu(bilgi.rol) ? MALI_ROL_DAVET_CUMLESI_TR[bilgi.rol] : 'büro kullanıcısı olarak çalışmaya davet etti. Yetkileriniz müşaviriniz tarafından belirlenir.'} Devam etmek için bir şifre belirleyin.
            </p>
            <form onSubmit={kabulEt}>
              <div style={{ marginBottom: 14 }}>
                <label style={etiket}>E-posta</label>
                <input style={inp} value={bilgi.email} disabled />
              </div>
              <div style={{ marginBottom: 14 }}>
                <label style={etiket}>Şifre *</label>
                <input style={inp} type="password" value={sifre} onChange={(e) => setSifre(e.target.value)} placeholder="En az 8 karakter" />
                <p style={{ fontSize: 12, color: R.muted, margin: '6px 0 0', lineHeight: 1.45 }}>
                  Notya&apos;da başka bir müşavirle zaten çalışıyorsanız aynı e-postanın mevcut şifresini girin; şifreniz değişmez.
                </p>
              </div>
              <div style={{ marginBottom: 14 }}>
                <label style={etiket}>Şifre (tekrar) *</label>
                <input style={inp} type="password" value={sifreTekrar} onChange={(e) => setSifreTekrar(e.target.value)} />
              </div>
              {formHata && <div style={hata}>{formHata}</div>}
              <button type="submit" style={btn} disabled={gonderiliyor}>
                {gonderiliyor ? 'Hesap oluşturuluyor…' : 'Hesabı Oluştur'}
              </button>
            </form>
          </>
        )}

        {durum === 'tamamlandi' && (
          <>
            <h3 style={baslik}>Hesabınız Hazır ✓</h3>
            <p style={{ fontSize: 14, color: R.ink, lineHeight: 1.55 }}>Mali panonuza yönlendiriliyorsunuz…</p>
          </>
        )}
      </div>
    </div>
  );
}
