'use client';

/**
 * NOTYA-MALI-KABUK-01 (Kaan, 2026-12-06) — the müşavir (mali) application now wears the SAME chrome as the doctor app.
 *
 * Before this, every /dashboard/mali/*, /mali-tools/*, /asistan/mali and /session/mali page drew its own dark-navy top
 * bar (components/mali/MaliNav.tsx, plus hand-copied navy <nav> blocks inside the tool pages) over a slate-grey
 * (#F1F5F9) body — a second, forked design that no longer matched the doctor console's warm cream/pine look. That is a
 * görünüm-paritesi defect (gorunum-paritesi-ulke.mdc: "one look", share the component + inject words/data).
 *
 * This wrapper is the mali analogue of components/doktor/DoktorChrome.tsx: it renders the SHARED, word-free shell
 * (components/doktor/KabukGorunumu.tsx — the exact same left sidebar, account/clock/weather cluster, plant, phone
 * header, bottom tab bar and menu the doctor app uses) and injects only the mali words, routes and persona. Nothing
 * mali-specific is drawn here that the doctor app does not also draw; the two cannot drift apart because they are one
 * component. Türkiye only — mali is not in the country builds (docs/ULKE-TASIMA-KUYRUGU.md).
 *
 * This is a UI/template wrapper. It touches NO voice/ses-omurga code (SES-OMURGA-V2 founder lock): /asistan/mali and
 * /session/mali keep their own bodies; this only gives them the shared sidebar via the kompakt context below.
 */

import React, { useEffect, useState, createContext, useContext } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import KabukGorunumu, { type KabukOge } from '@/components/doktor/KabukGorunumu';
import { saatTRT } from '@/lib/doktor/chromeTheme';
import { SAAT_DILIMI_CEREZ, tarayiciSaatDilimi } from '@/lib/doktor/selam';
import { useHavaKonum } from '@/lib/doktor/havaKonum';
import { MALI_PERSONAS } from '@/lib/mali/maliPersonaEngine';

/**
 * A full-height mali page (the voice assistant /asistan/mali, the Görüşme workspace /session/mali) keeps the sidebar but
 * manages its own body — the same deal DoktorChrome gives /asistan via useChromeKompakt. It drops the header row, the
 * footer and the max-width content wrapper, leaving the page free to size itself to the remaining space.
 */
const MaliKompaktContext = createContext<(kompakt: boolean) => void>(() => {});
export function useMaliKompakt(kompakt: boolean) {
  const setKompakt = useContext(MaliKompaktContext);
  useEffect(() => { setKompakt(kompakt); return () => setKompakt(false); }, [kompakt, setKompakt]);
}

interface MaliNavItem {
  label: string;
  route: string;
  ikon: string;
  grup: 'asistan' | 'calisma' | 'diger';
}

// Same destinations the old MaliNav carried — nothing that worked is allowed to quietly disappear — regrouped into the
// shared sidebar's "Çalışma alanı" / "Diğer" sections, with the assistant pulled out as its own highlighted row.
const navItems: MaliNavItem[] = [
  { label: "Uzman Derya'ya sor", route: '/asistan/mali', ikon: 'asistan', grup: 'asistan' },
  { label: 'Ana Sayfa', route: '/dashboard/mali', ikon: 'anaSayfa', grup: 'calisma' },
  // MALI-DERYA-EYLEM-01: Derya yazılı sohbet — işlem kartlarıyla (sesli yüzey kilitli olduğundan eylem burada).
  { label: 'Derya ile yazış', route: '/dashboard/mali/sohbet', ikon: 'mesajlar', grup: 'calisma' },
  { label: 'Müşteriler', route: '/dashboard/mali/musteriler', ikon: 'hastalar', grup: 'calisma' },
  { label: 'Müşteri ekle', route: '/dashboard/mali/musteri-ekle', ikon: 'hastalar', grup: 'calisma' },
  { label: 'Görüşme', route: '/session/mali', ikon: 'mesajlar', grup: 'calisma' },
  { label: 'Belge Yükle', route: '/dashboard/mali/ingestion', ikon: 'gelenBelgeler', grup: 'calisma' },
  // MALI-TAKVIM-01 / MALI-GOREV-01: Müşteri-Dosyası-merkezli büro omurgası — takvim panosu + görevler.
  { label: 'Takvim', route: '/dashboard/mali/takvim', ikon: 'randevular', grup: 'calisma' },
  { label: 'Görevler', route: '/dashboard/mali/gorevler', ikon: 'raporlar', grup: 'calisma' },
  { label: 'Hatırlatma', route: '/dashboard/mali/hatirlatma', ikon: 'randevular', grup: 'calisma' },
  { label: 'Rapor', route: '/dashboard/mali/aylik-rapor', ikon: 'raporlar', grup: 'diger' },
  { label: 'Araçlar', route: '/mali-tools', ikon: 'araclar', grup: 'diger' },
  { label: 'Arşiv', route: '/dashboard/mali/belgeler', ikon: 'belge', grup: 'diger' },
  { label: 'İnceleme', route: '/dashboard/mali/review', ikon: 'gelenBelgeler', grup: 'diger' },
  { label: 'Mutabakat', route: '/dashboard/mali/mutabakat', ikon: 'belge', grup: 'diger' },
  // MALI-AYARLAR-01: müşavir kurulum/idare kapısı (doktor Ayarlar hub'ına paralel).
  { label: 'Ayarlar', route: '/dashboard/mali/ayarlar', ikon: 'ayarlar', grup: 'diger' },
];

const ANA_SAYFA = '/dashboard/mali';

/** Phone tab bar: four daily destinations; everything else opens from Menü. Desktop keeps the sidebar. */
const SEKME_YOLLARI = [
  '/dashboard/mali',
  '/dashboard/mali/musteriler',
  '/dashboard/mali/ingestion',
  '/mali-tools',
] as const;

function yolAktif(route: string, pathname: string | null): boolean {
  if (!pathname) return false;
  if (route === ANA_SAYFA) return pathname === ANA_SAYFA;
  return pathname === route || pathname.startsWith(`${route}/`);
}

function sekmeAktif(route: string, pathname: string | null): boolean {
  if (!pathname) return false;
  if (route === ANA_SAYFA) {
    if (pathname === ANA_SAYFA) return true;
    if (!pathname.startsWith('/dashboard/mali/')) return false;
    return !SEKME_YOLLARI.some((r) => r !== ANA_SAYFA && (pathname === r || pathname.startsWith(`${r}/`)));
  }
  return pathname === route || pathname.startsWith(`${route}/`);
}

/** Phone back target. Ana Sayfa has none; a page inside a section returns that section; anything else returns home. */
function mobilGeri(pathname: string | null): { yol: string; etiket: string } | null {
  if (!pathname) return null;
  const temiz = pathname.replace(/\/$/, '') || '/';
  if (temiz === ANA_SAYFA) return null;
  const sahip = [...navItems]
    .filter((i) => i.route !== ANA_SAYFA)
    .sort((a, b) => b.route.length - a.route.length)
    .find((i) => temiz === i.route || temiz.startsWith(`${i.route}/`));
  if (sahip && temiz !== sahip.route) return { yol: sahip.route, etiket: sahip.label };
  return { yol: ANA_SAYFA, etiket: 'Ana Sayfa' };
}

export default function MaliChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [ad, setAd] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [saat, setSaat] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [kompakt, setKompakt] = useState(false);

  const { hava, istenebilir: havaIstenebilir, iste: havaIste } = useHavaKonum();

  // NOTYA-SELAM-SAAT-01: clock in the müşavir's own time zone (TRT fallback); the zone is written to the cookie the
  // server greetings read, exactly as the doctor chrome does.
  useEffect(() => {
    const tz = tarayiciSaatDilimi();
    try { document.cookie = `${SAAT_DILIMI_CEREZ}=${encodeURIComponent(tz)}; path=/; max-age=31536000; samesite=lax`; } catch { /* yok */ }
    setSaat(saatTRT(new Date(), tz));
    const t = setInterval(() => setSaat(saatTRT(new Date(), tz)), 30000);
    return () => clearInterval(t);
  }, []);

  // The müşavir's name for the account cluster. Same Supabase session the mali pages already use; the pages own the
  // auth gate (they redirect to /giris/mali), so this only reads a name and never redirects.
  //
  // MALI-ISIM-01 (Kaan, 2026-12-07 — düzeltme): üst çubukta adın hiç görünmeme nedeni, bu sorgunun users tablosunda
  // OLMAYAN `avatar_url` sütununu da istemesiydi; PostgREST böyle bir seçimde bütün satır okumasını 400 ile reddeder,
  // `u` null döner ve yetkili ad kaynağı `full_name` ("Kaan Arıoğlu") kaybolurdu — sonra `ad` boş kalıp `ad || ' '`
  // tek bir boşluk gönderiyor, KabukGorunumu bunu olduğu gibi çizince satır görünmez oluyordu. Hesabım adı BAŞARIYLA
  // gösteriyor çünkü yalnız `full_name,first_name,last_name` seçiyor. Burada da birebir o yol kullanılır; e-posta/meta
  // yedeği sorgudan ÖNCE hesaplandığı için bir sorun olsa bile ad asla boş kalmaz.
  useEffect(() => {
    const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

    async function adiCoz() {
      try {
        const { data: { session } } = await sb.auth.getSession();
        if (!session) return;
        const meta = (session.user.user_metadata ?? {}) as { full_name?: string; name?: string };
        const epostaAdi = (session.user.email ?? '').split('@')[0];
        let isim = String(meta.full_name || meta.name || epostaAdi || '').trim();
        try {
          const { data: u } = await sb.from('users').select('full_name,first_name,last_name').eq('id', session.user.id).maybeSingle();
          const uu = (u ?? {}) as { full_name?: string; first_name?: string; last_name?: string };
          const adSoyad = `${uu.first_name ?? ''} ${uu.last_name ?? ''}`.trim();
          const dbIsim = String(uu.full_name || adSoyad || '').trim();
          if (dbIsim) isim = dbIsim;
        } catch { /* DB adı okunamazsa meta/e-posta yedeği kalır */ }
        if (isim) setAd(isim);
        // MALI-AYARLAR-PARITE-01: müşavirin kendi profil fotoğrafı (şifreli data URL) — doktor DoktorChrome ile aynı
        // desen; üst çubukta "M" baş harfinin yerine geçer. (users.avatar_url sütunu YOK; avatar yalnız bu uçtan gelir.)
        try {
          const r = await fetch('/api/mali/profil/avatar', { headers: { Authorization: 'Bearer ' + session.access_token }, cache: 'no-store' });
          if (r.ok) { const d = await r.json(); if (d?.avatar?.dataUrl) setAvatarUrl(d.avatar.dataUrl); }
        } catch { /* baş harf avatarı geçerli son durum */ }
      } catch { /* cluster just shows less */ }
    }

    void adiCoz();
    // Soğuk açılışta oturum geç hidrate olursa (chrome yalnız bir kez mount olur) adı yine çöz.
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => { if (session) void adiCoz(); });
    return () => { try { sub.subscription.unsubscribe(); } catch { /* yok */ } };
  }, []);

  // Hesabım'dan fotoğraf değişince üst çubuk anında güncellensin (doktor 'notya-avatar-guncellendi' deseni).
  useEffect(() => {
    const yenile = (e: Event) => {
      const detail = (e as CustomEvent<{ dataUrl?: string | null }>).detail;
      if (detail && 'dataUrl' in detail) setAvatarUrl(detail.dataUrl || null);
    };
    window.addEventListener('notya-mali-avatar-guncellendi', yenile as EventListener);
    return () => window.removeEventListener('notya-mali-avatar-guncellendi', yenile as EventListener);
  }, []);

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  function handleNav(route: string) {
    router.push(route);
    setMenuOpen(false);
  }

  async function handleCikis() {
    try {
      const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
      await sb.auth.signOut();
    } catch { /* fall through to the redirect */ }
    if (typeof window !== 'undefined') {
      try {
        Object.keys(localStorage)
          .filter((k) => k.includes('auth-token') || k.includes('supabase'))
          .forEach((k) => localStorage.removeItem(k));
      } catch { /* yok */ }
      window.location.href = '/giris/mali';
    }
  }

  const oge = (item: MaliNavItem): KabukOge => ({
    id: item.route,
    label: item.label,
    ikon: item.ikon,
    aktif: yolAktif(item.route, pathname),
  });
  const sekmeOge = (item: MaliNavItem): KabukOge => ({ ...oge(item), aktif: sekmeAktif(item.route, pathname) });

  const asistanItem = navItems.find((i) => i.grup === 'asistan')!;
  const calismaItems = navItems.filter((i) => i.grup === 'calisma');
  const digerItems = navItems.filter((i) => i.grup === 'diger');
  const sekmeItems = SEKME_YOLLARI.map((route) => navItems.find((i) => i.route === route)).filter((i): i is MaliNavItem => Boolean(i));
  const menuItems = navItems.filter((i) => !(SEKME_YOLLARI as readonly string[]).includes(i.route));
  const geri = mobilGeri(pathname);

  const initials = ad.split(' ').filter(Boolean).slice(-2).map((s) => s[0]).join('').toUpperCase() || 'M';
  const persona = MALI_PERSONAS.deryayılmaz;

  return (
    <MaliKompaktContext.Provider value={setKompakt}>
      <KabukGorunumu
        marka="Notya Mali"
        markaMark="/mali/notya-mali-mark.png"
        kicker="MALİ MÜŞAVİR"
        asistan={{ ...oge(asistanItem), label: "Uzman Derya'ya sor" }}
        calisma={{ baslik: 'Çalışma alanı', ogeler: calismaItems.map(oge) }}
        diger={{ baslik: 'Diğer', ogeler: digerItems.map(oge) }}
        onGit={handleNav}
        zarf={null}
        hesap={{
          harfler: initials,
          avatarUrl,
          ad: ad || ' ',
          alt: 'Mali Müşavir · SMMM',
          avatarAd: ad,
          avatarBasligi: ad ? `${ad} — profil fotoğrafı` : 'Hesabım',
          avatarEtiketi: 'Profil fotoğrafını düzenle',
          saat,
          hava,
          havaIste: havaIstenebilir ? { etiket: 'Hava durumu', onIste: havaIste } : null,
          cikis: 'Çıkış Yap',
          onHesap: () => handleNav('/dashboard/mali/ayarlar/hesap'),
          onCikis: () => { void handleCikis(); },
        }}
        sekme={sekmeItems.map(sekmeOge)}
        menu={{
          asistan: menuItems.filter((i) => i.grup === 'asistan').map((i) => ({ ...oge(i), label: "Uzman Derya'ya sor" })),
          ogeler: menuItems.filter((i) => i.grup !== 'asistan').map(oge),
        }}
        menuAktif={menuOpen || menuItems.some((i) => sekmeAktif(i.route, pathname))}
        menuRozet={0}
        menuAcik={menuOpen}
        onMenu={setMenuOpen}
        geri={geri ? { id: geri.yol, etiket: geri.etiket, aria: `${geri.etiket} sayfasına dön` } : null}
        anaSayfaId={ANA_SAYFA}
        menuMetni="Menü"
        menuKapat="Menüyü kapat"
        anaMenu="Ana menü"
        anaSayfa={pathname === ANA_SAYFA}
        genis={false}
        kompakt={kompakt}
        bitkiSrc="/mali/mali-arkaplan.jpg"
        altYazi={`© 2026 Notya AI. Tüm hakları saklıdır · ${persona.oda} · KVKK uyumlu · Saat dilimi: Türkiye (TRT)`}
      >
        {children}
        {/* NOTYA-MALI-ARKAPLAN-02 — mali-only: terazi arka planini sola al (sagda kesilmesin); icerikte render oldugu icin kaynak sirasiyla kazanir, paylasilan chrome/doktor dokunulmaz */}
        <style>{`
          .notya-bitki-asagi { right: 2% !important; object-position: 48% 28% !important; }
          @media (max-width: 899px){ .notya-bitki-asagi { right: -6% !important; object-position: 48% 32% !important; } }
          .notya-bitki { object-position: 46% 12% !important; }
        `}</style>
      </KabukGorunumu>
    </MaliKompaktContext.Provider>
  );
}
