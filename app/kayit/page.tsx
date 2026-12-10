'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { referansKoduNormalize } from '@/lib/billing/referans';
import { girisIstemcisi } from '@/lib/doktor/girisIstemcisi';
import { saveDoctorSession } from '@/lib/doktor/clientAuth';
import { CHROME_RENK, CHROME_FONT, CHROME_FONT_HREF } from '@/lib/doktor/chromeTheme';
import BransSecimi from '@/components/onboarding/BransSecimi';
import { KAYIT_BRANS_MESAJ, kayitBransiMi } from '@/lib/onboarding/kayitBransi';
import ZiyaretSayaci from '@/components/ziyaret/ZiyaretSayaci'
import { doktorFetch } from '@/lib/doktor/oturumFetch'
import { huniGonder } from '@/lib/pazarlama/huniIstemci'
import type { HuniHataKodu } from '@/lib/pazarlama/huni'

// STRIPE-NOTYA-01 (2026-10-27): only the solo-doctor self-serve plans get driven straight into
// Stripe Checkout from here. Klinik (multi-doctor: taban + per-seat koltuk, combined line items)
// and Kurumsal are a sales-touch flow today — not wired here on purpose, logged in
// docs/OPEN-COMMITMENTS.md (STRIPE-NOTYA-02) rather than silently built or silently skipped.
const SELF_SERVE_PLAN_KEYS = new Set(['metin_asistan', 'sesli_pro', 'muayenehane']);

// NOTYA-BUILD-01 (2026-10-27): useSearchParams() (added for the plan-key wiring above) made Next.js
// try to statically prerender this page and fail the whole production build — every deploy since
// STRIPE-NOTYA-02 errored on exactly this, not on anything else that landed on top of it afterward.
// This page is a per-visitor signup form with no static content to prerender anyway; force it dynamic.
export const dynamic = 'force-dynamic';

// NOTYA-BUILD-01 correction (2026-10-27): `dynamic = 'force-dynamic'` alone did NOT fix the build —
// confirmed on the next 7 production deployments in a row, every one still failing on the exact same
// "useSearchParams() should be wrapped in a suspense boundary" error. That export controls server
// rendering mode; it does nothing for the client-side Suspense requirement useSearchParams() itself
// imposes during the build's static-shell pass. The actual fix, per Next's own linked doc
// (nextjs.org/docs/messages/missing-suspense-with-csr-bailout): wrap the component that calls
// useSearchParams() in <Suspense>. Kept the dynamic export too — harmless, and correct for a
// per-visitor form with nothing to statically cache.

// NOTYA-OTURUM-01: non-persisting client — clientAuth (saveDoctorSession) is the session's only refresher.
const supabase = girisIstemcisi();

function KayitForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const planKey = searchParams.get('plan') || '';
  // REFERANS-01: an optional referral code from the link (?ref=NTY-XXXX). Never required, never a discount; only recorded.
  const refKodu = referansKoduNormalize(searchParams.get('ref'));
  // TPK kayit click: HMAC `t` from /api/pazarlama/tik. Prefills email only — never a branş.
  const pazarlamaT = searchParams.get('t') || '';
  const utmKampanya = searchParams.get('utm_campaign') || '';
  const utmIcerik = searchParams.get('utm_content') || '';
  const kampanyaYolu = Boolean(pazarlamaT);
  const pazarlamaDoldu = useRef(false);
  const huniGorunum = useRef(false);
  const huniOdak = useRef(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  // KAYIT-BRANS-01 (Kaan, 2026-11-07): the branch is a required choice of the free-trial sign-up — no preselected
  // default; the button stays disabled until one of the 40 is chosen. The trial rules are unchanged (no card, no code).
  const [brans, setBrans] = useState('');
  const [bransHatasi, setBransHatasi] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  // NOTYA-KVKK-01: explicit consent, captured before an account can exist. KVKK m.6 forbids
  // processing özel nitelikli veri (patient health data) without açık rıza, and m.10 requires
  // the aydınlatma metni at COLLECTION — not linked from a footer afterwards. Never
  // pre-checked: consent must be 'özgür iradeyle açıklanan'.
  const [kvkkOnay, setKvkkOnay] = useState(false);
  // HUKUK-01: a second, independent checkbox — kept separate from the KVKK box above rather than
  // merged into its text, because lib/onboarding/kvkkOnay.ts and the onboarding step-3 mirror of
  // this exact KVKK box (lib/onboarding/adimUi.test.ts, profilDogrula.test.ts, NOTYA-ONBOARDING-01)
  // depend on that box's wording being byte-identical to /kayit's. Merging the two would have broken
  // that synchronization for no real benefit — two short checkboxes is no heavier for the doctor.
  const [kosullarOnay, setKosullarOnay] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (huniGorunum.current) return
    huniGorunum.current = true
    huniGonder({ adim: 'gorunum', t: pazarlamaT, utmKampanya, utmIcerik })
  }, [pazarlamaT, utmKampanya, utmIcerik])

  useEffect(() => {
    if (!pazarlamaT || pazarlamaDoldu.current) return
    pazarlamaDoldu.current = true
    let iptal = false
    fetch(`/api/pazarlama/kayit-on?t=${encodeURIComponent(pazarlamaT)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { email?: string } | null) => {
        if (iptal) return
        const e = String(j?.email || '').trim()
        if (e.includes('@')) setEmail((mevcut) => mevcut || e)
      })
      .catch(() => {})
    return () => { iptal = true }
  }, [pazarlamaT])

  function huniHata(kod: HuniHataKodu) {
    huniGonder({ adim: 'hata', t: pazarlamaT, utmKampanya, utmIcerik, hata: kod })
  }

  function ilkOdak() {
    if (huniOdak.current) return
    huniOdak.current = true
    huniGonder({ adim: 'odak', t: pazarlamaT, utmKampanya, utmIcerik })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    huniGonder({ adim: 'gonder', t: pazarlamaT, utmKampanya, utmIcerik });

    if (!kayitBransiMi(brans)) {
      setBransHatasi(KAYIT_BRANS_MESAJ.gerekli);
      setError(KAYIT_BRANS_MESAJ.gerekli);
      huniHata('brans');
      return;
    }

    if (!kampanyaYolu && password !== confirmPassword) {
      setError('Şifreler eşleşmiyor.');
      huniHata('sifre');
      return;
    }

    if (!kosullarOnay) {
      setError('Devam edebilmek için Kullanım Koşulları\'nı okuyup onaylamanız gerekmektedir.');
      huniHata('kosullar');
      return;
    }

    if (!kvkkOnay) {
      setError('Devam edebilmek için KVKK Aydınlatma Metni\'ni okuyup onaylamanız gerekmektedir.');
      huniHata('kvkk');
      return;
    }

    setLoading(true);

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          // Consent must be PROVABLE, not merely collected: the moment and the text version mean a
          // later dispute can be answered with what was actually agreed to.
          // HUKUK-01: the same checkbox now covers the Kullanım Koşulları too; both acceptances are
          // stored with their own timestamp + text version in auth metadata (additive — no migration).
          data: {
            kvkk_onay: true,
            kvkk_onay_tarihi: new Date().toISOString(),
            kvkk_metin_versiyonu: '2026-10-17-v6',
            kosullar_onay: true,
            kosullar_onay_tarihi: new Date().toISOString(),
            kosullar_metin_versiyonu: '2026-10-17-v1',
            ...(refKodu ? { ref_kodu: refKodu } : {}),
            // KAYIT-BRANS-01: the doctor's own choice, carried to onboarding (which preselects it) and to the
            // "Branşınızı seçin" gate. Deliberately NOT `specialty`: that key would mark the account as onboarded
            // (/api/users/me) before the rest of onboarding is done. The server validates it again on every write.
            kayit_bransi: brans,
            // PLAN-ONBOARDING-01 / DENEME-BILDIRIM-01: the paid plan chosen on the landing page, recorded with the account
            // (the internal sign-up e-mail says "paid plan chosen" even before Stripe's webhook arrives). Not a gate.
            ...(SELF_SERVE_PLAN_KEYS.has(planKey) ? { kayit_plani: planKey } : {}),
            // TPK: HMAC token so trial conversion attributes to the listed contact even if the typed inbox differs.
            ...(pazarlamaT ? { pazarlama_kayit_t: pazarlamaT } : {}),
          },
        },
      });

      if (signUpError) {
        // NOTYA-SIGNUP-01: every failure except "already registered" used to show
        // "Kayıt başarısız. Lütfen bilgilerinizi kontrol edin." — it blamed the doctor for
        // problems that are ours. The clearest case is the e-mail send limit: when the mail
        // provider refuses, the doctor is told their own details are wrong, so they retype
        // correct information, fail again, and leave. A user must never be blamed for a
        // server-side fault.
        const raw = (signUpError.message || '').toLowerCase();
        if (raw.includes('already registered') || raw.includes('user already registered')) {
          setError('Bu e-posta adresi zaten kayıtlı. Giriş yapmayı deneyin.');
          huniHata('signup');
        } else if (raw.includes('rate limit') || raw.includes('too many')) {
          setError('Şu anda kayıt işlemi geçici olarak yapılamıyor. Lütfen birkaç dakika sonra tekrar deneyin. (Sorun sizde değil, sistemimizde.)');
          huniHata('signup');
        } else if (raw.includes('password')) {
          setError('Şifreniz yeterince güçlü değil. En az 8 karakter kullanın.');
          huniHata('sifre');
        } else if (raw.includes('email') && (raw.includes('invalid') || raw.includes('geçersiz'))) {
          setError('E-posta adresi geçersiz görünüyor. Lütfen kontrol edin.');
          huniHata('signup');
        } else if (raw.includes('fetch') || raw.includes('network')) {
          setError('Bağlantı kurulamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.');
          huniHata('ag');
        } else {
          setError('Kayıt tamamlanamadı. Lütfen birkaç dakika sonra tekrar deneyin.');
          huniHata('signup');
        }
        setLoading(false);
        return;
      }

      let oturum = data.session;
      if (!oturum && kampanyaYolu && data.user?.id) {
        // Campaign path: confirm the just-created account so the workspace opens without an e-mail wall.
        try {
          const onay = await fetch('/api/pazarlama/kayit-oturum', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ t: pazarlamaT, userId: data.user.id }),
          });
          if (onay.ok) {
            const giris = await supabase.auth.signInWithPassword({ email, password });
            if (giris.data.session) oturum = giris.data.session;
          }
        } catch {
          // Fall through to the confirm-mail message below if the skip fails.
        }
        if (!oturum) huniHata('onay');
      }

      if (oturum) {
        saveDoctorSession(oturum);

        if (kampanyaYolu) {
          try {
            await doktorFetch('/api/users/trial', { method: 'PUT' });
          } catch { /* trial is best-effort; onboarding still opens */ }
          huniGonder({ adim: 'basari', t: pazarlamaT, utmKampanya, utmIcerik });
        }

        // STRIPE-NOTYA-01: a doctor who clicked a priced plan on the landing page goes straight
        // into Stripe Checkout (15-day trial already applied server-side) instead of silently
        // landing in onboarding with no payment step. Checkout failing (network, Stripe hiccup)
        // must never block account creation that already succeeded — fall back to onboarding.
        if (SELF_SERVE_PLAN_KEYS.has(planKey)) {
          try {
            const res = await doktorFetch('/api/billing/checkout', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ plan_key: planKey, interval: 'month' }),
            });
            const json = await res.json();
            if (json?.success && json?.data?.checkout_url) {
              window.location.href = json.data.checkout_url;
              return;
            }
          } catch {
            // Fall through to onboarding below — the account itself was created successfully.
          }
        }

        router.replace('/onboarding?p=doktor');
      } else {
        // NOTYA-SIGNUP-02: no session here means the account was created and e-mail confirmation
        // is pending — the expected path when confirmations are on. Telling the doctor to "try
        // logging in" sends them to a login that cannot work until they confirm, and reads as a
        // failure when in fact the registration succeeded.
        setInfo('Kayıt alındı. E-posta adresinize bir onay bağlantısı gönderdik — hesabınızı etkinleştirmek için bağlantıya tıklayın. (Gelen kutunuzda yoksa spam klasörünü kontrol edin.)');
        if (kampanyaYolu) huniHata('onay');
      }
    } catch (err) {
      setError('Bir hata oluştu. Lütfen tekrar deneyin.');
      huniHata('ag');
    } finally {
      setLoading(false);
    }
  };

  // NOTYA-KAYIT-GORUNUM-01 (Kaan, 2026-09-28): kayıt sayfası doktor arayüzünün krem/çam görünümünde. Mantık (KVKK onayı,
  // hata/başarı iletileri, yönlendirme) aynen korunur. Başlıktaki hastane emojisi (kırmızı haçlı bina) kaldırıldı: Kızılhaç ve
  // Kızılay/Kırmızı Hilal amblemleri korunan işaretlerdir (Cenevre Sözleşmeleri) — ticari üründe ne haç ne hilal
  // kullanılır; nötr yazı işareti (Notya).
  const R = CHROME_RENK;
  const girdi: React.CSSProperties = {
    width: '100%', padding: '14px 16px', backgroundColor: R.paper, border: `1px solid ${R.border}`, borderRadius: 12,
    color: R.ink, fontSize: 15, outline: 'none', boxSizing: 'border-box', fontFamily: CHROME_FONT.sans,
  };
  return (
    <div style={{
      minHeight: '100dvh', backgroundColor: R.cream, fontFamily: CHROME_FONT.sans, color: R.ink,
      display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box',
      padding: 'calc(32px + env(safe-area-inset-top, 0px)) 16px calc(32px + env(safe-area-inset-bottom, 0px))',
    }}>
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link rel="stylesheet" href={CHROME_FONT_HREF} />
      <div style={{
        width: '100%', maxWidth: 440, backgroundColor: R.paper, borderRadius: 24, boxSizing: 'border-box',
        padding: 'clamp(28px, 6vw, 44px)', border: `1px solid ${R.border}`, boxShadow: '0 18px 50px rgba(58,44,34,0.08)',
      }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/notya-mark.png" alt="Notya" style={{ height: 60, width: 'auto', display: 'block', margin: '0 auto 10px' }} />
          <div style={{ fontFamily: CHROME_FONT.serif, fontSize: 34, fontWeight: 560, letterSpacing: -0.5, color: R.pine, lineHeight: 1.1 }}>Notya</div>
          <div style={{ fontFamily: CHROME_FONT.serif, fontStyle: 'italic', fontSize: 16, color: R.muted, marginTop: 6 }}>15 gün ücretsiz deneyin</div>
        </div>

        {/* Badge */}
        <div style={{
          backgroundColor: 'rgba(47,67,52,0.08)', color: R.pine, fontSize: 13, fontWeight: 600, padding: '9px 16px',
          borderRadius: 9999, marginBottom: 26, textAlign: 'center', width: '100%', boxSizing: 'border-box',
        }}>
          15 günlük tam erişim — kredi kartı gerekmez
        </div>

        {kampanyaYolu ? (
          <div style={{
            background: 'rgba(47,67,52,0.08)', border: `1px solid ${R.border}`, borderRadius: 14,
            padding: '14px 16px', marginBottom: 20, fontSize: 14, lineHeight: 1.55, color: R.ink,
          }} data-kayit="guven">
            <div style={{ fontFamily: CHROME_FONT.serif, fontSize: 18, color: R.pine, fontWeight: 560 }}>Dr. Gökhan Mamur</div>
            <div style={{ color: R.muted, marginTop: 4 }}>Çocuk Sağlığı ve Hastalıkları Uzmanı — Şişli Memorial Yenidoğan Yoğun Bakım kurucusu</div>
            <p style={{ margin: '10px 0 0' }}>15 gün, kart yok, taahhüt yok. Hesap açılınca muayene ekranı açılır; Akıllı Meslektaşınız Ayşe Kaya Muayene Notu&apos;nu taslak yazar — siz bakmadan, siz onaylamadan dosyaya geçmez.</p>
          </div>
        ) : null}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 14 }}>
            <input type="email" placeholder="E-posta adresiniz" aria-label="E-posta adresiniz" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} onFocus={ilkOdak} required style={girdi} />
          </div>
          <div style={{ marginBottom: 14 }}>
            <input type="password" placeholder="Şifreniz" aria-label="Şifreniz" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} onFocus={ilkOdak} required style={girdi} />
          </div>
          {kampanyaYolu ? null : (
          <div style={{ marginBottom: 14 }}>
            <input type="password" placeholder="Şifrenizi tekrar girin" aria-label="Şifrenizi tekrar girin" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required style={girdi} />
          </div>
          )}
          <div style={{ marginBottom: 20 }}>
            <BransSecimi
              kimlik="kayit-brans"
              deger={brans}
              onDegis={(k) => { setBrans(k); setBransHatasi(null); if (error === KAYIT_BRANS_MESAJ.gerekli) setError(''); }}
              hata={bransHatasi}
              girdiStili={girdi}
            />
          </div>

          {error && (
            <div style={{
              background: 'rgba(164,91,62,0.08)', border: '1px solid rgba(164,91,62,0.25)', borderRadius: 10,
              color: R.warn, fontSize: 14, lineHeight: 1.5, padding: '10px 12px', marginBottom: 18, textAlign: 'center',
            }}>
              {error}
            </div>
          )}

          {/* NOTYA-SIGNUP-02: kayıt alındı, e-posta onayı bekleniyor — hata değil; hata renginde gösterilmez. */}
          {info && (
            <div style={{
              color: R.pine, background: 'rgba(47,67,52,0.08)', border: '1px solid rgba(47,67,52,0.28)', borderRadius: 12,
              padding: '14px 16px', fontSize: 14, lineHeight: 1.5, marginBottom: 18, textAlign: 'center',
            }}>
              {info}
            </div>
          )}

          <label style={{
            display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13, lineHeight: 1.55, marginBottom: 12,
            color: R.ink, cursor: 'pointer',
          }}>
            <input
              type="checkbox"
              checked={kvkkOnay}
              onChange={(e) => setKvkkOnay(e.target.checked)}
              style={{ marginTop: 3, width: 16, height: 16, flexShrink: 0, cursor: 'pointer', accentColor: R.pine }}
            />
            <span>
              <a href="/kvkk" target="_blank" rel="noopener noreferrer" style={{ color: R.pine, fontWeight: 600 }}>
                KVKK Aydınlatma Metni
              </a>
              &apos;ni okudum. Kişisel verilerimin ve hastalarıma ait sağlık verilerinin metinde
              açıklanan amaçlarla işlenmesini ve belirtilen hizmet sağlayıcılara aktarılmasını kabul
              ediyorum.
            </span>
          </label>

          {/* HUKUK-01: separate checkbox, kept out of the KVKK box above — see the state comment. */}
          <label style={{
            display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13, lineHeight: 1.55, marginBottom: 18,
            color: R.ink, cursor: 'pointer',
          }}>
            <input
              type="checkbox"
              checked={kosullarOnay}
              onChange={(e) => setKosullarOnay(e.target.checked)}
              style={{ marginTop: 3, width: 16, height: 16, flexShrink: 0, cursor: 'pointer', accentColor: R.pine }}
            />
            <span>
              <a href="/kullanim-kosullari" target="_blank" rel="noopener noreferrer" style={{ color: R.pine, fontWeight: 600 }}>
                Kullanım Koşulları
              </a>
              &apos;nı okudum, kabul ediyorum.
            </span>
          </label>

          <button
            type="submit"
            disabled={loading || !kayitBransiMi(brans)}
            style={{
              width: '100%', backgroundColor: R.pine, color: '#ffffff', fontSize: 15, fontWeight: 600, padding: 14,
              border: 'none', borderRadius: 12, cursor: loading || !kayitBransiMi(brans) ? 'not-allowed' : 'pointer', opacity: loading || !kayitBransiMi(brans) ? 0.55 : 1,
              transition: 'all 0.2s ease', fontFamily: CHROME_FONT.sans, letterSpacing: 0.2,
            }}
          >
            {loading ? 'Hesap oluşturuluyor…' : 'Hesap oluştur'}
          </button>
        </form>

        {/* Footer Link */}
        <div style={{ marginTop: 24, paddingTop: 16, borderTop: `1px solid ${R.borderSoft}`, textAlign: 'center', fontSize: 14, color: R.muted }}>
          Zaten hesabınız var mı?{' '}
          <a href="/giris/doktor" style={{ color: R.pine, textDecoration: 'none', fontWeight: 600 }}>
            Giriş yap
          </a>
        </div>
      </div>
    </div>
  );
}

export default function KayitPage() {
  // The Suspense boundary itself — not the dynamic export above — is what satisfies
  // useSearchParams()'s build-time requirement. Fallback is null: this page has no meaningful
  // "loading" state to show before the form mounts.
  return (
    <Suspense fallback={null}>
      <ZiyaretSayaci />
      <KayitForm />
    </Suspense>
  );
}
