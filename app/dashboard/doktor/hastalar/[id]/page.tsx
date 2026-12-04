'use client';

/**
 * NOTYA-DOSYA-01 — Hasta dosyası, ana sayfayla aynı birinci sınıf görsel dilde:
 * sıcak krem/pine paneller, ince rgba hatlar, pine vurgu, gradient kimlik
 * başlığı (baş harfli avatar + bilgi çipleri), yatay kaydırılabilir hap sekmeler.
 * Ek olarak: "Muayene Geçmişi" sekmesi artık gerçek bir zaman çizelgesi (eski yer tutucu
 * metin yerine) — vizitler, tanı, onay durumu ve tek tıkla Yazdır/PDF.
 */

import React, { useState, useEffect, useCallback } from 'react';
import dinamikYukle from 'next/dynamic';
import HastaKonsult from '@/components/doktor/HastaKonsult';

/**
 * PERF-2026-10 — sekme kapılı ağır bileşenler tembel yüklenir (next/dynamic):
 * her doktor en çok BİR branş Home'u görür; 27 branş Home'u + sekmeye özel panelleri
 * ilk yüke koymak sayfanın first-load JS'ini katlıyordu. Davranış aynı: bileşen,
 * sekmesi açıldığında aynı prop'larla aynı şekilde render edilir (ilk açılışta kısa
 * "Yükleniyor…" satırı ile). Varsayılan 'ozet' sekmesinin bileşenleri statik kalır.
 */
const SekmeYukleniyor = () => (
  <div style={{ padding: '24px 4px', color: '#6B7280', fontSize: 14 }}>Yükleniyor…</div>
);
const HastaIlaclar = dinamikYukle(() => import('@/components/doktor/HastaIlaclar'), { loading: SekmeYukleniyor });
const HastaIntake = dinamikYukle(() => import('@/components/doktor/HastaIntake'), { loading: SekmeYukleniyor });
const HastaAsilar = dinamikYukle(() => import('@/components/doktor/HastaAsilar'), { loading: SekmeYukleniyor });
const HastaBuyumeEgrileri = dinamikYukle(() => import('@/components/doktor/HastaBuyumeEgrileri'), { loading: SekmeYukleniyor });
const HastaMchat = dinamikYukle(() => import('@/components/doktor/HastaMchat'), { loading: SekmeYukleniyor });
const PrematurPlanPaneli = dinamikYukle(() => import('@/specialties/pediatri/ui/araclar/PrematurPlanPaneli'), { loading: SekmeYukleniyor });
const HastaGelisimTaramasi = dinamikYukle(() => import('@/components/doktor/HastaGelisimTaramasi'), { loading: SekmeYukleniyor });
// NOTYA-FISILTI-ODAK-01: Gelişim sekmesinde GİDR'in üstünde tarama kalem listesi — fısıltı (?odak=) geciken taramaya iner.
const GelisimPaneli = dinamikYukle(() => import('@/specialties/pediatri/ui/araclar/GelisimPaneli'), { ssr: false, loading: SekmeYukleniyor });
const HastaGebelik = dinamikYukle(() => import('@/components/doktor/HastaGebelik'), { loading: SekmeYukleniyor });
const HastaDermatoloji = dinamikYukle(() => import('@/components/doktor/HastaDermatoloji'), { loading: SekmeYukleniyor });
const DahiliyeHome = dinamikYukle(() => import('@/specialties/dahiliye/ui/DahiliyeHome'), { loading: SekmeYukleniyor });
const GozHome = dinamikYukle(() => import('@/specialties/goz-hastaliklari/ui/GozHome'), { loading: SekmeYukleniyor });
const PsikiyatriHome = dinamikYukle(() => import('@/specialties/psikiyatri/ui/PsikiyatriHome'), { loading: SekmeYukleniyor });
const KbbHome = dinamikYukle(() => import('@/specialties/kulak-burun-bogaz/ui/KbbHome'), { loading: SekmeYukleniyor });
const KardioHome = dinamikYukle(() => import('@/specialties/kardiyoloji/ui/KardioHome'), { loading: SekmeYukleniyor });
const GogusHome = dinamikYukle(() => import('@/specialties/gogus-hastaliklari/ui/GogusHome'), { loading: SekmeYukleniyor });
const NorolojiHome = dinamikYukle(() => import('@/specialties/noroloji/ui/NorolojiHome'), { loading: SekmeYukleniyor });
const UrolojiHome = dinamikYukle(() => import('@/specialties/uroloji/ui/UrolojiHome'), { loading: SekmeYukleniyor });
const SporHekimligiHome = dinamikYukle(() => import('@/specialties/spor-hekimligi/ui/SporHekimligiHome'), { loading: SekmeYukleniyor });
const OrtopediHome = dinamikYukle(() => import('@/specialties/ortopedi/ui/OrtopediHome'), { loading: SekmeYukleniyor });
const FtrHome = dinamikYukle(() => import('@/specialties/fizik-tedavi/ui/FtrHome'), { loading: SekmeYukleniyor });
const AileHome = dinamikYukle(() => import('@/specialties/aile-hekimligi/ui/AileHome'), { loading: SekmeYukleniyor });
const EndokrinolojiHome = dinamikYukle(() => import('@/specialties/endokrinoloji/ui/EndokrinolojiHome'), { loading: SekmeYukleniyor });
const RomatolojiHome = dinamikYukle(() => import('@/specialties/romatoloji/ui/RomatolojiHome'), { loading: SekmeYukleniyor });
const EnfeksiyonHome = dinamikYukle(() => import('@/specialties/enfeksiyon-hastaliklari/ui/EnfeksiyonHome'), { loading: SekmeYukleniyor });
const GastroenterolojiHome = dinamikYukle(() => import('@/specialties/gastroenteroloji/ui/GastroenterolojiHome'), { loading: SekmeYukleniyor });
const NefrolojiHome = dinamikYukle(() => import('@/specialties/nefroloji/ui/NefrolojiHome'), { loading: SekmeYukleniyor });
const OnkolojiHome = dinamikYukle(() => import('@/specialties/onkoloji/ui/OnkolojiHome'), { loading: SekmeYukleniyor });
const GogusCerrahiHome = dinamikYukle(() => import('@/specialties/gogus-cerrahisi/ui/GogusCerrahiHome'), { loading: SekmeYukleniyor });
const GenelCerrahiHome = dinamikYukle(() => import('@/specialties/genel-cerrahi/ui/GenelCerrahiHome'), { loading: SekmeYukleniyor });
const PlastikHome = dinamikYukle(() => import('@/specialties/plastik-cerrahi/ui/PlastikHome'), { loading: SekmeYukleniyor });
const BeyinCerrahisiHome = dinamikYukle(() => import('@/specialties/beyin-cerrahisi/ui/BeyinCerrahisiHome'), { loading: SekmeYukleniyor });
const RadyolojiHome = dinamikYukle(() => import('@/specialties/radyoloji/ui/RadyolojiHome'), { loading: SekmeYukleniyor });
const CocukCerrahisiHome = dinamikYukle(() => import('@/specialties/cocuk-cerrahisi/ui/CocukCerrahisiHome'), { loading: SekmeYukleniyor });
const AnesteziHome = dinamikYukle(() => import('@/specialties/anestezi/ui/AnesteziHome'), { loading: SekmeYukleniyor });
const KalpDamarHome = dinamikYukle(() => import('@/specialties/kalp-damar-cerrahisi/ui/KalpDamarHome'), { loading: SekmeYukleniyor });
const AcilTipHome = dinamikYukle(() => import('@/specialties/acil-tip/ui/AcilTipHome'), { loading: SekmeYukleniyor });
const PatientDocumentVault = dinamikYukle(() => import('@/components/doktor/PatientDocumentVault'), { loading: SekmeYukleniyor });
const HastaGoruntuler = dinamikYukle(() => import('@/components/doktor/HastaGoruntuler'), { loading: SekmeYukleniyor });
const HastaKonsultasyonlar = dinamikYukle(() => import('@/components/doktor/HastaKonsultasyonlar'), { loading: SekmeYukleniyor });
const HastaAmeliyatNotlari = dinamikYukle(() => import('@/components/doktor/HastaAmeliyatNotlari'), { loading: SekmeYukleniyor });
const HastaGenitalEstetik = dinamikYukle(() => import('@/components/doktor/HastaGenitalEstetik'), { loading: SekmeYukleniyor });
const FotoArsivi = dinamikYukle(() => import('@/components/doktor/fotoArsivi/FotoArsivi'), { loading: SekmeYukleniyor });
// HASTA-PORTALI-GUNLUK: Sağlığım home data card (core, every branş) — own chunk + own request, never in the page payload.
const EvVerisiKarti = dinamikYukle(() => import('@/components/doktor/saglikEvi/EvVerisiKarti'), { ssr: false, loading: () => null });
// BRANS-PAKETI Phase 2 — the branş package tile (own lazy chunk + own lean request; nothing when the branş has no package).
const PaketKarti = dinamikYukle(() => import('@/components/doktor/bransPaketi/PaketKarti'), { ssr: false, loading: () => null });
import HastaOzetDuzenlenebilir from '@/components/doktor/HastaOzetDuzenlenebilir';
import HastaKlinikOzetler from '@/components/doktor/HastaKlinikOzetler';
import HastaIletisim from '@/components/doktor/iletisim/HastaIletisim';
import KalkanTaslak from '@/components/doktor/iletisim/KalkanTaslak';
import EnabizIzinKutusu from '@/components/doktor/seans/EnabizIzinKutusu';
import { pediatriHedefBoyBransi } from '@/lib/clinical/hedefBoy';
import { ameliyatNotuBransi } from '@/lib/doktor/ameliyatNotu';
import { genitalEstetikBransi } from '@/lib/doktor/genitalEstetikBrans';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { ensureDoctorAccessToken, DOKTOR_GIRIS } from '@/lib/doktor/clientAuth';
import { yasHesapla } from '@/lib/doktor/yas';
import type { HastaOzetKayit } from '@/lib/doktor/hastaOzetKayit';
import {
  gebelikSekmesiUygun,
  gebeBayrakMetni,
  hastaDosyaSekmeleri,
  dahiliyeSekmesiBransi,
  psikiyatriSekmesiBransi,
  kbbSekmesiBransi,
  kardiyolojiSekmesiBransi,
  gogusSekmesiBransi,
  norolojiSekmesiBransi,
  urolojiSekmesiBransi,
  sporHekimligiSekmesiBransi,
  ortopediSekmesiBransi,
  fizikTedaviSekmesiBransi,
  aileHekimligiSekmesiBransi,
  endokrinolojiSekmesiBransi,
  romatolojiSekmesiBransi,
  enfeksiyonSekmesiBransi,
  gastroenterolojiSekmesiBransi,
  nefrolojiSekmesiBransi,
  onkolojiSekmesiBransi,
  gogusCerrahisiSekmesiBransi,
  genelCerrahiSekmesiBransi,
  plastikSekmesiBransi,
  beyinCerrahisiSekmesiBransi,
  cocukCerrahisiSekmesiBransi,
  anesteziSekmesiBransi,
  radyolojiSekmesiBransi,
  kalpDamarCerrahisiSekmesiBransi,
  acilTipSekmesiBransi,
  pediatriAracSekmesiUygun,
  muayeneAltiSekmeler,
  type HastaDosyaSekmeId,
  type MuayeneAltiId,
} from '@/lib/doktor/hastaDosyaSekmeleri';
import { cocukHastaMi, pediatrikBaglamMi, veliDiliMi } from '@/lib/specialties/kapsam';
import DoktorGeriLink from '@/components/doktor/DoktorGeriLink';
import IpucuBaloncugu from '@/components/doktor/IpucuBaloncugu';
import { hastaDosyaHref } from '@/lib/doktor/geriNavigasyon';
import { CHROME_RENK, CHROME_FONT } from '@/lib/doktor/chromeTheme';
import { cinsiyetKanonik } from '@/lib/utils/cinsiyet'
import { doktorFetch } from '@/lib/doktor/oturumFetch'
import dynamicImport from 'next/dynamic'
// ESNEK-MUAYENE-A: the capture modal (and the on-device reader behind it) loads only on tap — the patient-file bundle is unchanged.
const ElNotuYakala = dynamicImport(() => import('@/components/elNotu/ElNotuYakala'), { ssr: false })
// ESNEK-MUAYENE-B4: "Kontrol: yalnız değişeni yazın" (fark notu) loads only on tap — the patient-file bundle is unchanged.
const FarkNotuKapsayici = dynamicImport(() => import('@/components/esnek/FarkNotuKapsayici'), { ssr: false })

export const dynamic = 'force-dynamic';

interface PatientData {
  id: string
  ad_soyad: string
  dogum_tarihi: string | null
  cinsiyet: string | null
  telefon: string | null
  eposta: string | null
  sehir: string | null
  kan_grubu: string | null
  anne_adi: string | null
  baba_adi: string | null
  kronik_hastaliklar: string[]
  alerjiler: string | null
  surekli_ilaclar: string | null
  sigara_alkol: string | null
  anne_boy_cm?: number | null
  baba_boy_cm?: number | null
  /** NOTYA-OZET-CIFT-01 */
  genel_ozet?: string | null
  son_muayene_ozeti?: string | null
  klinik_ozet_guncelleme?: string | null
}

interface SeansNotu {
  id?: string
  created_at?: string | null
  content_tani?: string | null
  content_subjektif?: string | null
  basvuru_yakinmasi?: string | null
  approved_at?: string | null
}
interface Seans { id: string; created_at: string; protokol_no?: string | null; notes?: SeansNotu[] | SeansNotu | null }

const panel: React.CSSProperties = {
  background: '#FFFFFF',
  border: `1px solid ${CHROME_RENK.border}`,
  borderRadius: 16,
  boxShadow: '0 8px 18px rgba(58,44,34,0.045)',
};

function basHarfler(ad: string): string {
  return ad.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || 'H';
}

function trTarih(iso: string): string {
  try { return new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' }); } catch { return ''; }
}

export default function HastaProfilPage() {
  const router = useRouter();
  const [elNotu, setElNotu] = useState<'kapali' | 'acik' | 'derleniyor'>('kapali');
  const [elNotuHata, setElNotuHata] = useState('');
  const [farkNotu, setFarkNotu] = useState(false);
  const params = useParams();
  const searchParams = useSearchParams();
  const patientId = params?.id as string;
  // NOTYA-RANDEVU-09: randevu takviminden hedefli linkler ?tab=formu / ?tab=asilar ile atlar.
  const tabParam = searchParams?.get('tab');
  const [activeTab, setActiveTab] = useState<HastaDosyaSekmeId>('ozet');
  const [muayeneAlti, setMuayeneAlti] = useState<MuayeneAltiId>('vizitler');
  const [patient, setPatient] = useState<PatientData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [klinikOzetYukleniyor, setKlinikOzetYukleniyor] = useState(false);
  const [seanslar, setSeanslar] = useState<Seans[] | null>(null);
  const [seansYukleniyor, setSeansYukleniyor] = useState(false);
  // MBYS-YARDIMCI-01: per-visit MBYS state (Aktarıldı / Kaydedildi) set from the Gün sonu MBYS kuyruğu.
  const [mbysDurumlari, setMbysDurumlari] = useState<Record<string, string>>({});
  const [mbysKimler, setMbysKimler] = useState<Record<string, string>>({});
  // NOTYA-MUAYENE-ARSIV: yanlışlıkla açılmış ya da notsuz kalmış bir muayeneyi hekimin
  // temizleyebilmesi için -- yumuşak arşivleme, sert silme değil.
  const [arsivleniyor, setArsivleniyor] = useState<string | null>(null);
  // NOTYA-MUAYENE-KALICI-SIL: 2. kademe -- arşivlenmiş muayeneleri görüp kalıcı silebilme.
  const [arsivGorunum, setArsivGorunum] = useState(false);
  const [silinenSeans, setSilinenSeans] = useState<string | null>(null);
  const [pediatriAraci, setPediatriAraci] = useState(false);
  const [dahiliyeAraci, setDahiliyeAraci] = useState(false); // NOTYA-DAH-01: iç hastalıkları / aile / genel dahiliye
  const [gozAraci, setGozAraci] = useState(false); // GOZ-CHAPTER: göz hastalıkları hekimi
  const [deriAraci, setDeriAraci] = useState(false); // CHART-TAB-POLICY: dermatoloji only
  const [psikAraci, setPsikAraci] = useState(false); // PSIK-EXCEPTIONAL-01: yalnız psikiyatri hekimi
  const [kbbAraci, setKbbAraci] = useState(false); // KBB-EXCEPTIONAL-01: yalnız kulak burun boğaz hekimi
  const [kardioAraci, setKardioAraci] = useState(false); // KARDIO-EXCEPTIONAL-01: yalnız kardiyoloji hekimi
  const [gogusAraci, setGogusAraci] = useState(false); // GOGUS-EXCEPTIONAL-01: yalnız göğüs hastalıkları hekimi
  const [noroAraci, setNoroAraci] = useState(false); // NOROLOJI-EXCEPTIONAL-01: yalnız nöroloji hekimi
  const [uroAraci, setUroAraci] = useState(false); // UROLOJI-EXCEPTIONAL-01: yalnız üroloji hekimi
  const [sporAraci, setSporAraci] = useState(false); // SPOR-HEKIMLIGI-EXCEPTIONAL-01: yalnız spor hekimliği
  const [ortoAraci, setOrtoAraci] = useState(false); // ORTOPEDI-EXCEPTIONAL-01: yalnız ortopedi hekimi
  const [ftrAraci, setFtrAraci] = useState(false); // FIZIK-TEDAVI-EXCEPTIONAL-01: yalnız fizik tedavi hekimi
  const [aileAraci, setAileAraci] = useState(false); // AILE-HEKIMLIGI-EXCEPTIONAL-01: yalnız aile hekimliği
  const [endoAraci, setEndoAraci] = useState(false); // ENDOKRINOLOJI-EXCEPTIONAL-01: yalnız endokrinoloji
  const [romaAraci, setRomaAraci] = useState(false); // ROMATOLOJI-EXCEPTIONAL-01: yalnız romatoloji
  const [enfAraci, setEnfAraci] = useState(false); // ENFEKSIYON-EXCEPTIONAL-01
  const [gastroAraci, setGastroAraci] = useState(false); // GASTROENTEROLOJI-EXCEPTIONAL-01: yalnız gastroenteroloji
  const [nefAraci, setNefAraci] = useState(false); // NEFROLOJI-EXCEPTIONAL-01: yalnız nefroloji
  const [onkoAraci, setOnkoAraci] = useState(false); // ONKOLOJI-EXCEPTIONAL-01: yalnız onkoloji
  const [gogusCerrahiAraci, setGogusCerrahiAraci] = useState(false); // GOGUS-CERRAHISI-EXCEPTIONAL-01
  const [gcAraci, setGcAraci] = useState(false); // GENEL-CERRAHI-EXCEPTIONAL-01: yalnız genel-cerrahi
  const [plastikAraci, setPlastikAraci] = useState(false); // PLASTIK-CERRAHI-EXCEPTIONAL-01: yalnız plastik-cerrahi
  const [beyinAraci, setBeyinAraci] = useState(false); // BEYIN-CERRAHISI-EXCEPTIONAL-01: yalnız beyin-cerrahisi
  const [ccAraci, setCcAraci] = useState(false); // COCUK-CERRAHISI-EXCEPTIONAL-01: yalnız cocuk-cerrahisi
  const [anesteziAraci, setAnesteziAraci] = useState(false); // ANESTEZI-EXCEPTIONAL-01: yalnız anestezi
  const [radyoAraci, setRadyoAraci] = useState(false); // RADYOLOJI-EXCEPTIONAL-01: yalnız radyoloji
  const [kdcAraci, setKdcAraci] = useState(false); // KALP-DAMAR-CERRAHISI-EXCEPTIONAL-01
  const [acilAraci, setAcilAraci] = useState(false); // ACIL-TIP-EXCEPTIONAL-01: yalnız acil-tip
  const [doktorBransi, setDoktorBransi] = useState<string | null>(null);

  // BRANS-SIZMASI-KD (Kaan, 2026-09-25): aktif gebelik her branşta başlıkta güvenlik bayrağı olarak görünür.
  const [gebeBayrak, setGebeBayrak] = useState<string | null>(null);
  useEffect(() => {
    const pid = patient?.id;
    if (!pid || cinsiyetKanonik(patient?.cinsiyet) !== 'female') { setGebeBayrak(null); return; }
    let iptal = false;
    void (async () => {
      try {
        const token = await ensureDoctorAccessToken();
        if (!token) return;
        const r = await doktorFetch(`/api/doktor/gebelik?patientId=${pid}&ozet=1`, {});
        if (!r.ok) return;
        const j = await r.json();
        if (!iptal) setGebeBayrak(j?.aktif ? gebeBayrakMetni({ sat: j.sat, tdt: j.tdt }) : null);
      } catch { /* bayrak isteğe bağlı */ }
    })();
    return () => { iptal = true; };
  }, [patient?.id, patient?.cinsiyet]);
  // PREMATURE-MODUL: Prematüre Planı sekmesi yalnız pediatri hekimi + kapsamdaki (prematüre / ≤ 1500 g, < 36 ay) bebek için.
  // Sunucu özeti (ozet=1) branş kapısından geçer; pediatri dışında hiç istek atılmaz.
  const [prematurKapsamda, setPrematurKapsamda] = useState(false);
  useEffect(() => {
    const pid = patient?.id;
    const dogum = patient?.dogum_tarihi ? Date.parse(patient.dogum_tarihi) : NaN;
    const yasAy = Number.isFinite(dogum) ? (Date.now() - dogum) / (30.4375 * 86_400_000) : NaN;
    if (!pid || !pediatriAraci || !(yasAy >= 0 && yasAy < 37)) { setPrematurKapsamda(false); return; }
    let iptal = false;
    void (async () => {
      try {
        const token = await ensureDoctorAccessToken();
        if (!token) return;
        const r = await doktorFetch(`/api/doktor/pediatri/prematur?patientId=${encodeURIComponent(pid)}&ozet=1`, {});
        if (!r.ok) return;
        const j = await r.json();
        if (!iptal) setPrematurKapsamda(!!j?.kapsamda);
      } catch { /* sekme isteğe bağlı */ }
    })();
    return () => { iptal = true; };
  }, [patient?.id, patient?.dogum_tarihi, pediatriAraci]);
  const gebelikUygun = patient ? gebelikSekmesiUygun({ cinsiyet: patient.cinsiyet, dogumIso: patient.dogum_tarihi, doktorBransi }) : false;
  const pediatriUygun = patient
    ? pediatriAracSekmesiUygun({ dogumIso: patient.dogum_tarihi, doktorBransi, pediatriDoktoru: pediatriAraci })
    : false;
  const dahiliyeUygun = dahiliyeAraci && !pediatriUygun;
  // AMELIYAT-NOTU-01: the tab button and the mount below read this ONE boolean (a ?tab=ameliyat link cannot bypass it).
  const ameliyatUygun = ameliyatNotuBransi(doktorBransi);
  // GENITAL-ESTETIK-01: KD only; the tab button and the mount read this one boolean.
  const genitalEstetikUygun = genitalEstetikBransi(doktorBransi);
  const tabs = hastaDosyaSekmeleri({ pediatriUygun, gebelikUygun, dahiliyeUygun, gozUygun: gozAraci, deriUygun: deriAraci, psikiyatriUygun: psikAraci, kbbUygun: kbbAraci, kardiyolojiUygun: kardioAraci, gogusUygun: gogusAraci, norolojiUygun: noroAraci, urolojiUygun: uroAraci, ortopediUygun: ortoAraci, fizikTedaviUygun: ftrAraci, aileUygun: aileAraci, sporHekimligiUygun: sporAraci, endokrinolojiUygun: endoAraci, enfeksiyonUygun: enfAraci, gastroenterolojiUygun: gastroAraci, nefrolojiUygun: nefAraci, romatolojiUygun: romaAraci, onkolojiUygun: onkoAraci, gogusCerrahisiUygun: gogusCerrahiAraci, genelCerrahiUygun: gcAraci, plastikUygun: plastikAraci, beyinCerrahisiUygun: beyinAraci, cocukCerrahisiUygun: ccAraci, anesteziUygun: anesteziAraci, kalpDamarCerrahisiUygun: kdcAraci, acilTipUygun: acilAraci, radyolojiUygun: radyoAraci, ameliyatUygun, genitalEstetikUygun, prematurUygun: prematurKapsamda });

  /** Keep ?tab= in the URL so Geri from lab/röntgen returns to Belgeler (not Özet).
   *  Kadın Sağlığı & Gebelik lives under Muayene Geçmişi — deep link ?tab=gebelik still works. */
  const secSekme = useCallback((id: HastaDosyaSekmeId) => {
    if (id === 'gebelik') {
      setActiveTab('muayene');
      setMuayeneAlti('gebelik');
      router.replace(hastaDosyaHref(patientId, 'gebelik'), { scroll: false });
      return;
    }
    setActiveTab(id);
    if (id === 'muayene') setMuayeneAlti('vizitler');
    router.replace(hastaDosyaHref(patientId, id), { scroll: false });
  }, [patientId, router]);

  const secMuayeneAlti = useCallback((id: MuayeneAltiId) => {
    setActiveTab('muayene');
    setMuayeneAlti(id);
    router.replace(hastaDosyaHref(patientId, id === 'gebelik' ? 'gebelik' : 'muayene'), { scroll: false });
  }, [patientId, router]);

  useEffect(() => {
    if (!tabParam) {
      setActiveTab('ozet');
      return;
    }
    const bilinen: HastaDosyaSekmeId[] = [
      'ozet', 'muayene', 'buyume', 'belgeler', 'goruntuleme', 'ilaclar', 'formu', 'asilar',
      'mchat', 'gelisim', 'prematur', 'ayse', 'gebelik', 'deri', 'dahiliye', 'goz',
      'psikiyatri', 'kbb', 'kardiyoloji', 'gogus', 'noroloji', 'uroloji', 'spor-hekimligi', 'ortopedi', 'fizik-tedavi', 'aile', 'endokrinoloji', 'enfeksiyon', 'gastroenteroloji', 'nefroloji', 'romatoloji', 'onkoloji', 'genel-cerrahi', 'plastik', 'beyin', 'gogus-cerrahisi', 'cocuk-cerrahisi', 'konsultasyon', 'fotograflar', 'ameliyat', 'genital-estetik',
    ];
    if (!bilinen.includes(tabParam as HastaDosyaSekmeId)) return;
    if (tabParam === 'gebelik') {
      setActiveTab('muayene');
      setMuayeneAlti('gebelik');
      return;
    }
    // Eski ?tab=ayse → Özet + şerit açık (Ayşe artık sekme değil)
    if (tabParam === 'ayse') {
      setActiveTab('ozet');
      return;
    }
    setActiveTab(tabParam as HastaDosyaSekmeId);
    if (tabParam === 'muayene') setMuayeneAlti('vizitler');
  }, [tabParam]);

  useEffect(() => {
    if (!patientId) return;
    (async () => {
      try {
        // NOTYA-AUTH-01: one convention, with refresh.
        const token = await ensureDoctorAccessToken();
        if (!token) { router.push(DOKTOR_GIRIS); return; }
        const [resp, meRes] = await Promise.all([
          doktorFetch(`/api/doktor/hastalar/${patientId}`, {}),
          doktorFetch('/api/users/me', {}),
        ]);
        const data = await resp.json();
        if (!resp.ok) { setError(data.error || 'Hasta bilgisi alınamadı'); return; }
        setPatient(data.patient);
        void doktorFetch('/api/doktor/onbellek-isin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ patientId }), keepalive: true })
        // NOTYA-OZET-CIFT-01: boşsa veya eski kisaltma (…) ile kesilmişse yeniden üret.
        const genelHam = String(data.patient?.genel_ozet || '').trim()
        const sonHam = String(data.patient?.son_muayene_ozeti || '').trim()
        const ozetKesik = /…|\.\.\.\s*$/.test(genelHam) || /…|\.\.\.\s*$/.test(sonHam)
        // NOTYA-OZET-GELIS-01: eski biçimli özet (geliş sebebi/gebelik satırı yok) bir kez yenilenir (sekme başına, hasta başına).
        let ozetEski = false
        if (genelHam && sonHam && !/Geliş sebebi|Gebelik/.test(`${genelHam} ${sonHam}`)) {
          try {
            const anahtar = `klinikOzetYenilendi:${patientId}`
            if (!window.sessionStorage.getItem(anahtar)) { window.sessionStorage.setItem(anahtar, '1'); ozetEski = true }
          } catch { /* sessionStorage yok: yenileme atlanır */ }
        }
        if (!genelHam || !sonHam || ozetKesik || ozetEski) {
          setKlinikOzetYukleniyor(true)
          void doktorFetch(`/api/doktor/hastalar/${patientId}/klinik-ozet`, {
            method: 'POST',
          })
            .then(async (r) => (r.ok ? r.json() : null))
            .then((j) => {
              if (!j) return
              setPatient((onceki) => (onceki ? {
                ...onceki,
                genel_ozet: j.genel_ozet || onceki.genel_ozet,
                son_muayene_ozeti: j.son_muayene_ozeti || onceki.son_muayene_ozeti,
              } : onceki))
            })
            .finally(() => setKlinikOzetYukleniyor(false))
        }
        if (meRes.ok) {
          const me = await meRes.json();
          const sp = String(me?.data?.specialty || '');
          setDoktorBransi(sp);
          setPediatriAraci(pediatriHedefBoyBransi(sp));
          setGozAraci(/göz|goz|oftalm/i.test(sp));
          setDeriAraci(/derma|deri ve z/i.test(sp));
          setDahiliyeAraci(dahiliyeSekmesiBransi(sp));
          setPsikAraci(psikiyatriSekmesiBransi(sp));
          setKbbAraci(kbbSekmesiBransi(sp));
          setKardioAraci(kardiyolojiSekmesiBransi(sp));
          setGogusAraci(gogusSekmesiBransi(sp));
          setNoroAraci(norolojiSekmesiBransi(sp));
          setUroAraci(urolojiSekmesiBransi(sp));
          setSporAraci(sporHekimligiSekmesiBransi(sp));
          setOrtoAraci(ortopediSekmesiBransi(sp));
          setFtrAraci(fizikTedaviSekmesiBransi(sp));
          setAileAraci(aileHekimligiSekmesiBransi(sp));
          setEndoAraci(endokrinolojiSekmesiBransi(sp));
          setRomaAraci(romatolojiSekmesiBransi(sp));
          setEnfAraci(enfeksiyonSekmesiBransi(sp));
          setGastroAraci(gastroenterolojiSekmesiBransi(sp));
          setNefAraci(nefrolojiSekmesiBransi(sp));
          setOnkoAraci(onkolojiSekmesiBransi(sp));
          setGogusCerrahiAraci(gogusCerrahisiSekmesiBransi(sp));
          setGcAraci(genelCerrahiSekmesiBransi(sp));
          setPlastikAraci(plastikSekmesiBransi(sp));
          setBeyinAraci(beyinCerrahisiSekmesiBransi(sp));
          setCcAraci(cocukCerrahisiSekmesiBransi(sp));
          setAnesteziAraci(anesteziSekmesiBransi(sp));
          setRadyoAraci(radyolojiSekmesiBransi(sp));
          setKdcAraci(kalpDamarCerrahisiSekmesiBransi(sp));
          setAcilAraci(acilTipSekmesiBransi(sp));
        }
      } catch {
        setError('Bir hata oluştu');
      } finally {
        setLoading(false);
      }
    })();
  }, [patientId, router]);

  // Muayene Geçmişi: sekme ilk açıldığında tembel yüklenir; arşiv görünümü değiştikce yeniden çeker.
  // NOTYA-ARSIV-01: arşiv listesi YALNIZ Muayene Geçmişi › Arşivlenenler'de; Özet zaman çizelgesi aynı
  // listeyi kullandığı için arşiv görünümü açık kalsa bile Özet'e arşivli muayene düşmez.
  const arsivListesi = arsivGorunum && activeTab === 'muayene';
  const seansYukle = useCallback(async () => {
    setSeansYukleniyor(true);
    try {
      const token = await ensureDoctorAccessToken();
      const r = await doktorFetch(`/api/doktor/hastalar/${patientId}/sessions${arsivListesi ? '?arsiv=1' : ''}`, {});
      const d = await r.json();
      const liste = Array.isArray(d.sessions) ? d.sessions : Array.isArray(d.data) ? d.data : Array.isArray(d) ? d : [];
      setSeanslar(liste);
    } catch {
      setSeanslar([]);
    } finally {
      setSeansYukleniyor(false);
    }
  }, [patientId, arsivListesi]);

  useEffect(() => {
    if (activeTab === 'muayene' || activeTab === 'ozet') seansYukle()
  }, [activeTab, seansYukle])

  useEffect(() => {
    if (activeTab !== 'muayene') return
    (async () => {
      try {
        const token = await ensureDoctorAccessToken();
        const r = await doktorFetch(`/api/doktor/araclar/enabiz/mbys?hastaId=${encodeURIComponent(patientId)}`, { cache: 'no-store' });
        const d = await r.json().catch(() => ({}));
        if (r.ok && d.durumlar && typeof d.durumlar === 'object') setMbysDurumlari(d.durumlar);
        // SEKRETER-01: "Dr. X adına, Y tarafından" for a record a secretary handled.
        if (r.ok && d.kimler && typeof d.kimler === 'object') setMbysKimler(d.kimler);
      } catch { /* durum rozeti isteğe bağlı */ }
    })();
  }, [activeTab, patientId])

  // NOTYA-MUAYENE-ARSIV: yumuşak arşivleme -- listeden çıkarır, kaydı silmez.
  const muayeneArsivle = async (sessionId: string) => {
    if (!window.confirm('Bu muayeneyi arşivlemek istediğinize emin misiniz? Kayıt silinmez, yalnızca listeden kaldırılır.')) return;
    setArsivleniyor(sessionId);
    try {
      const token = await ensureDoctorAccessToken();
      const r = await doktorFetch(`/api/doktor/hastalar/${patientId}/sessions/${sessionId}/arsivle`, { method: 'POST' });
      if (r.ok) setSeanslar((prev) => (prev || []).filter((s) => s.id !== sessionId));
    } finally {
      setArsivleniyor(null);
    }
  };

  // NOTYA-ARSIV-01: arşivden çıkar -- muayene ve notu tüm yüzeylerde (pano, İnceleme, Ayşe, portal) yeniden görünür.
  const muayeneArsivdenCikar = async (sessionId: string) => {
    setArsivleniyor(sessionId);
    try {
      const token = await ensureDoctorAccessToken();
      const r = await doktorFetch(`/api/doktor/hastalar/${patientId}/sessions/${sessionId}/arsivden-cikar`, { method: 'POST' });
      const j = await r.json().catch(() => ({}));
      if (r.ok) setSeanslar((prev) => (prev || []).filter((s) => s.id !== sessionId));
      else window.alert(j.error || 'Arşivden çıkarılamadı');
    } finally {
      setArsivleniyor(null);
    }
  };

  // NOTYA-MUAYENE-KALICI-SIL: 2. kademe -- geri alınamaz, yalnız zaten arşivlenmiş bir muayene için.
  const muayeneKaliciSil = async (sessionId: string) => {
    if (!window.confirm('Bu muayeneyi KALICI OLARAK silmek istediğinize emin misiniz? Bu işlem GERİ ALINAMAZ — not, bağlı belge değerlendirmeleri ve lab tabloları tamamen silinir.')) return;
    setSilinenSeans(sessionId);
    try {
      const token = await ensureDoctorAccessToken();
      const r = await doktorFetch(`/api/doktor/hastalar/${patientId}/sessions/${sessionId}/kalici-sil`, { method: 'POST' });
      const j = await r.json().catch(() => ({}));
      if (r.ok) setSeanslar((prev) => (prev || []).filter((s) => s.id !== sessionId));
      else window.alert(j.error || 'Silinemedi');
    } finally {
      setSilinenSeans(null);
    }
  };

  // Doğum tarihi her yerde Gün.Ay.Yıl + yaş; bebeklerde gün hassasiyeti ("8 ay 3 günlük")
  const dogumGoster = (() => {
    if (!patient?.dogum_tarihi) return null;
    const d = new Date(patient.dogum_tarihi);
    if (isNaN(d.getTime())) return patient.dogum_tarihi;
    const yas = yasHesapla(patient.dogum_tarihi);
    return `${d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Istanbul' })}${yas ? ` (${yas})` : ''}`;
  })();

  const kimlikCipleri = patient
    ? [
        patient.cinsiyet,
        gebeBayrak,
        dogumGoster,
        patient.telefon,
        patient.sehir,
        patient.kan_grubu ? `Kan: ${patient.kan_grubu}` : null,
      ].filter(Boolean) as string[]
    : [];

  const notCek = (s: Seans): SeansNotu | null => {
    if (!s.notes) return null;
    return Array.isArray(s.notes) ? s.notes[0] || null : s.notes;
  };

  // NOTYA-MUAYENE-TARIH-DUZELT (Kaan/Dr. Gökhan, 2026-09-23): Muayene Geçmişi listesi
  // sessions.created_at (satır ne zaman oluşturuldu) gösteriyordu -- geçmişe işlenmiş bir
  // muayene için bu, kaydın DOSYAYA GİRİLDİğİ gün, hastanın GERÇEKTEN GÖRÜLDÜĞÜ gün değil --
  // bu yüzden yazdır/PDF (notes.created_at okur, doğru) ile listedeki tarih birbirini
  // tutmuyordu. Not varsa onun kendi tarihi esas alınır; not yoksa ("Not bulunamadı" hayalet
  // kayıtlar) seansın oluşturulma tarihine düşer -- başka doğru tarih zaten yok.
  const seansTarihi = (s: Seans): string => notCek(s)?.created_at || s.created_at;

  const vaultSpecialtyGeri: 'deri' | 'goz' | 'gebelik' | 'dahiliye' | null = searchParams?.get('dermModality')
    ? 'deri'
    : activeTab === 'deri' || activeTab === 'goz' || activeTab === 'dahiliye'
      ? activeTab
      : (activeTab === 'gebelik' || (activeTab === 'muayene' && muayeneAlti === 'gebelik'))
        ? 'gebelik'
        : null;

  return (
    <div style={{ backgroundColor: 'transparent', minHeight: '100vh', color: CHROME_RENK.ink, fontFamily: CHROME_FONT.sans }}>
      <style>{`
        .dosya-sekmeler::-webkit-scrollbar { display: none; }
        .dosya-satir:hover { background: #F6F0E4; }
      `}</style>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '4px 4px 40px' }}>

        {/* Kimlik başlığı — ana sayfa karşılama paneliyle aynı dil */}
        <div style={{ ...panel, background: 'linear-gradient(135deg, #FAF6EE 0%, #F4EEE3 100%)', padding: '20px 22px', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ width: 54, height: 54, borderRadius: '50%', background: '#E4F3F1', border: `1px solid ${CHROME_RENK.pine}73`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 19, fontWeight: 800, color: CHROME_RENK.pine, flexShrink: 0 }}>
            {loading ? '·' : basHarfler(patient?.ad_soyad || 'H')}
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ fontFamily: CHROME_FONT.serif, fontSize: 26, fontWeight: 500, letterSpacing: '-0.02em', color: '#2e251d' }}>{loading ? 'Hasta Dosyası' : patient?.ad_soyad || 'Hasta Dosyası'}</div>
              <IpucuBaloncugu bolum="hasta-dosyasi" />
            </div>
            {kimlikCipleri.length > 0 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 7 }}>
                {kimlikCipleri.map((c, i) => (
                  <span key={i} style={{ fontSize: 11.5, color: CHROME_RENK.ink, background: '#FFFFFF', border: `1px solid ${CHROME_RENK.border}`, borderRadius: 999, padding: '3px 10px' }}>{c}</span>
                ))}
              </div>
            )}
          </div>
          {patient && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                onClick={() => router.push(`/session/new?patientId=${patient.id}`)}
                style={{ padding: '10px 18px', background: CHROME_RENK.pine, color: '#FAF8F4', border: 'none', borderRadius: 999, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
              >
                🩺 Muayeneyi Başlat
              </button>
              <button
                onClick={() => { setElNotuHata(''); setElNotu('acik') }}
                disabled={elNotu === 'derleniyor'}
                style={{ padding: '10px 18px', background: '#FFFFFF', color: CHROME_RENK.pine, border: `1.5px solid ${CHROME_RENK.pine}`, borderRadius: 999, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
              >
                ✍️ {elNotu === 'derleniyor' ? 'Not oluşturuluyor…' : 'El notu ekle'}
              </button>
              <button
                onClick={() => setFarkNotu((x) => !x)}
                aria-expanded={farkNotu}
                style={{ padding: '10px 18px', background: '#FFFFFF', color: CHROME_RENK.pine, border: `1.5px solid ${CHROME_RENK.pine}`, borderRadius: 999, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
              >
                ↻ Kontrol: yalnız değişen
              </button>
              {elNotuHata && <span role="alert" style={{ fontSize: 12, color: '#B42318', alignSelf: 'center' }}>{elNotuHata}</span>}
            </div>
          )}
          {patient && farkNotu && (
            <div style={{ marginTop: 12 }}><FarkNotuKapsayici patientId={String(patient.id)} kapat={() => setFarkNotu(false)} /></div>
          )}
          {patient && elNotu === 'acik' && (
            <ElNotuYakalaKapsayici patientId={String(patient.id)} onKapat={() => setElNotu('kapali')}
              onHazir={(noteId) => { setElNotu('kapali'); router.push(`/dashboard/doktor/notlar/${encodeURIComponent(noteId)}`) }}
              onDerleniyor={() => setElNotu('derleniyor')} onHata={(m) => { setElNotu('kapali'); setElNotuHata(m) }} />
          )}
        </div>

        <div className="hasta-geri-masaustu" style={{ margin: '10px 0 0' }}>
          <style>{`@media (max-width: 899px){.hasta-geri-masaustu{display:none}}`}</style>
          <DoktorGeriLink href="/dashboard/doktor/hastalar">← Hastalar</DoktorGeriLink>
        </div>

        {/* Hap sekmeler — mobilde yatay kaydırma. NOTYA-SEKME-KAYDIR-01 (Kaan, 2026-09-24): son sekme
            kesik görünüyordu — kaydırılabilir şerit gizli scrollbar'la sessizce kesiliyordu, "devamı
            var" diye hiçbir ipucu yoktu. Sağ kenara soluk bir geçiş eklendi (sabit, tepki vermez —
            tıklamayı engellemez), en sondaki sekmeye kaydırıldığında bile kalması zararsız. */}
        <div style={{ position: 'relative' }}>
          {/* NOTYA-SEKME-SAR-01 (Kaan / Dr. Gökhan, 2026-09-25): the fade still made the last tab look cut, even when
            selected. Tabs now wrap onto a second line, so every tab is always fully visible — no scrolling, no fade. */}
          <div className="dosya-sekmeler" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '16px 0 12px', paddingBottom: 2 }}>
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => secSekme(tab.id)}
                style={{
                  flexShrink: 0,
                  padding: '8px 16px',
                  background: activeTab === tab.id ? CHROME_RENK.pine : '#FFFFFF',
                  border: activeTab === tab.id ? `1px solid ${CHROME_RENK.pine}` : `1px solid ${CHROME_RENK.border}`,
                  color: activeTab === tab.id ? '#FAF8F4' : CHROME_RENK.ink,
                  fontWeight: activeTab === tab.id ? 700 : 500,
                  borderRadius: 999,
                  fontSize: 13,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'background .15s ease',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* NOTYA-OZET-CIFT-01: Özet sekmesinde Genel + Son muayene özeti Ayşe'nin ÜSTÜNDE */}
        {!loading && !error && patient && activeTab === 'ozet' && (
          <HastaKlinikOzetler
            genelOzet={patient.genel_ozet || ''}
            sonMuayeneOzeti={patient.son_muayene_ozeti || ''}
            guncelleniyor={klinikOzetYukleniyor}
          />
        )}

        {/* Ayşe şeridi: Özet'te iki özetin altında; diğer sekmelerde sekmeler ↔ içerik — Gökhan/Boss 2026-09-20 */}
        {!loading && !error && patient && (
          <HastaKonsult patientId={patientId} baslangicAcik={tabParam === 'ayse'} hastaDogumIso={patient.dogum_tarihi} doktorBransi={doktorBransi} />
        )}

        {loading && <div style={{ ...panel, padding: 18, color: CHROME_RENK.muted, fontSize: 14 }}>Dosya yükleniyor…</div>}
        {error && <div style={{ ...panel, padding: 18, color: CHROME_RENK.warn, fontSize: 14, borderColor: 'rgba(164,91,62,0.4)' }}>{error}</div>}

        {!loading && !error && patient && activeTab === 'ozet' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
            <HastaOzetDuzenlenebilir
              patientId={patientId}
              patient={patient}
              dogumGoster={dogumGoster}
              onKaydedildi={(p: HastaOzetKayit) => {
                setPatient((onceki) => (onceki ? { ...onceki, ...p } : onceki))
              }}
            />
            {/* NOTYA-ILETISIM-01: WhatsApp / e-posta consent + last contacts */}
            <HastaIletisim patientId={patientId} />
            <KalkanTaslak patientId={patientId} />
            <EnabizIzinKutusu patientId={patientId} />
            <EvVerisiKarti patientId={patientId} />
            <PaketKarti patientId={patientId} />
            <div style={{ ...panel, padding: '18px 20px', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: 0, left: 20, right: 20, height: 2, borderRadius: 2, background: `linear-gradient(90deg, ${CHROME_RENK.pine}, transparent)` }} />
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8, color: CHROME_RENK.ink }}>Gelişler ve tanılar</div>
              {seansYukleniyor && <div style={{ fontSize: 13, color: CHROME_RENK.muted }}>Yükleniyor…</div>}
              {!seansYukleniyor && seanslar !== null && seanslar.length === 0 && (
                <div style={{ fontSize: 13, color: CHROME_RENK.muted, lineHeight: 1.45 }}>Henüz muayene yok. İlk vizitten sonra tarihler ve tanılar burada tıklanır.</div>
              )}
              {!seansYukleniyor && (seanslar || []).slice(0, 8).map((s, idx, arr) => {
                const n = notCek(s)
                const tani = String(n?.content_tani || n?.basvuru_yakinmasi || n?.content_subjektif || 'Tanı yazılmamış').trim()
                const ozet = tani.length > 90 ? `${tani.slice(0, 90)}…` : tani
                const ac = () => { if (n?.id) router.push(`/dashboard/doktor/notlar/${n.id}/yazdir`) }
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={ac}
                    disabled={!n?.id}
                    title={n?.id ? 'Bu günün muayene raporunu aç' : 'Not henüz yok'}
                    className="dosya-satir"
                    style={{
                      display: 'block',
                      width: '100%',
                      textAlign: 'left',
                      background: 'transparent',
                      border: 'none',
                      borderBottom: idx < arr.length - 1 ? `1px solid ${CHROME_RENK.border}` : 'none',
                      padding: '10px 4px',
                      cursor: n?.id ? 'pointer' : 'default',
                      color: 'inherit',
                      opacity: n?.id ? 1 : 0.55,
                    }}
                  >
                    <span style={{ display: 'block', fontSize: 12, color: CHROME_RENK.muted, fontWeight: 600 }}>{trTarih(seansTarihi(s))}</span>
                    <span style={{ display: 'block', fontSize: 13.5, color: n?.id ? CHROME_RENK.pine : CHROME_RENK.ink, marginTop: 2, lineHeight: 1.35, textDecoration: n?.id ? 'underline' : 'none', textUnderlineOffset: 3 }}>{ozet}</span>
                  </button>
                )
              })}
              {!seansYukleniyor && (seanslar || []).length > 8 && (
                <button
                  type="button"
                  onClick={() => secSekme('muayene')}
                  style={{ marginTop: 8, background: 'transparent', border: 'none', color: CHROME_RENK.muted, fontSize: 12, fontWeight: 700, cursor: 'pointer', padding: 0 }}
                >
                  Tüm muayene geçmişi ›
                </button>
              )}
            </div>
          </div>
        )}

        {!loading && !error && activeTab === 'muayene' && (
          <div style={{ ...panel, padding: '10px 20px' }}>
            {gebelikUygun && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: '8px 0 14px', borderBottom: `1px solid ${CHROME_RENK.border}`, marginBottom: 4 }}>
                {muayeneAltiSekmeler(true).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => secMuayeneAlti(s.id)}
                    style={{
                      flexShrink: 0,
                      padding: '6px 14px',
                      background: muayeneAlti === s.id ? '#E4F3F1' : 'transparent',
                      border: muayeneAlti === s.id ? `1px solid ${CHROME_RENK.pine}` : `1px solid ${CHROME_RENK.border}`,
                      color: muayeneAlti === s.id ? CHROME_RENK.pine : CHROME_RENK.muted,
                      fontWeight: muayeneAlti === s.id ? 700 : 500,
                      borderRadius: 999,
                      fontSize: 12.5,
                      cursor: 'pointer',
                    }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            )}
            {muayeneAlti === 'gebelik' && gebelikUygun ? (
              <div style={{ padding: '8px 0 12px' }}>
                <HastaGebelik patientId={patientId} doktorBransi={doktorBransi} />
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '8px 0 4px' }}>
                  <button
                    type="button"
                    onClick={() => setArsivGorunum((v) => !v)}
                    style={{ background: 'transparent', border: 'none', color: arsivGorunum ? CHROME_RENK.pine : CHROME_RENK.muted, fontSize: 12, fontWeight: 700, cursor: 'pointer', padding: 0 }}
                  >
                    {arsivGorunum ? '← Aktif muayeneler' : 'Arşivlenenler ›'}
                  </button>
                </div>
                {seansYukleniyor && <div style={{ padding: '14px 0', color: CHROME_RENK.muted, fontSize: 14 }}>Vizitler yükleniyor…</div>}
                {!seansYukleniyor && seanslar !== null && seanslar.length === 0 && (
                  <div style={{ padding: '18px 0', color: CHROME_RENK.muted, fontSize: 14 }}>{arsivGorunum ? 'Arşivlenmiş muayene yok.' : 'Henüz muayene kaydı yok — ilk muayeneyle birlikte burada görünecek.'}</div>
                )}
                {!seansYukleniyor && (seanslar || []).map((s, idx) => {
                  const n = notCek(s);
                  const onaylandi = Boolean(n?.approved_at);
                  const ozet = String(n?.content_tani || n?.content_subjektif || 'Not bulunamadı').slice(0, 110);
                  return (
                    <div key={s.id} className="dosya-satir" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '13px 6px', borderBottom: idx < (seanslar?.length || 0) - 1 ? `1px solid ${CHROME_RENK.border}` : 'none', borderRadius: 8 }}>
                      <span style={{ width: 9, height: 9, borderRadius: '50%', flexShrink: 0, background: onaylandi ? '#2E6E4E' : '#B4832F' }} title={onaylandi ? 'Onaylı not' : 'Onay bekliyor'} />
                      <span role={n?.id ? 'button' : undefined} tabIndex={n?.id ? 0 : undefined}
                        onClick={() => { if (n?.id) router.push(`/dashboard/doktor/notlar/${n.id}/yazdir`); }}
                        onKeyDown={(e) => { if (e.key === 'Enter' && n?.id) router.push(`/dashboard/doktor/notlar/${n.id}/yazdir`); }}
                        title={n?.id ? 'Raporu aç — düzenlemek için Yeniden Düzenle' : undefined}
                        style={{ minWidth: 0, flex: 1, cursor: n?.id ? 'pointer' : 'default' }}>
                        <span style={{ display: 'block', fontSize: 12, color: CHROME_RENK.muted }}>{trTarih(seansTarihi(s))}{s.protokol_no ? ` · Protokol No: ${s.protokol_no}` : ''}</span>
                        <span style={{ display: 'block', fontSize: 13.5, color: CHROME_RENK.ink, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ozet}</span>
                      </span>
                      {n?.id && mbysDurumlari[n.id] && (
                        <span title={mbysKimler[n.id] ? `MBYS: ${mbysKimler[n.id]}` : 'MBYS durumu (Günün MBYS listesi)'} style={{ background: mbysDurumlari[n.id] === 'kaydedildi' ? '#EEF5EF' : mbysDurumlari[n.id] === 'hata' ? '#FBECEC' : '#EAF0FA', color: mbysDurumlari[n.id] === 'kaydedildi' ? '#2E6E4E' : mbysDurumlari[n.id] === 'hata' ? '#8C2F2F' : '#2D4A7A', borderRadius: 999, padding: '4px 10px', fontSize: 11.5, fontWeight: 800, flexShrink: 0, maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          MBYS: {mbysDurumlari[n.id] === 'kaydedildi' ? 'Bildirildi' : mbysDurumlari[n.id] === 'hata' ? 'Hata' : 'Aktarıldı'}{mbysKimler[n.id] && mbysKimler[n.id].includes(' adına, ') ? ` · ${mbysKimler[n.id]}` : ''}
                        </span>
                      )}
                      {n?.id && (
                        <button
                          type="button"
                          onClick={() => window.open(`/dashboard/doktor/notlar/${n.id}/yazdir`, '_blank')}
                          style={{ background: '#F6F0E4', border: `1px solid ${CHROME_RENK.border}`, color: CHROME_RENK.ink, borderRadius: 999, padding: '5px 12px', fontSize: 12, cursor: 'pointer', flexShrink: 0 }}
                        >
                          🖨️ Yazdır / PDF
                        </button>
                      )}
                      {arsivListesi && (
                        <button
                          type="button"
                          onClick={() => void muayeneArsivdenCikar(s.id)}
                          disabled={arsivleniyor === s.id}
                          title="Arşivden çıkar — muayene tüm listelerde yeniden görünür"
                          style={{ background: 'rgba(47,67,52,0.08)', border: '1px solid rgba(47,67,52,0.4)', color: CHROME_RENK.pine, borderRadius: 999, padding: '5px 12px', fontSize: 12, fontWeight: 700, cursor: arsivleniyor === s.id ? 'default' : 'pointer', flexShrink: 0, opacity: arsivleniyor === s.id ? 0.5 : 1 }}
                        >
                          {arsivleniyor === s.id ? 'Çıkarılıyor…' : 'Arşivden çıkar'}
                        </button>
                      )}
                      {arsivListesi ? (
                        <button
                          type="button"
                          onClick={() => void muayeneKaliciSil(s.id)}
                          disabled={silinenSeans === s.id}
                          title="Kalıcı olarak sil — geri alınamaz"
                          style={{ background: 'rgba(164,69,60,0.10)', border: '1px solid rgba(164,69,60,0.5)', color: '#A4453C', borderRadius: 999, padding: '5px 12px', fontSize: 12, fontWeight: 700, cursor: silinenSeans === s.id ? 'default' : 'pointer', flexShrink: 0, opacity: silinenSeans === s.id ? 0.5 : 1 }}
                        >
                          {silinenSeans === s.id ? 'Siliniyor…' : 'Kalıcı olarak sil'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void muayeneArsivle(s.id)}
                          disabled={arsivleniyor === s.id}
                          title="Muayeneyi arşivle — listeden kaldırır, kaydı silmez"
                          style={{ background: 'transparent', border: '1px solid rgba(164,69,60,0.35)', color: '#A4453C', borderRadius: 999, padding: '5px 12px', fontSize: 12, cursor: arsivleniyor === s.id ? 'default' : 'pointer', flexShrink: 0, opacity: arsivleniyor === s.id ? 0.5 : 1 }}
                        >
                          {arsivleniyor === s.id ? 'Arşivleniyor…' : 'Arşivle'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </>
            )}
          </div>
        )}

        {!loading && !error && pediatriUygun && activeTab === 'buyume' && (
          <HastaBuyumeEgrileri patientId={patientId} hedefBoyGoster={pediatriAraci} />
        )}
        {!loading && !error && activeTab === 'belgeler' && (
          <PatientDocumentVault patientId={patientId} specialtyGeri={vaultSpecialtyGeri} />
        )}
        {!loading && !error && activeTab === 'konsultasyon' && <HastaKonsultasyonlar patientId={patientId} yanitAc={searchParams?.get('yanit') || undefined} />}
        {!loading && !error && activeTab === 'ameliyat' && ameliyatUygun && <HastaAmeliyatNotlari patientId={patientId} />}
        {!loading && !error && activeTab === 'genital-estetik' && genitalEstetikUygun && <HastaGenitalEstetik patientId={patientId} />}
        {!loading && !error && activeTab === 'fotograflar' && (
          <FotoArsivi
            patientId={patientId}
            veliDili={veliDiliMi({ doktorBransi, hastaDogumIso: patient?.dogum_tarihi })}
            hastaAdi={patient?.ad_soyad}
          />
        )}
        {!loading && !error && activeTab === 'goruntuleme' && (
          <HastaGoruntuler patientId={patientId} />
        )}
        {!loading && !error && activeTab === 'ilaclar' && <HastaIlaclar patientId={patientId} />}
        {!loading && !error && activeTab === 'formu' && <HastaIntake patientId={patientId} />}
        {!loading && !error && activeTab === 'asilar' && (
          <HastaAsilar
            patientId={patientId}
            dogumTarihi={patient?.dogum_tarihi || null}
            pediatrikBaglam={pediatrikBaglamMi({ doktorBransi, hastaDogumIso: patient?.dogum_tarihi })}
            veliDili={veliDiliMi({ doktorBransi, hastaDogumIso: patient?.dogum_tarihi })}
            cocukHasta={cocukHastaMi(patient?.dogum_tarihi) || (pediatriAraci && !patient?.dogum_tarihi)}
          />
        )}
        {!loading && !error && pediatriUygun && activeTab === 'mchat' && <HastaMchat patientId={patientId} />}
        {!loading && !error && pediatriUygun && activeTab === 'gelisim' && (
          <>
            {/* NOTYA-FISILTI-ODAK-01: tarama kalem listesi (işitme/görme/ROP/dvit/demir — işaretle/sevk eylemiyle), fısıltı
                ?odak= ile tam geciken taramaya kaydırılıp vurgulanır. GİDR paneli (HastaGelisimTaramasi) altta kalır. */}
            <GelisimPaneli hastaId={patientId} odak={searchParams?.get('odak') || undefined} gomulu />
            <HastaGelisimTaramasi patientId={patientId} />
          </>
        )}
        {!loading && !error && pediatriUygun && prematurKapsamda && activeTab === 'prematur' && <PrematurPlanPaneli patientId={patientId} />}
        {/* Ayşe şeritte — ayrı sekme içeriği yok */}
        {/* BRANS-ALAN-SIZMASI: ?tab=dahiliye / ?tab=deri derin bağlantısı bölüm içeriğini branş kapısı olmadan açıyordu */}
        {!loading && !error && activeTab === 'dahiliye' && dahiliyeUygun && <DahiliyeHome patientId={patientId} />}
        {!loading && !error && activeTab === 'goz' && gozAraci && <GozHome patientId={patientId} />}
        {!loading && !error && activeTab === 'psikiyatri' && psikAraci && <PsikiyatriHome patientId={patientId} />}
        {!loading && !error && activeTab === 'kbb' && kbbAraci && <KbbHome patientId={patientId} />}
        {!loading && !error && activeTab === 'kardiyoloji' && kardioAraci && <KardioHome patientId={patientId} />}
        {!loading && !error && activeTab === 'gogus' && gogusAraci && <GogusHome patientId={patientId} />}
        {!loading && !error && activeTab === 'noroloji' && noroAraci && <NorolojiHome patientId={patientId} />}
        {!loading && !error && activeTab === 'uroloji' && uroAraci && <UrolojiHome patientId={patientId} />}
        {!loading && !error && activeTab === 'spor-hekimligi' && sporAraci && <SporHekimligiHome patientId={patientId} />}
        {!loading && !error && activeTab === 'ortopedi' && ortoAraci && <OrtopediHome patientId={patientId} />}
        {!loading && !error && activeTab === 'fizik-tedavi' && ftrAraci && <FtrHome patientId={patientId} />}
        {!loading && !error && activeTab === 'aile' && aileAraci && <AileHome patientId={patientId} />}
        {!loading && !error && activeTab === 'endokrinoloji' && endoAraci && <EndokrinolojiHome patientId={patientId} />}
        {!loading && !error && activeTab === 'romatoloji' && romaAraci && <RomatolojiHome patientId={patientId} />}
        {!loading && !error && activeTab === 'enfeksiyon' && enfAraci && <EnfeksiyonHome patientId={patientId} />}
        {!loading && !error && activeTab === 'gastroenteroloji' && gastroAraci && <GastroenterolojiHome patientId={patientId} />}
        {!loading && !error && activeTab === 'nefroloji' && nefAraci && <NefrolojiHome patientId={patientId} />}
        {!loading && !error && activeTab === 'onkoloji' && onkoAraci && <OnkolojiHome patientId={patientId} />}
        {!loading && !error && activeTab === 'gogus-cerrahisi' && gogusCerrahiAraci && <GogusCerrahiHome patientId={patientId} />}
        {!loading && !error && activeTab === 'genel-cerrahi' && gcAraci && <GenelCerrahiHome patientId={patientId} />}
        {!loading && !error && activeTab === 'plastik' && plastikAraci && <PlastikHome patientId={patientId} />}
        {!loading && !error && activeTab === 'beyin' && beyinAraci && <BeyinCerrahisiHome patientId={patientId} />}
        {!loading && !error && activeTab === 'cocuk-cerrahisi' && ccAraci && <CocukCerrahisiHome patientId={patientId} />}
        {!loading && !error && activeTab === 'anestezi' && anesteziAraci && <AnesteziHome patientId={patientId} />}
        {!loading && !error && activeTab === 'radyo' && radyoAraci && <RadyolojiHome patientId={patientId} />}
        {!loading && !error && activeTab === 'kalp-damar' && kdcAraci && <KalpDamarHome patientId={patientId} />}
        {!loading && !error && activeTab === 'acil' && acilAraci && <AcilTipHome patientId={patientId} />}
        {!loading && !error && activeTab === 'deri' && deriAraci && (
          <HastaDermatoloji patientId={patientId} cinsiyet={patient?.cinsiyet} dogumTarihi={patient?.dogum_tarihi} hastaAdi={patient?.ad_soyad} />
        )}
      </div>
    </div>
  );
}

/** ESNEK-MUAYENE-A: "El notu ekle" from the patient file — pages → a visit dated now → the note compiled from them. */
function ElNotuYakalaKapsayici(p: { patientId: string; onKapat: () => void; onHazir: (noteId: string) => void; onDerleniyor: () => void; onHata: (m: string) => void }) {
  const [baglam, setBaglam] = useState<typeof import('@/components/elNotu/trBaglam') | null>(null)
  useEffect(() => { void import('@/components/elNotu/trBaglam').then(setBaglam) }, [])
  if (!baglam) return null
  return (
    <ElNotuYakala metin={baglam.TR_METIN} getir={baglam.trGetir} api={baglam.TR_API} patientId={p.patientId} kanal="kamera" onKapat={p.onKapat}
      onTamam={async (s) => {
        if (!s.sessionId) { p.onKapat(); return }
        p.onDerleniyor()
        const r = await baglam.trGetir(`${baglam.TR_API}/derle`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sessionId: s.sessionId }) }).catch(() => null)
        const j = r ? await r.json().catch(() => ({})) : {}
        if (r && r.ok && j.noteId) p.onHazir(String(j.noteId)); else p.onHata(j.error || baglam.TR_METIN.hata.genel)
      }} />
  )
}
