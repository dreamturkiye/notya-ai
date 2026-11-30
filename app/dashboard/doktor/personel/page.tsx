'use client';

/**
 * NOTYA-RANDEVU-01 / NOTYA-SEKRETER-01 / MOBIL-PERSONEL-01 — personel yönetimi: sekreter, asistan, hasta danışmanı.
 * Doktor davet eder, rolü değiştirir, pasif yapar veya kaldırır; yetkiler lib/doktor/personelYetki.ts'deki tek haritadan gelir.
 * Ad ve soyad ayrı girilir; sekreter dashboard'u kendi adıyla selamlanır.
 */

import React, { useEffect, useState, useCallback } from 'react';
import { ensureDoctorAccessToken } from '@/lib/doktor/clientAuth';
import { CHROME_RENK, CHROME_FONT } from '@/lib/doktor/chromeTheme';
import { PERSONEL_ROLLERI, personelRoluMu, ROL_ETIKETI_TR, ROL_KISA_ETIKETI_TR, ROL_ACIKLAMASI_TR, type PersonelRol } from '@/lib/doktor/personelYetki';
import { doktorFetch } from '@/lib/doktor/oturumFetch'

export const dynamic = 'force-dynamic';

interface PersonelSatiri {
  id: string;
  ad: string;
  soyad: string;
  adSoyad: string;
  email: string;
  rol: string;
  aktif: boolean;
  /** SEKRETER-01: "MBYS bildirimini benim adıma yapabilir" (secretaries only). */
  mbysBildirim?: boolean;
  davetBeklemede: boolean;
  davetSuresiDoldu: boolean;
}

export default function PersonelPage() {
  const [liste, setListe] = useState<PersonelSatiri[]>([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [hata, setHata] = useState('');
  const [ad, setAd] = useState('');
  const [soyad, setSoyad] = useState('');
  const [email, setEmail] = useState('');
  const [yeniRol, setYeniRol] = useState<PersonelRol>('sekreter');
  const [kaydediyor, setKaydediyor] = useState(false);
  const [sonDavetLinki, setSonDavetLinki] = useState<{ adSoyad: string; link: string } | null>(null);
  const [kopyalandi, setKopyalandi] = useState(false);

  const token = ensureDoctorAccessToken;

  const yukle = useCallback(async () => {
    setYukleniyor(true);
    setHata('');
    try {
      const t = await token();
      if (!t) { setHata('Oturum bulunamadı. Lütfen tekrar giriş yapın.'); return; }
      const r = await doktorFetch('/api/doktor/personel', {});
      if (r.status === 403) { setHata('Bu sayfa yalnızca doktor hesabı içindir.'); setListe([]); return; }
      if (!r.ok) { setHata('Personel listesi alınamadı.'); return; }
      const d = await r.json();
      setListe(d.personel || []);
    } catch {
      setHata('Personel listesi alınamadı.');
    } finally {
      setYukleniyor(false);
    }
  }, []);

  useEffect(() => { yukle(); }, [yukle]);

  async function davetGonder(e: React.FormEvent) {
    e.preventDefault();
    if (!ad.trim() || !soyad.trim() || !email.trim()) {
      setHata('Ad, soyad ve e-posta zorunludur.');
      return;
    }
    setKaydediyor(true);
    setHata('');
    setSonDavetLinki(null);
    try {
      const t = await token();
      if (!t) { setHata('Oturum bulunamadı. Lütfen tekrar giriş yapın.'); return; }
      const r = await doktorFetch('/api/doktor/personel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ad: ad.trim(), soyad: soyad.trim(), email: email.trim(), rol: yeniRol }),
      });
      const d = await r.json();
      if (!r.ok) { setHata(d.error || 'Personel eklenemedi.'); return; }
      const adSoyad = `${ad.trim()} ${soyad.trim()}`;
      setSonDavetLinki({ adSoyad, link: d.davetLinki });
      setAd(''); setSoyad(''); setEmail('');
      await yukle();
    } catch {
      setHata('Personel eklenemedi. Bağlantınızı kontrol edin.');
    } finally {
      setKaydediyor(false);
    }
  }

  async function aktiflikDegistir(id: string, aktif: boolean) {
    try {
      const t = await token();
      if (!t) return;
      await doktorFetch(`/api/doktor/personel/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aktif }),
      });
      await yukle();
    } catch { /* ignore */ }
  }

  // SEKRETER-01 (Kaan, 2026-11-30): per-secretary MBYS switch. Off by default; the server logs every change.
  async function mbysDegistir(p: PersonelSatiri, acik: boolean) {
    if (acik && !confirm(`${p.adSoyad || 'Bu sekreter'} sizin adınıza MBYS paketinin tamamını (kimlik, muayene, tanılar) görüp doldurabilecek ve “Muayeneyi Bildir”i çalıştırabilecek. Sorumlu hekim siz olarak kalırsınız; her işlem kimin yaptığıyla kaydedilir. Açılsın mı?`)) return;
    try {
      const t = await token();
      if (!t) return;
      const r = await doktorFetch(`/api/doktor/personel/${p.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mbysBildirim: acik }),
      });
      if (!r.ok) { const j = await r.json().catch(() => ({})); setHata(String(j.error || 'Ayar kaydedilemedi.')); }
      await yukle();
    } catch { setHata('Ayar kaydedilemedi. Bağlantınızı kontrol edin.'); }
  }

  async function rolDegistir(id: string, rol: PersonelRol, eski: string) {
    if (rol === eski) return;
    if (!confirm(`Bu personelin rolü "${ROL_KISA_ETIKETI_TR[rol]}" olarak değişsin mi? Yeni yetkiler hemen geçerli olur.`)) { await yukle(); return; }
    setHata('');
    try {
      const t = await token();
      if (!t) return;
      const r = await doktorFetch(`/api/doktor/personel/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rol }),
      });
      if (!r.ok) { const d = await r.json().catch(() => ({})); setHata(d.error || 'Rol değiştirilemedi.'); }
      await yukle();
    } catch { setHata('Rol değiştirilemedi. Bağlantınızı kontrol edin.'); }
  }

  // SEKRETER-DENETIM-2026-11: a lost or expired invite link is renewed in place (no "Kaldır" + re-invite).
  async function davetiYenile(p: PersonelSatiri) {
    setHata('');
    try {
      const t = await token();
      if (!t) return;
      const r = await doktorFetch(`/api/doktor/personel/${p.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ yeniDavet: true }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setHata(d.error || 'Davet yenilenemedi.'); return; }
      setSonDavetLinki({ adSoyad: p.adSoyad || `${p.ad} ${p.soyad}`.trim(), link: d.davetLinki });
      await yukle();
    } catch { setHata('Davet yenilenemedi. Bağlantınızı kontrol edin.'); }
  }

  async function kaldir(id: string) {
    if (!confirm('Bu personeli tamamen kaldırmak istiyor musunuz?')) return;
    try {
      const t = await token();
      if (!t) return;
      await doktorFetch(`/api/doktor/personel/${id}`, { method: 'DELETE' });
      await yukle();
    } catch { /* ignore */ }
  }

  function linkiKopyala() {
    if (!sonDavetLinki) return;
    navigator.clipboard?.writeText(sonDavetLinki.link).then(() => {
      setKopyalandi(true);
      setTimeout(() => setKopyalandi(false), 2000);
    });
  }

  return (
    <div>
      <a href="/dashboard/doktor/ayarlar" style={{ fontFamily: CHROME_FONT.serif, fontStyle: 'italic', fontSize: 15, color: '#6d6055', marginBottom: 4, display: 'inline-block', textDecoration: 'none' }}>‹ Ayarlar</a>
      <h1 style={{ fontFamily: CHROME_FONT.serif, fontWeight: 500, fontSize: 32, margin: '0 0 4px', color: '#2e251d', letterSpacing: '-0.02em' }}>Personel</h1>
      <p style={{ color: CHROME_RENK.muted, fontSize: 14, marginBottom: 20, maxWidth: 560 }}>
        Ekip arkadaşlarınızı ad, soyad ve rolleriyle davet edin. Her rol yalnızca kendi işine yetecek kadar erişir:
        hiçbiri not onaylayamaz, e-reçete veya SGK araçlarına erişemez, personeli ve bağlantı ayarlarını yönetemez. Rolü istediğiniz an
        değiştirebilir ya da erişimi kapatabilirsiniz; kapatılan hesap bir sonraki işlemde dışarıda kalır. Personel her yerden (ofis, ev,
        telefon) kendi şifresiyle giriş yapar. Birden fazla hekimle çalışan bir sekreteri her hekim ayrı davet eder; sekreter tek
        hesabıyla hekimler arasında geçiş yapar ve yalnız seçtiği hekimin kayıtlarını görür.
      </p>
      <div style={{ maxWidth: 640, width: '100%' }}>

        {hata && <div className="ni-error" style={{ marginBottom: 16 }}>{hata}</div>}

        <form onSubmit={davetGonder} className="ni-card">
          <h3 className="ni-h3">Personel Davet Et</h3>
          <div className="ni-grid">
            <div className="ni-field">
              <label className="ni-label">Ad *</label>
              <input className="ni-input" value={ad} onChange={(e) => setAd(e.target.value)} placeholder="Örn. Ayşe" autoComplete="given-name" />
            </div>
            <div className="ni-field">
              <label className="ni-label">Soyad *</label>
              <input className="ni-input" value={soyad} onChange={(e) => setSoyad(e.target.value)} placeholder="Örn. Yılmaz" autoComplete="family-name" />
            </div>
            <div className="ni-field" style={{ gridColumn: '1 / -1' }}>
              <label className="ni-label" htmlFor="personel-rol">Rol *</label>
              <select id="personel-rol" className="ni-input" value={yeniRol} onChange={(e) => setYeniRol(e.target.value as PersonelRol)} style={{ minHeight: 44 }}>
                {PERSONEL_ROLLERI.map((r) => <option key={r} value={r}>{ROL_ETIKETI_TR[r]}</option>)}
              </select>
              <p className="ni-hint" style={{ marginTop: 6 }}>{ROL_ACIKLAMASI_TR[yeniRol]}</p>
            </div>
            <div className="ni-field" style={{ gridColumn: '1 / -1' }}>
              <label className="ni-label">E-posta *</label>
              <input className="ni-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="personel@ornek.com" autoComplete="email" />
            </div>
          </div>
          <button type="submit" className="ni-btn" disabled={kaydediyor}>
            {kaydediyor ? 'Gönderiliyor…' : 'Davet Linki Oluştur'}
          </button>
        </form>

        {sonDavetLinki && (
          <div className="ni-card" style={{ marginTop: 12, borderColor: '#0F9B8E' }}>
            <h3 className="ni-h3">{sonDavetLinki.adSoyad} için davet hazır</h3>
            <p className="ni-hint" style={{ marginBottom: 8 }}>
              Bu linki WhatsApp veya SMS ile personelinize gönderin — 7 gün geçerlidir, tek kullanımlıktır. Personel linki açıp şifresini belirler, sonra notya.io/giris/doktor adresinden kendi e-posta ve şifresiyle giriş yapar. Link kaybolursa ya da süresi dolarsa listeden “Yeni davet linki”ne dokunun.
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <input className="ni-input" readOnly value={sonDavetLinki.link} onFocus={(e) => e.target.select()} />
              <button type="button" onClick={linkiKopyala} className="ni-btn" style={{ width: 'auto', padding: '0 16px' }}>
                {kopyalandi ? 'Kopyalandı ✓' : 'Kopyala'}
              </button>
            </div>
          </div>
        )}

        <div style={{ marginTop: 20 }}>
          {yukleniyor && <p style={{ color: CHROME_RENK.muted }}>Yükleniyor…</p>}
          {!yukleniyor && liste.length === 0 && <p style={{ color: CHROME_RENK.muted }}>Henüz personel eklenmedi.</p>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {liste.map((p) => (
              <div key={p.id} style={{ background: '#FFFFFF', border: `1px solid ${CHROME_RENK.border}`, borderRadius: 16, padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', boxShadow: '0 8px 18px rgba(58,44,34,0.045)' }}>
                <div>
                  <div style={{ fontWeight: 600, color: CHROME_RENK.ink }}>
                    {p.adSoyad || `${p.ad} ${p.soyad}`.trim()}{' '}
                    <span style={{ fontWeight: 400, color: CHROME_RENK.muted, fontSize: 12 }}>· {personelRoluMu(p.rol) ? ROL_KISA_ETIKETI_TR[p.rol] : 'Personel'}</span>
                  </div>
                  {(p.ad || p.soyad) && (
                    <div style={{ fontSize: 12, color: CHROME_RENK.muted, marginTop: 2 }}>
                      Ad: {p.ad || '—'} · Soyad: {p.soyad || '—'}
                    </div>
                  )}
                  <div style={{ fontSize: 13, color: CHROME_RENK.muted }}>{p.email}</div>
                  <div style={{ fontSize: 12, marginTop: 4 }}>
                    {p.davetSuresiDoldu && <span style={{ color: CHROME_RENK.warn }}>Davetin süresi doldu</span>}
                    {!p.davetSuresiDoldu && p.davetBeklemede && <span style={{ color: '#B4832F' }}>Davet bekleniyor</span>}
                    {!p.davetBeklemede && <span style={{ color: p.aktif ? '#3F7D4A' : CHROME_RENK.muted }}>{p.aktif ? 'Aktif' : 'Pasif'}</span>}
                  </div>
                  {(p.rol === 'sekreter' || !personelRoluMu(p.rol)) && (
                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginTop: 8, fontSize: 13, color: CHROME_RENK.ink, cursor: 'pointer', minHeight: 32 }}>
                      <input
                        type="checkbox"
                        checked={p.mbysBildirim === true}
                        onChange={(e) => mbysDegistir(p, e.target.checked)}
                        style={{ width: 18, height: 18, marginTop: 1, accentColor: CHROME_RENK.pine }}
                      />
                      <span>
                        <b style={{ fontWeight: 600 }}>MBYS bildirimini benim adıma yapabilir</b>
                        <span style={{ display: 'block', fontSize: 12, color: CHROME_RENK.muted, marginTop: 2 }}>
                          Açıkken Günün MBYS listesinden muayene, reçete ve raporlarınızı MBYS’ye girer ve bildirir. Her kayıtta sizin adınıza ve onun tarafından yapıldığı yazar. Kapalıyken yalnız hasta kimliğini hazırlar.
                        </span>
                      </span>
                    </label>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  <select
                    aria-label={`${p.adSoyad} rolü`}
                    value={personelRoluMu(p.rol) ? p.rol : 'sekreter'}
                    onChange={(e) => rolDegistir(p.id, e.target.value as PersonelRol, p.rol)}
                    style={{ ...aksiyonBtn, minHeight: 44, cursor: 'pointer' }}
                  >
                    {PERSONEL_ROLLERI.map((r) => <option key={r} value={r}>{ROL_KISA_ETIKETI_TR[r]}</option>)}
                  </select>
                  {p.davetBeklemede && (
                    <button type="button" onClick={() => davetiYenile(p)} style={aksiyonBtn}>Yeni davet linki</button>
                  )}
                  {!p.davetBeklemede && (
                    <button type="button" onClick={() => aktiflikDegistir(p.id, !p.aktif)} style={aksiyonBtn}>
                      {p.aktif ? 'Pasif Yap' : 'Aktif Yap'}
                    </button>
                  )}
                  <button type="button" onClick={() => kaldir(p.id)} style={{ ...aksiyonBtn, color: CHROME_RENK.warn }}>Kaldır</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const aksiyonBtn: React.CSSProperties = {
  background: '#EFE9DC',
  border: 'none',
  color: CHROME_RENK.ink,
  borderRadius: 8,
  padding: '6px 12px',
  minHeight: 44,
  fontSize: 12,
  cursor: 'pointer',
};
