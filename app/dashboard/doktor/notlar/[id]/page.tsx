'use client';
/**
 * NOTYA-NOT-01 — Muayene notu sayfası: tam not, düzenlenebilir, yeniden onaylanabilir.
 *
 * Kaan/Gökhan (2026-09-10): Muayene Geçmişi'nde bir vizite tıklayınca notun TAMAMI görünmeli,
 * orada yine düzeltilebilmeli ve yeniden onaylanabilmeli — sadece Yazdır/PDF değil.
 * Tek sayfa, İnceleme kartıyla aynı alanlar ve aynı onay ucu (/api/notes/[id]/approve):
 * düzenlemeler öğrenme loguna girer, ilaçlar dosya+portala işlenir (aynı ilaç aynı doz → tekrar açılmaz).
 *
 * Kaan (2026-09-18): Formda klinik yenileme (başvuru / vital / SOAP) olunca Ayşe notu yeniden
 * okur — ICD, reçete/ilaç, evde dikkat, hasta özeti pediatrideki gibi güncellenir.
 *
 * NOTYA-NOT-HIZ-03 (Kaan, 2026-09-27): Ayşe'nin önerisi (değerlendirme, reçete önerisi, evde dikkat, özet) not
 * kaydedildikten sonra gelir — yeni notta öneri boşsa sayfa notu kısa aralıkla yeniden okur ve boş alanları doldurur.
 * Onay beklemez; hekimin yazdığı alan ezilmez.
 */
import { useEffect, useRef, useState } from 'react';
import { TrTarihGirdisi } from '@/components/core/TrTarihGirdisi';
import { useParams, useRouter } from 'next/navigation';
import { ensureDoctorAccessToken } from '@/lib/doktor/clientAuth';
import { onaylananNotYolu, hastaDosyasiYolu } from '@/lib/doktor/onaySonrasiYol';
import GeriLink from '@/components/navigasyon/GeriLink';
import { notDuzenleGeriHref } from '@/lib/doktor/geriNavigasyon';
import type { BransKapsami } from '@/lib/specialties/kapsam';
import { istemciKapsami } from '@/lib/specialties/kapsamIstemci';
import { bransEtiketi } from '@/lib/doktor/bransAdlari';
import YasamsalBulgularFormu from '@/components/doktor/YasamsalBulgularFormu';
import AsiStokTarama from '@/components/doktor/AsiStokTarama';
import MbysBildirButonu from '@/components/doktor/MbysBildirButonu';
import DermNotGorselYakala from '@/specialties/dermatoloji/ui/DermNotGorselYakala';
import KbbNotGorselYakala from '@/specialties/kulak-burun-bogaz/ui/KbbNotGorselYakala';
import PlastikNotGorselYakala from '@/specialties/plastik-cerrahi/ui/PlastikNotGorselYakala';
import GozNotGorselYakala from '@/specialties/goz-hastaliklari/ui/GozNotGorselYakala';
import { satirBasiNumarala } from '@/lib/doktor/satirBasiNumarala';
import {
  NOT_YENIDEN_DEGERLENDIR_DEBOUNCE_MS,
  NOT_YENIDEN_DEGERLENDIR_ISTEK,
  yenidenDegerlendirDuzenlemeTemizle,
} from '@/lib/doktor/notYenidenDegerlendir';
import {
  CEK_BLOK_BASLIK,
  cekBlokDegistir,
  cekListeDogrula,
  cekListeDogrulamaMetni,
  cekNotMetni,
  type CekMadde,
} from '@/lib/doktor/muayeneCekListesi';
import { asilariMetindenTamamla, DOZ_HESAPLANDI_ETIKETI, NOT_ASI_AZAMI, notAsisiKartDurumu, notMetninAsiIpucuVarMi, type KartAsisi, type NotAsisi } from '@/lib/doktor/notAsilari';
import { metindenTetkikleriCikar, tetkikMetnine, tetkikMetniniCoz, type NotTetkik } from '@/lib/doktor/notTetkikler';
import { ilacKontroluGerekliMi, ilacKontrolSonucu, ilacListeleriAyniMi } from '@/lib/doktor/receteAktarim';
import IlacUyumKarti, { planaGoreIlacOnerisiOnbellekli, type IlacUyumDurumu } from '@/components/doktor/IlacUyumKarti';
import IlacSonlandirmaSatiri, { ilacSonlandirmaBilgisi, type IlacSonlandirmaBilgisi } from '@/components/doktor/IlacSonlandirmaSatiri';
import { CHROME_RENK } from '@/lib/doktor/chromeTheme'
import { NOT_KUTU, NOT_ETIKET, NotUstCubugu, NotBaslikKuyrugu, NotPil, NotSilDugmesi, NotAnaDugme, NotDuzeni, NotAlani, NotYazi, NotYanKutu } from '@/components/doktor/NotDuzenGorunumu'
import { motorAfisiTemizle } from '@/core/belgeler/yazar'
import SizinTarzinizChip from '@/components/doktor/SizinTarzinizChip'
import SonrakiAdim from '@/components/doktor/SonrakiAdim'
import YuklenenDosyalar from '@/components/doktor/YuklenenDosyalar'
import NotKaynaklariKarti from '@/components/elNotu/NotKaynaklariKarti'
import { TR_API, TR_METIN, trGetir } from '@/components/elNotu/trBaglam'
import OzerklikSeridi from '@/components/esnek/OzerklikSeridi'
import OneriListesi from '@/components/esnek/OneriListesi'
import { ESNEK_API, ESNEK_TR } from '@/components/esnek/trEsnek'
import MuayeneEkleri from '@/components/doktor/MuayeneEkleri'
import { bloklariAktar } from '@/core/belgeler/notaBlok'
import { useRutinPaket } from '@/lib/doktor/ogrenme/rutinIstemci'
import { kullanimEylem } from '@/lib/telemetri/kullanim'
import { oneriGeldiMi, oneriYoklamasiGerekli, oneriyiYokla } from '@/lib/doktor/oneriBekle';
import { doktorFetch } from '@/lib/doktor/oturumFetch'
import KaynakCipleri from '@/components/kaynaklar/KaynakCipleri'
import { tanilariCikar, icdKodsuzTanilar, icdKodlariBirlestir, icdTaniUyumsuzlugu } from '@/lib/doktor/icdTani'

interface IcdOner { code?: string; description?: string; description_tr?: string; is_primary?: boolean }
interface ReceteOner { etkenMadde?: string; ticariOrnek?: string; doz?: string; kullanim?: string; sure?: string; not?: string; sgkListesinde?: boolean }

interface NotVeri {
  not: {
    id: string
    createdAt: string
    approvedAt: string | null
    /** GORSEL-YAKALAMA-01: the muayene's visit unit (sessions.id) — the inline capture widget tags
     * a photo/PDF with THIS id, not the note's own id. */
    sessionId?: string | null
    /** NOTYA-PROTOKOL-NO-01: muayenenin protokol numarası — eski seanslarda null ("—" gösterilir). */
    protokolNo?: string | null
    /** NOTYA-RECETE-07: daha önce onaylanan Plan+İlaç imzası. */
    ilacUyumImza?: string | null
    /** NOTYA-ARSIV-01: muayenesi arşivde — hiçbir listede görünmez, yalnız doğrudan açılır. */
    arsivde?: boolean
    specialty: string
    basvuruYakinmasi: string
    subjektif: string
    objektif: string
    degerlendirme: string
    plan: string
    alarmBulgulari: string[]
    kritikBulgular?: string[]
    vitaller: Record<string, unknown> | null
    ilaclar: { ad: string; doz: string; kullanim: string; sure: string }[]
    /** NOTYA-ASI-NOT-01: bu muayenede uygulanan aşılar (onayda aşı kartına geçer) + kart (bu notun satırları hariç). */
    asilar?: NotAsisi[]
    /** NOTYA-TETKIK-NOT-01: istenen tetkikler (yazdırma + onayda elektronik kayıt). */
    tetkikler?: NotTetkik[]
    asiKart?: KartAsisi[]
    buyumePersentilleri?: { kilo?: string; boy?: string; basCevresi?: string; vki?: string; vkiSinif?: string } | null
    hastaOzeti: string
    icdKodlari: IcdOner[]
    receteOnerisi?: ReceteOner[]
    aiDegerlendirme?: string
    bransKapsami?: BransKapsami
    tani?: string
    /** NOTYA-CEK-DOGRULA-02: çek listesi girdileri — panel bunlardan ve formun GÜNCEL alanlarından hesaplanır. */
    cek?: { maddeler: CekMadde[]; oncekiIdler: string[]; isaretler: Record<string, boolean> } | null
    uygulananKurallar?: { slug: string; deger: string }[]
  }
  /** HASTA-KIMLIK-SERIDI-01: dogum/yas were always in the API response, just unread here — the
   * revizyon ekranı only showed ad + protokolNo, so which patient's file was open wasn't
   * visible without a separate lookup (Dr. Gökhan Mamur, 2026-10-26 live session). */
  hasta: { ad: string; dogum?: string | null; yas?: string | null; patientId: string | null }
  doktor: { ad: string }
  duzenlemeSayisi: number
}

const BOLUM = [
  ['subjektif', 'Anamnez — Şikayet · Şikayetin Hikayesi · Özgeçmiş · Soygeçmiş'],
  ['objektif', 'Fizik Muayene / Bulgular'],
  ['degerlendirme', 'Değerlendirme — Ön Tanı / Ayırıcı Tanı'],
  ['plan', 'Tedavi · Tetkik · Kontrol'],
] as const;

function ilacMetniniCoz(metin: string): { ad: string; doz: string; kullanim: string; sure: string }[] {
  return metin.split('\n').map((satir) => satir.trim()).filter(Boolean).map((satir) => {
    const p = satir.split(' — ').map((x) => x.trim())
    return { ad: p[0] || '', doz: p[1] || '', kullanim: p[2] || '', sure: p[3] || '' }
  }).filter((i) => i.ad)
}
/** Form satırı → gönderilecek aşı (boş ad atılır; doz boşsa null). */
function asiSatirlari(liste: NotAsisi[]): NotAsisi[] {
  return liste.filter((a) => a.asi_adi.trim()).map((a) => ({ ...a, asi_adi: a.asi_adi.trim() }))
}
function trTarih(iso: string | null): string { if (!iso) return ''; return new Date(iso).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }

const kutu = NOT_KUTU;
const etiket = NOT_ETIKET;
const EKSIK_SATIR = /^\s*-\s*(.+?):\s*[✗✕×]\s*eksik\s*$/;

export default function NotSayfasi() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [veri, setVeri] = useState<NotVeri | null>(null);
  const [hata, setHata] = useState('');
  const [basvuru, setBasvuru] = useState('');
  const [vital, setVital] = useState<Record<string, string>>({});
  const [taslak, setTaslak] = useState<Record<string, string>>({ subjektif: '', objektif: '', degerlendirme: '', plan: '' });
  const [alarm, setAlarm] = useState('');
  const [ozet, setOzet] = useState('');
  const [ilac, setIlac] = useState('');
  const [asilar, setAsilar] = useState<NotAsisi[]>([]);
  const [tetkik, setTetkik] = useState('');
  const [icd, setIcd] = useState<IcdOner[]>([]);
  // ICD-ILK-REVIZYON-01: ICD artık yalnız LLM yeniden-değerlendirmesinin yan ürünü değil — Tanı
  // bölümünde yazılı her tanı için katalogdan (icd10) deterministik kod atanır; bu yüzden güncel
  // ICD'yi senkron okuyacak bir ref ve "atanıyor" durumu var.
  const icdRef = useRef<IcdOner[]>([]);
  const icdDoldurRef = useRef(false);
  const [icdAtaniyor, setIcdAtaniyor] = useState(false);
  const [recete, setRecete] = useState<ReceteOner[]>([]);
  const [aiDeg, setAiDeg] = useState('');
  const [durum, setDurum] = useState<'bos' | 'kaydediyor' | 'kaydedildi' | 'hata'>('bos');
  const [degisti, setDegisti] = useState(false);
  const [aiDurum, setAiDurum] = useState<'bos' | 'bekliyor' | 'guncellendi' | 'hata'>('bos');
  const [uyum, setUyum] = useState<IlacUyumDurumu | null>(null);
  const [sonlandirma, setSonlandirma] = useState<IlacSonlandirmaBilgisi | null>(null);
  const rutinPaket = useRutinPaket();
  const [onaylandiSimdi, setOnaylandiSimdi] = useState(false);
  const atlaOtomatikRef = useRef(true);
  const aiBekliyorRef = useRef(false);
  // ICD-ILK-REVIZYON-01: bir yeniden-değerlendirme devam ederken gelen klinik düzenleme düşmesin —
  // in-flight çağrı bitince bir tur daha planlanır (eski kod aiBekliyorRef'te return ile değişikliği
  // sessizce atıyordu, bu yüzden ilk revizyonda tanı değişikliği hiç yeniden değerlendirilmiyordu).
  const yenidenBekliyorRef = useRef(false);
  // NOTYA-RECETE-06: aiYenidenOku closure'da güncel İlaçlar metni (setState gecikmesiz).
  const ilacRef = useRef('');
  // NOTYA-RECETE-05: not açıldığındaki Plan — Onayla'da 'Plan düzenlendi mi' karşılaştırması için.
  const ilkPlanRef = useRef<string | null>(null);
  // NOTYA-NOT-HIZ-03: öneri arka planda hazırlanıyor (yeni not, öneri alanları boş).
  const [oneriBekleniyor, setOneriBekleniyor] = useState(false);
  const ilkAiDegRef = useRef('');
  // NOTYA-ACCOUNTING-ENCOUNTER-01: "Faturala" yalnız Faturalama & Tahsilat modülü açıkken
  // gösterilir (docs/ARCH-NOTYA-ACCOUNTING.md §2.1 "Off -> no billing nav") — tek, hafif bir GET.
  const [faturalamaAcik, setFaturalamaAcik] = useState(false);

  useEffect(() => { ilacRef.current = ilac }, [ilac])
  useEffect(() => { icdRef.current = icd }, [icd])

  useEffect(() => {
    (async () => {
      try {
        const t = await ensureDoctorAccessToken();
        const r = await doktorFetch('/api/accounting/module', {});
        const j = await r.json();
        setFaturalamaAcik(!!(r.ok && j.data?.enabled));
      } catch { setFaturalamaAcik(false); }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const t = await ensureDoctorAccessToken();
        const r = await doktorFetch(`/api/notes/${params.id}`, {});
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || 'Not alınamadı');
        atlaOtomatikRef.current = true;
        setVeri(j);
        setBasvuru(j.not.basvuruYakinmasi || '');
        setVital(Object.fromEntries(Object.entries((j.not.vitaller || {}) as Record<string, unknown>).map(([k, v]) => [k, v == null ? '' : String(v)])));
        setTaslak({
          subjektif: satirBasiNumarala(j.not.subjektif || ''),
          objektif: satirBasiNumarala(motorAfisiTemizle(j.not.objektif || '')),
          degerlendirme: satirBasiNumarala(j.not.degerlendirme || ''),
          plan: satirBasiNumarala(j.not.plan || ''),
        });
        setAlarm((j.not.alarmBulgulari || []).join('\n'));
        setOzet(j.not.hastaOzeti || '');
        ilkPlanRef.current = satirBasiNumarala(j.not.plan || '');
        const ilacMetni = (j.not.ilaclar || []).map((il: { ad?: string; doz?: string; kullanim?: string; sure?: string }) => [il.ad, il.doz, il.kullanim, il.sure].filter(Boolean).join(' — ')).join('\n');
        ilacRef.current = ilacMetni;
        setIlac(ilacMetni);
        setAsilar(Array.isArray(j.not.asilar) ? j.not.asilar : []);
        {
          const liste = Array.isArray(j.not.tetkikler) && j.not.tetkikler.length
            ? (j.not.tetkikler as NotTetkik[])
            : metindenTetkikleriCikar(j.not.plan || '')
          setTetkik(tetkikMetnine(liste))
        }
        { const i0 = Array.isArray(j.not.icdKodlari) ? j.not.icdKodlari : []; icdRef.current = i0; setIcd(i0); }
        setRecete(Array.isArray(j.not.receteOnerisi) ? j.not.receteOnerisi : []);
        setAiDeg(String(j.not.aiDegerlendirme || ''));
        ilkAiDegRef.current = String(j.not.aiDegerlendirme || '');
        setOneriBekleniyor(oneriYoklamasiGerekli(j.not));
      } catch (e) { setHata(e instanceof Error ? e.message : 'Hata'); }
    })();
  }, [params.id]);

  // NOTYA-NOT-HIZ-03: öneri gelene kadar (en çok 90 sn) notu yeniden oku; gelince yalnız hâlâ boş / dokunulmamış alanları doldur.
  useEffect(() => {
    if (!oneriBekleniyor) return;
    let iptal = false;
    void (async () => {
      const gelen = await oneriyiYokla<NotVeri['not']>({
        getir: async () => {
          const t = await ensureDoctorAccessToken();
          const r = await doktorFetch(`/api/notes/${params.id}`, {});
          if (!r.ok) return null;
          return ((await r.json()) as NotVeri).not;
        },
        geldiMi: oneriGeldiMi,
        iptal: () => iptal,
      });
      if (iptal) return;
      if (gelen) {
        setAlarm((v) => (v.trim() ? v : (gelen.alarmBulgulari || []).join('\n')));
        setOzet((v) => (v.trim() ? v : gelen.hastaOzeti || ''));
        setRecete((v) => (v.length ? v : Array.isArray(gelen.receteOnerisi) ? gelen.receteOnerisi : []));
        setAiDeg((v) => (v === ilkAiDegRef.current ? String(gelen.aiDegerlendirme || '') : v));
      }
      setOneriBekleniyor(false);
    })();
    return () => { iptal = true; };
  }, [oneriBekleniyor, params.id]);

  // Revision (Kaan, 2026-10-21): documents can be uploaded days later; the auto flow writes its blocks to the saved note, and the
  // blocks are merged into the text being edited here (the doctor's unsaved edits stay; nothing is lost on the next save).
  const [ekSayac, setEkSayac] = useState(0);
  const ekBloklariniAl = async () => {
    try {
      const t = await ensureDoctorAccessToken();
      const r = await doktorFetch(`/api/notes/${params.id}`, {});
      if (!r.ok) return;
      const j = (await r.json()) as NotVeri;
      const sunucu = satirBasiNumarala(motorAfisiTemizle(j.not.objektif || ''));
      setTaslak((o) => ({ ...o, objektif: bloklariAktar(sunucu, o.objektif) }));
    } catch { /* the note is still saved on the server; reload shows it */ }
    setEkSayac((n) => n + 1);
  };

  const isaretle = <T,>(set: (v: T) => void) => (v: T) => { set(v); setDegisti(true); };

  // NOTYA-CEK-DOGRULA-02 (Gökhan, 2026-09-23): "Kalça muayenesi yapıldı" yazıp yeniden değerlendirince kalça listede
  // kalıyordu — panel not oluşturulurken yazılan metinden okunuyordu. Artık her düzenlemede formun GÜNCEL alanlarından
  // deterministik hesaplanır (LLM yok); kayıtta blok onay anında sunucuda aynı fonksiyonla yeniden yazılır.
  const cekSatirlari = () => {
    const c = veri?.not.cek;
    if (!c) return null;
    const metin = cekNotMetni({
      basvuruYakinmasi: basvuru, subjektif: taslak.subjektif, objektif: taslak.objektif, degerlendirme: taslak.degerlendirme,
      plan: taslak.plan, tani: veri?.not.tani, vitaller: vital, ilaclar: ilacMetniniCoz(ilac), asilar: asiSatirlari(asilar),
    });
    return cekListeDogrula(c.maddeler, { soap: metin, isaretler: c.isaretler, oncekiIdler: c.oncekiIdler });
  };
  const aiDegGuncel = () => {
    const s = cekSatirlari();
    return s ? cekBlokDegistir(aiDeg, cekListeDogrulamaMetni(s)) : aiDeg;
  };

  // ICD-ILK-REVIZYON-01 (spec §1, guardrail): Tanı (değerlendirme) bölümünde AÇIKÇA yazılı olup kodsuz
  // kalan her tanı için katalogdan (icd10 rotası) deterministik ICD atar. Yalnız değerlendirme metnini
  // okur — fizik muayene bulgusundan çıkarılmış olası tanı (örn. krepitan raller) ASLA kodlanmaz, öneri
  // kalır. LLM yeniden-değerlendirmesinden bağımsız çalışır (yarış koşulu ICD'yi engelleyemesin).
  const icdBosluklariDoldur = async (degMetni: string) => {
    if (icdDoldurRef.current || !veri) return;
    const taniler = tanilariCikar(degMetni);
    if (!taniler.length) return;
    const kodsuz = icdKodsuzTanilar(taniler, icdRef.current);
    if (!kodsuz.length) return;
    icdDoldurRef.current = true;
    setIcdAtaniyor(true);
    try {
      await ensureDoctorAccessToken();
      const yeniler: IcdOner[] = [];
      for (const tani of kodsuz.slice(0, 6)) {
        try {
          const r = await doktorFetch('/api/doktor/araclar/icd10', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: tani }),
          });
          if (!r.ok) continue;
          const d = await r.json();
          const top = Array.isArray(d.results) && d.results[0] ? d.results[0] : null;
          if (top && top.code) yeniler.push({ code: String(top.code), description: String(top.turkish || top.english || ''), description_tr: String(top.turkish || top.english || ''), is_primary: false });
        } catch { /* bu tanı atlanır — uyuşmazlık rozeti onu kodsuz gösterir */ }
      }
      if (yeniler.length) {
        setIcd((mevcut) => {
          const birlesik = icdKodlariBirlestir(mevcut, yeniler) as IcdOner[];
          if (birlesik.length && !birlesik.some((k) => k.is_primary)) birlesik[0] = { ...birlesik[0], is_primary: true };
          icdRef.current = birlesik;
          return birlesik;
        });
        setDegisti(true);
      }
    } finally {
      icdDoldurRef.current = false;
      setIcdAtaniyor(false);
    }
  };

  const aiYenidenOku = async () => {
    if (aiBekliyorRef.current || !veri) return;
    aiBekliyorRef.current = true;
    setAiDurum('bekliyor');
    const kontrolor = new AbortController();
    const zamanAsimi = setTimeout(() => kontrolor.abort(), 30000);
    try {
      const t = await ensureDoctorAccessToken();
      const r = await doktorFetch('/api/doktor/not-konsult', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: kontrolor.signal,
        body: JSON.stringify({
          noteId: params.id,
          taslak: {
            ...taslak,
            basvuruYakinmasi: basvuru,
            vitaller: vital,
            alarmBulgulari: alarm.split('\n').map((x) => x.replace(/^[•\-\*]\s*/, '').trim()).filter(Boolean),
            hastaOzeti: ozet,
            ilaclar: ilacMetniniCoz(ilac),
            asilar: asiSatirlari(asilar),
            icdKodlari: icd,
            receteOnerisi: recete,
            aiDegerlendirme: aiDeg,
          },
          mesajlar: [{ rol: 'doktor', icerik: NOT_YENIDEN_DEGERLENDIR_ISTEK }],
        }),
      });
      clearTimeout(zamanAsimi);
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Ayşe yanıt veremedi.');
      // NOTYA-NOT-HEKIM-01: yeniden değerlendir — İlaçlar / aşı / SOAP hekimindir; yalnız öneri alanları işlenir.
      const dz = yenidenDegerlendirDuzenlemeTemizle((d.duzenlemeler || {}) as Record<string, unknown>);
      atlaOtomatikRef.current = true;
      if (Array.isArray(dz.alarmBulgulari)) { setAlarm((dz.alarmBulgulari as unknown[]).map(String).join('\n')); setDegisti(true); }
      if (typeof dz.hastaOzeti === 'string') { setOzet(dz.hastaOzeti as string); setDegisti(true); }
      if (Array.isArray(dz.icdKodlari)) {
        const yeniIcd = (dz.icdKodlari as unknown[]).map((it) => {
          const o = it as Record<string, unknown>
          return { code: String(o.code || ''), description: String(o.description_tr || o.description || ''), description_tr: String(o.description_tr || o.description || ''), is_primary: !!o.is_primary }
        }).filter((k) => k.code);
        icdRef.current = yeniIcd;
        setIcd(yeniIcd);
        setDegisti(true);
      }
      if (Array.isArray(dz.receteOnerisi)) {
        setRecete((dz.receteOnerisi as unknown[]).map((it) => {
          const o = it as Record<string, unknown>
          return { ticariOrnek: String(o.ticariOrnek || ''), etkenMadde: String(o.etkenMadde || ''), doz: String(o.doz || ''), kullanim: String(o.kullanim || ''), sure: String(o.sure || ''), sgkListesinde: !!o.sgkListesinde, not: String(o.not || '') }
        }).filter((x) => x.ticariOrnek));
        setDegisti(true);
      }
      if (typeof dz.aiDegerlendirme === 'string' && (dz.aiDegerlendirme as string).trim()) {
        setAiDeg(dz.aiDegerlendirme as string);
        setDegisti(true);
      }
      // NOTYA-RECETE-06: hekim Plan'ı revize ettiyse İlaçlar (reçete kaynağı) Plan'dan dar çıkarımla
      // senkronlanır — genel yeniden-değerlendirme İlaçlar'ı AI ile ezmez (NOTYA-NOT-HEKIM-01);
      // yalnız Plan↔liste ayrışınca ILAC_UYUM yolu (önbellekli) yazar.
      const mevcutIlac = ilacMetniniCoz(ilacRef.current)
      const ilacKontrol = ilacKontroluGerekliMi(taslak.plan, ilkPlanRef.current, mevcutIlac, veri?.not.ilacUyumImza)
      if (ilacKontrol.gerekli) {
        const oneri = await planaGoreIlacOnerisiOnbellekli(t || '', params.id, taslak.plan, {
          ...taslak, basvuruYakinmasi: basvuru, vitaller: vital, hastaOzeti: ozet, ilaclar: mevcutIlac,
          asilar: asiSatirlari(asilar), icdKodlari: icd, receteOnerisi: recete, aiDegerlendirme: aiDeg,
        }).catch(() => null)
        if (oneri && ilacKontrolSonucu(ilacKontrol.tutarsiz, mevcutIlac, oneri) === 'oneri' && !ilacListeleriAyniMi(mevcutIlac, oneri)) {
          const metin = oneri.map((i) => [i.ad, i.doz, i.kullanim, i.sure].filter(Boolean).join(' — ')).join('\n')
          ilacRef.current = metin
          setIlac(metin)
          setDegisti(true)
        }
      }
      // ICD-ILK-REVIZYON-01 (acceptance B): "Yeniden Değerlendir" GÜNCEL veriye göre eksik kodları da
      // doldurur — LLM yeni tanıyı ICD listesine koymasa bile katalogdan deterministik atanır.
      await icdBosluklariDoldur(taslak.degerlendirme);
      setAiDurum('guncellendi');
      setTimeout(() => setAiDurum((s) => (s === 'guncellendi' ? 'bos' : s)), 2500);
    } catch {
      clearTimeout(zamanAsimi);
      setAiDurum('hata');
      setTimeout(() => setAiDurum((s) => (s === 'hata' ? 'bos' : s)), 3500);
    } finally {
      aiBekliyorRef.current = false;
      // ICD-ILK-REVIZYON-01: devam eden çağrı sırasında gelen klinik değişiklik varsa bir tur daha.
      if (yenidenBekliyorRef.current) { yenidenBekliyorRef.current = false; setTimeout(() => { void aiYenidenOku(); }, 50); }
    }
  };

  // NOTYA-ASI-NOT-05: hekim objektif/plan'da "uygulandı/yaptım" yazdıysa asilar listesini metinden doldur.
  // AI yeniden-değerlendirme asilar'ı yazmaz (NOTYA-NOT-HEKIM-01); bu yol deterministik çıkarım.
  useEffect(() => {
    if (!veri) return
    const gun = new Date(veri.not.createdAt).toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' })
    setAsilar((prev) => {
      const sonraki = asilariMetindenTamamla(prev, [taslak.objektif, taslak.plan]).map((a) => ({
        ...a,
        uygulama_tarihi: a.uygulama_tarihi || gun,
      }))
      return JSON.stringify(sonraki) === JSON.stringify(prev) ? prev : sonraki
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taslak.objektif, taslak.plan, veri?.not.id, veri?.not.createdAt])

  // Metinden aşı doldurulunca kaydedilmemiş değişiklik bayrağı (setState updater içinde setDegisti yok).
  const asilarImzaRef = useRef('')
  useEffect(() => {
    const imza = JSON.stringify(asiSatirlari(asilar))
    if (!veri) { asilarImzaRef.current = imza; return }
    if (asilarImzaRef.current && asilarImzaRef.current !== imza) setDegisti(true)
    asilarImzaRef.current = imza
  }, [asilar, veri])

  useEffect(() => {
    if (!veri) return;
    if (atlaOtomatikRef.current) {
      atlaOtomatikRef.current = false;
      return;
    }
    if (aiBekliyorRef.current) { yenidenBekliyorRef.current = true; return; }
    const t = setTimeout(() => { void aiYenidenOku(); }, NOT_YENIDEN_DEGERLENDIR_DEBOUNCE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [basvuru, vital, taslak.subjektif, taslak.objektif, taslak.degerlendirme, taslak.plan, veri?.not.id]);

  // ICD-ILK-REVIZYON-01 (acceptance A): Tanı bölümü değişince, LLM yolundan BAĞIMSIZ olarak, kodsuz
  // kalan tanılara katalogdan ICD atanır — ilk revizyonda eklenen tanı (örn. Pnömoni) onay öncesi
  // aynı oturumda kodunu alır. Kodsuz tanı yoksa ağ çağrısı yapılmaz.
  useEffect(() => {
    if (!veri || veri.not.arsivde) return;
    const t = setTimeout(() => { void icdBosluklariDoldur(taslak.degerlendirme); }, NOT_YENIDEN_DEGERLENDIR_DEBOUNCE_MS + 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taslak.degerlendirme, veri?.not.id]);

  // NOTYA-RECETE-05: Plan düzenlenince Ayşe İlaçlar listesini arka planda önceden okur (önbellekli),
  // böylece Onayla'da hekim çoğunlukla hiç beklemez.
  useEffect(() => {
    if (!veri || ilkPlanRef.current === null) return;
    const plan = taslak.plan.trim();
    if (!plan || plan === ilkPlanRef.current.trim()) return;
    const zamanlayici = setTimeout(() => {
      void (async () => {
        try {
          const tok = (await ensureDoctorAccessToken()) || '';
          await planaGoreIlacOnerisiOnbellekli(tok, params.id, taslak.plan, {
            ...taslak, basvuruYakinmasi: basvuru, vitaller: vital, hastaOzeti: ozet, ilaclar: ilacMetniniCoz(ilac),
            asilar: asiSatirlari(asilar), icdKodlari: icd, receteOnerisi: recete, aiDegerlendirme: aiDeg,
          });
        } catch { /* Onayla'da yeniden denenir */ }
      })();
    }, 2500);
    return () => clearTimeout(zamanlayici);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taslak.plan, veri?.not.id]);

  /** ilacOnayli: İlaç uyum kartından gelen (hekimin seçtiği) İlaçlar metni — varsa kontroller atlanır. */
  /** NOTYA-NOT-SIL-01: yalnız onay bekleyen (taslak) not silinebilir; onaylı not tıbbi kayıttır. */
  const notuSil = async () => {
    if (!window.confirm('Bu taslak not silinsin mi? Bu işlem geri alınamaz.')) return;
    try {
      const t = await ensureDoctorAccessToken();
      const r = await doktorFetch(`/api/notes/${params.id}`, { method: 'DELETE' });
      if (!r.ok) { const j = await r.json().catch(() => null); window.alert(j?.error || 'Not silinemedi.'); return; }
      router.push(hasta.patientId ? hastaDosyasiYolu(hasta.patientId, 'muayene') : '/dashboard/doktor');
    } catch { window.alert('Not silinemedi.'); }
  };

  const kaydetVeOnayla = async (ilacOnayli?: string) => {
    if (ilacOnayli === undefined) {
      // NOTYA-ASI-NOT-04: boş yapılı aşı listesi + metinde aşı uygulandı ipucu → onaydan önce hatırlat.
      // Blok değil — hekim gerekçesini bilir, son karar her zaman onun.
      if (asilar.length === 0 && notMetninAsiIpucuVarMi([taslak.subjektif, taslak.objektif, taslak.degerlendirme, taslak.plan])) {
        const devam = window.confirm('Notunuzda bu muayenede bir aşı uygulandığına dair bir ifade var gibi görünüyor, ama “Bu muayenede uygulanan aşılar” listesi boş — bu liste boş kaldığı sürece aşı kartına hiçbir şey işlenmez. Yine de onaylamak istiyor musunuz?')
        if (!devam) return
      }
      // NOTYA-RECETE-04 (Kaan, 2026-09-25): Plan metni ile İlaçlar listesi (reçeteye/dosyaya giden TEK kaynak)
      // ayrışmışsa Ayşe Plan'dan listeyi çıkarır, hekim kartta seçer. Listeler aynı çıkarsa kart açılmaz.
      const mevcut = ilacMetniniCoz(ilac)
      const kontrol = ilacKontroluGerekliMi(taslak.plan, ilkPlanRef.current, mevcut, veri?.not.ilacUyumImza)
      if (kontrol.gerekli) {
        setUyum({ tur: 'kontrol' })
        const oneri = await planaGoreIlacOnerisiOnbellekli((await ensureDoctorAccessToken()) || '', params.id, taslak.plan, {
          ...taslak, basvuruYakinmasi: basvuru, vitaller: vital, hastaOzeti: ozet, ilaclar: mevcut,
          asilar: asiSatirlari(asilar), icdKodlari: icd, receteOnerisi: recete, aiDegerlendirme: aiDeg,
        }).catch(() => null)
        const sonuc = ilacKontrolSonucu(kontrol.tutarsiz, mevcut, oneri)
        if (sonuc === 'uyari') { setUyum({ tur: 'uyari', mevcut }); return }
        if (sonuc === 'oneri' && oneri) { setUyum({ tur: 'oneri', mevcut, oneri }); return }
        setUyum(null)
      }
    }
    const ilacMetni = ilacOnayli ?? ilac
    if (ilacOnayli !== undefined) { setIlac(ilacOnayli); setUyum(null) }
    setDurum('kaydediyor');
    try {
      const t = await ensureDoctorAccessToken();
      const r = await doktorFetch(`/api/notes/${params.id}/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          duzenlemeler: {
            ...taslak,
            basvuruYakinmasi: basvuru,
            vitaller: vital,
            alarmBulgulari: alarm.split('\n').map((x) => x.replace(/^[•\-\*]\s*/, '').trim()).filter(Boolean),
            hastaOzeti: ozet,
            ilaclar: ilacMetniniCoz(ilacMetni),
            asilar: asiSatirlari(asilar),
            tetkikler: tetkikMetniniCoz(tetkik),
            icdKodlari: icd,
            receteOnerisi: recete,
            aiDegerlendirme: aiDegGuncel(),
          },
        }) });
      const j = await r.json();
      if (!r.ok || j.success === false) throw new Error(j.error || 'Onaylanamadı');
      const catisma = (j.asiAktarim?.catisma || []) as { mesaj: string }[];
      if (catisma.length) alert(`Not onaylandı. Şu aşı${catisma.length > 1 ? 'lar' : ''} aşı kartına yazılmadı:\n${catisma.map((c) => `• ${c.mesaj}`).join('\n')}\nDoz numarasını düzeltip yeniden onaylayabilirsiniz.`);
      // NOTYA-AKTARIM-HATA-01 (Kaan, 2026-09-24): aşı/reçete aktarımı (sistem hatası —
      // çakışma değil) sessizce yutuluyordu; not onaylanıyor ama hasta dosyasına/karta
      // hiçbir şey yazılmıyordu ve hekimin bunu fark etmesinin hiçbir yolu yoktu.
      const aktarimHatalari = [j.asiAktarim?.hata, j.receteAktarim?.hata, j.tetkikAktarim?.hata].filter(Boolean) as string[];
      if (aktarimHatalari.length) alert(`Not onaylandı, ama aşağıdaki aktarım(lar) başarısız oldu — hasta dosyasına/aşı kartına/reçeteye/tetkike yansımamış olabilir:\n${aktarimHatalari.map((h) => `• ${h}`).join('\n')}\nLütfen notu tekrar açıp yeniden onaylayın; sorun devam ederse destek ekibine bildirin.`);
      setDurum('kaydedildi'); setDegisti(false);
      setOnaylandiSimdi(true);
      kullanimEylem('not_onayla', `/dashboard/doktor/notlar/${params.id}`);
      // NOTYA-RECETE-07: istemci imzayı da günceller — aynı oturumda yeniden onayda kart açılmaz.
      const { ilacUyumImzasi } = await import('@/lib/doktor/receteAktarim')
      const yeniImza = ilacUyumImzasi(taslak.plan, ilacMetniniCoz(ilacMetni))
      setVeri((v) => v ? { ...v, not: { ...v.not, approvedAt: new Date().toISOString(), ilacUyumImza: yeniImza } } : v);
      // NOTYA-ILAC-SONLANDIR-01: not bir ilacı kestiyse sayfa hemen geçmez — hekim satırı (ve Geri al'ı) görür, Devam ile geçer.
      const sonlanan = ilacSonlandirmaBilgisi(params.id, j);
      if (sonlanan) setSonlandirma(sonlanan);
      else setTimeout(() => router.push(onaylananNotYolu(params.id)), 700);
    } catch (e) { setDurum('hata'); alert(e instanceof Error ? e.message : 'Onaylanamadı'); setTimeout(() => setDurum('bos'), 2500); }
  };

  if (hata) return <div style={{ padding: 40, color: CHROME_RENK.ink, fontFamily: 'system-ui' }}>{hata}</div>;
  if (!veri) return <div style={{ padding: 40, color: CHROME_RENK.muted, fontFamily: 'system-ui' }}>Not yükleniyor…</div>;
  const { not, hasta } = veri;
  const onayli = !!not.approvedAt;
  const kapsam = istemciKapsami(not.bransKapsami);
  const cekCanli = cekSatirlari();
  const aiDegGorunen = aiDegGuncel();
  // ICD-ILK-REVIZYON-01: Tanı bölümünde yazılı olup hâlâ kodsuz olan tanılar (uyuşmazlık rozeti).
  const kodsuzTaniListesi = icdTaniUyumsuzlugu(taslak.degerlendirme, icd).kodsuzTanilar;
  const cekVar = !!cekCanli || aiDeg.includes(CEK_BLOK_BASLIK);
  // Girdiler gelmediyse (eski yanıt / hata) kayıtlı bloktan okunur.
  const eksikler = cekCanli
    ? cekCanli.filter((s) => s.durum === 'eksik').map((s) => s.etiket)
    : aiDeg.split('\n').map((s) => s.match(EKSIK_SATIR)?.[1]?.trim()).filter((x): x is string => !!x);
  const oncekiler = (cekCanli || []).filter((s) => s.durum === 'onceki').map((s) => s.etiket);

  return (
    <div style={{ minHeight: '100vh', background: 'transparent', color: CHROME_RENK.ink, fontFamily: 'system-ui', paddingRight: 'var(--yd-sag, 0px)', transition: 'padding-right .15s ease' }}>
      {uyum ? (
        <IlacUyumKarti durum={uyum} onGuncelleOnayla={(m) => { void kaydetVeOnayla(m) }} onMevcutlaOnayla={() => { void kaydetVeOnayla(ilac) }} onVazgec={() => setUyum(null)} />
      ) : null}
      {sonlandirma ? <IlacSonlandirmaSatiri bilgi={sonlandirma} devamHref={onaylananNotYolu(params.id)} /> : null}
      <NotUstCubugu
        geri={<GeriLink href={notDuzenleGeriHref(hasta.patientId)}>{hasta.patientId ? '← Muayene Geçmişi' : '← Hastalar'}</GeriLink>}
        baslik={<>{hasta.ad} <NotBaslikKuyrugu>· {bransEtiketi(not.specialty)} · {trTarih(not.createdAt)} · Doğum: {hasta.dogum || '—'}{hasta.yas ? ` (${hasta.yas})` : ''} · Protokol No: {not.protokolNo || '—'}</NotBaslikKuyrugu></>}
        onayli={onayli}
        rozet={onayli ? `Onaylı — ${trTarih(not.approvedAt)}` : 'Onay bekliyor'}
        ek={<>
          {not.uygulananKurallar && not.uygulananKurallar.length > 0 ? <SizinTarzinizChip kurallar={not.uygulananKurallar} /> : null}
          {onaylandiSimdi ? <SonrakiAdim sonEylem="not_onayla" paket={rutinPaket} noteId={params.id} /> : null}
        </>}
        durum={<>
          {degisti ? ' · kaydedilmemiş değişiklik var' : ''}
          {aiDurum === 'bekliyor' ? ' · Ayşe notu yeniden okuyor…' : ''}
          {aiDurum === 'guncellendi' ? ' · öneriler güncellendi' : ''}
          {aiDurum === 'hata' ? ' · AI öneri güncellemesi başarısız' : ''}
        </>}
        eylemler={<>
          <NotPil ton="ink" href={`/dashboard/doktor/notlar/${not.id}/yazdir`}>🖨️ Yazdır / PDF</NotPil>
          <NotPil href={`/dashboard/doktor/notlar/${not.id}/recete`}>🧾 Reçete</NotPil>
          <NotPil href={`/dashboard/doktor/notlar/${not.id}/tetkikler`}>🧪 Tetkikler</NotPil>
          {/* MBYS-BILDIR-01: one-click report of an approved muayene, behind a mandatory confirmation dialog. */}
          <MbysBildirButonu notId={not.id} onayli={onayli && !degisti} />
          {onayli && faturalamaAcik && (
            // NOTYA-ACCOUNTING-ENCOUNTER-01: muayene bitince doğal son adım — "Faturala", bu
            // muayeneyi (not.sessionId) ve o anki aşı listesini taslak faturaya taşır. Her branşta
            // aynı (base/universal — bu sayfa tüm ~30 branşın paylaştığı tek notlar sayfası).
            <NotPil
              onClick={() => {
                const asiParam = encodeURIComponent(asilar.map((a) => a.asi_adi).filter(Boolean).join('|'));
                const sessionParam = not.sessionId ? `&session=${encodeURIComponent(not.sessionId)}` : '';
                router.push(`/dashboard/doktor/notlar/${not.id}/faturala?asi=${asiParam}${sessionParam}`);
              }}
            >
              🧾 Faturala
            </NotPil>
          )}
          {!onayli && (
            <NotSilDugmesi onClick={() => { void notuSil() }} disabled={durum === 'kaydediyor'}>Sil</NotSilDugmesi>
          )}
          <NotAnaDugme onClick={() => { void kaydetVeOnayla() }} disabled={durum === 'kaydediyor'} soluk={aiDurum === 'bekliyor'}>
            {durum === 'kaydediyor' ? 'Kaydediliyor…' : durum === 'kaydedildi' ? '✓ Onaylandı' : onayli ? 'Kaydet ve yeniden onayla' : 'Onayla'}
          </NotAnaDugme>
        </>}
      />

      {/* ESNEK-MUAYENE-B3: field-level autonomy ladder (green / yellow / auto-accepted; protected items always yellow) — CORE, every branş */}
      {!onayli && !not.arsivde && (
        <div style={{ margin: '0 16px' }}><OzerklikSeridi metin={ESNEK_TR} getir={trGetir} api={ESNEK_API} noteId={not.id} /></div>
      )}

      {not.arsivde && (
        <div role="status" style={{ margin: '12px 16px 0', padding: '10px 14px', borderRadius: 10, background: 'rgba(139,125,112,0.12)', border: '1px solid rgba(139,125,112,0.35)', color: '#6d6055', fontSize: 13 }}>
          <b>Arşivde</b> — bu muayene arşivlendi; panoda, listelerde, aramada ve hasta portalında görünmez. Geri almak için Muayene Geçmişi › Arşivlenenler › <b>Arşivden çıkar</b>.
        </div>
      )}

      {/* GORSEL-YAKALAMA-01 — brans-alan-sizmasi: dermatoloji-only capture block, gated on the SAME
          server-computed kapsam.brans every other specialty gate in this file reads (never a local
          specialty/text guess). Absent for every other branş — see
          specialties/dermatoloji/tests/gorsel-yakalama-not-kapisi.test.ts. */}
      {kapsam.brans === 'dermatoloji' && hasta.patientId && (
        <div style={{ margin: '12px 16px 0' }}>
          <DermNotGorselYakala patientId={hasta.patientId} visitId={not.sessionId ?? null} />
        </div>
      )}
      {/* GORSEL-YAKALAMA-02/03/04 — same brans-alan-sizmasi pattern as derm above: each block gated
          on its OWN kapsam.brans value, mutually exclusive with the others. */}
      {kapsam.brans === 'kulak-burun-bogaz' && hasta.patientId && (
        <div style={{ margin: '12px 16px 0' }}>
          <KbbNotGorselYakala patientId={hasta.patientId} visitId={not.sessionId ?? null} />
        </div>
      )}
      {kapsam.brans === 'plastik-cerrahi' && hasta.patientId && (
        <div style={{ margin: '12px 16px 0' }}>
          <PlastikNotGorselYakala patientId={hasta.patientId} visitId={not.sessionId ?? null} />
        </div>
      )}
      {kapsam.brans === 'goz-hastaliklari' && hasta.patientId && (
        <div style={{ margin: '12px 16px 0' }}>
          <GozNotGorselYakala patientId={hasta.patientId} visitId={not.sessionId ?? null} />
        </div>
      )}

      {/* ESNEK-MUAYENE-A: hand-note sources, Doğrula with crops, conflicts, proposed file updates, provenance (nothing for a transcript-only note). */}
      {!onayli ? <NotKaynaklariKarti metin={TR_METIN} getir={trGetir} api={TR_API} noteId={params.id} onDegisti={() => { if (!degisti) window.location.reload() }} /> : null}
      <NotDuzeni yan={cekVar ? (
        <NotYanKutu baslik={eksikler.length ? `Eksik kalanlar (${eksikler.length})` : 'Çek listesi tamam'} alt="Çek listesi · notu düzenledikçe güncellenir · karar desteği, hekim değerlendirir">
          {eksikler.length ? (
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 6 }}>
              {eksikler.map((e, i) => (
                <li key={i} style={{ fontSize: 13, color: CHROME_RENK.ink, lineHeight: 1.4, display: 'flex', gap: 6 }}>
                  <span style={{ color: '#A4453C', fontWeight: 800 }}>✗</span><span>{e}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div style={{ fontSize: 13, color: '#2E6E4E' }}>Boş madde kalmadı.</div>
          )}
          {oncekiler.length ? (
            <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid rgba(58,44,34,0.1)' }}>
              <div style={{ fontSize: 11, color: CHROME_RENK.muted, marginBottom: 4 }}>✓ önceki kayıtta var</div>
              <div style={{ fontSize: 12, color: CHROME_RENK.muted, lineHeight: 1.5 }}>{oncekiler.join(' · ')}</div>
            </div>
          ) : null}
        </NotYanKutu>
      ) : undefined}>
        <NotAlani etiket="Başvuru Yakınması">
          <input value={basvuru} onChange={(e) => isaretle(setBasvuru)(e.target.value)} style={{ ...kutu, fontStyle: 'italic' }} />
        </NotAlani>
        <div>
          <div style={etiket}>Yaşamsal Bulgular</div>
          <YasamsalBulgularFormu
            olcumler={kapsam.olcumler}
            degerler={vital}
            onDegis={(k, v) => isaretle((x: string) => setVital({ ...vital, [k]: x }))(v)}
            persentiller={veri.not.buyumePersentilleri}
            girdiStili={{ ...kutu, width: 76, padding: '6px 8px' }}
            persentilRengi={CHROME_RENK.pine}
            eriskinVkiGoster={!kapsam.pediatrik && !kapsam.veliDili}
          />
        </div>
        {BOLUM.map(([k, ad]) => (
          <NotAlani key={k} etiket={ad}>
            <NotYazi value={taslak[k]} onChange={(e) => isaretle((v: string) => setTaslak({ ...taslak, [k]: v }))(e.target.value)} rows={Math.max(4, Math.min(18, Math.ceil((taslak[k] || '').length / 95)))} />
          </NotAlani>
        ))}
        <div>
          <div style={{ ...etiket, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span>ICD-10 <span style={{ fontWeight: 400, color: CHROME_RENK.muted }}>(onayınıza tabi)</span></span>
            <button type="button" disabled={aiDurum === 'bekliyor'} onClick={() => { void aiYenidenOku(); }} style={{ background: 'transparent', border: '1px solid rgba(180,131,47,0.4)', color: '#B4832F', borderRadius: 999, padding: '2px 10px', fontSize: 11, cursor: aiDurum === 'bekliyor' ? 'default' : 'pointer', opacity: aiDurum === 'bekliyor' ? 0.5 : 1 }}>🔄 Notu AI ile yeniden değerlendir</button>
          </div>
          {icd.length > 0 ? (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{icd.map((c, i) => <span key={i} style={{ fontSize: 12, background: '#F6F0E4', border: '1px solid rgba(58,44,34,0.14)', borderRadius: 999, padding: '3px 10px' }}>{c.code}{(c.description_tr || c.description) ? ` — ${c.description_tr || c.description}` : ''}</span>)}</div>
          ) : (
            <div style={{ fontSize: 12, color: CHROME_RENK.muted }}>Henüz ICD önerisi yok — notu düzenleyince Ayşe günceller.</div>
          )}
          {/* ICD-ILK-REVIZYON-01 (acceptance C): Tanı bölümünde yazılı olup kod atanmamış tanılar onay
              öncesi hekime gösterilir — hangi tanının kodsuz kaldığı belli olur. */}
          {icdAtaniyor ? (
            <div style={{ fontSize: 11.5, color: '#B4832F', marginTop: 4 }}>ICD kodu atanıyor…</div>
          ) : null}
          {!onayli && kodsuzTaniListesi.length > 0 ? (
            <div role="alert" style={{ marginTop: 6, fontSize: 12, color: '#A4453C', background: 'rgba(164,69,60,0.07)', border: '1px solid rgba(164,69,60,0.3)', borderRadius: 8, padding: '7px 10px' }}>
              <b>Kod atanmamış tanı:</b> {kodsuzTaniListesi.join(' · ')} — “🔄 Notu AI ile yeniden değerlendir” ile kod atayabilir ya da ICD'yi elle ekleyebilirsiniz.
            </div>
          ) : null}
        </div>
        {oneriBekleniyor ? (
          <div role="status" style={{ fontSize: 12.5, color: '#B4832F', background: 'rgba(180,131,47,0.08)', border: '1px dashed rgba(180,131,47,0.35)', borderRadius: 8, padding: '8px 12px' }}>
            Ayşe'nin önerisi hazırlanıyor… <span style={{ color: CHROME_RENK.muted }}>(notu beklemeden onaylayabilirsiniz)</span>
          </div>
        ) : null}
        {aiDegGorunen.trim() ? (
          <div>
            <div style={etiket}>Klinik değerlendirme (AI · hastaya görünmez)</div>
            {/* ESNEK-MUAYENE-B5: the doctor's suggestion profile (quiet always-rejected types, emphasise accepted; safety never quieted) */}
            <div style={{ ...kutu, color: CHROME_RENK.ink }}>
              <OneriListesi metin={ESNEK_TR} getir={trGetir} api={ESNEK_API} aiDegerlendirme={aiDegGorunen} varsayilan={<div style={{ whiteSpace: 'pre-wrap' }}>{aiDegGorunen}</div>} />
              {/* TR-PROTOKOL-KUTUPHANESI: official source chips for the documents the suggestion names. */}
              <KaynakCipleri metin={aiDegGorunen} />
            </div>
          </div>
        ) : null}
        <div>
          <div style={etiket}>İlaçlar <span style={{ fontWeight: 400, color: CHROME_RENK.muted }}>(her satır bir ilaç: Ad — doz — kullanım — süre)</span></div>
          <textarea value={ilac} onChange={(e) => isaretle(setIlac)(e.target.value)} rows={Math.max(2, ilac.split('\n').length)} placeholder="Örn. D vitamini — 600 ünite/gün — Günde 1 kez oral — Devam" style={kutu} />
        </div>
        <div>
          <div style={{ ...etiket, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span>Tetkikler <span style={{ fontWeight: 400, color: CHROME_RENK.muted }}>(her satır bir istem · onayda elektronik kayda · üstteki Tetkikler ile yazdırılır)</span></span>
            <button
              type="button"
              onClick={() => {
                const cikan = metindenTetkikleriCikar(taslak.plan)
                if (!cikan.length) { window.alert('Plandan tetkik çıkarılamadı — satırları elle yazabilirsiniz.'); return }
                isaretle(setTetkik)(tetkikMetnine(cikan))
              }}
              style={{ background: 'transparent', border: '1px solid rgba(47,67,52,0.35)', color: CHROME_RENK.pine, borderRadius: 999, padding: '2px 10px', fontSize: 11, cursor: 'pointer' }}
            >
              Plandan doldur
            </button>
          </div>
          <textarea
            value={tetkik}
            onChange={(e) => isaretle(setTetkik)(e.target.value)}
            rows={Math.max(2, tetkik.split('\n').filter(Boolean).length || 2)}
            placeholder="Örn. Tam kan sayımı (Hemogram)&#10;Demir&#10;Ferritin&#10;25-OH Vitamin D&#10;Tam idrar tetkiki (TİT)"
            style={kutu}
          />
        </div>
        <div>
          <AsiStokTarama patientId={veri.hasta.patientId} sessionId={veri.not.sessionId ?? null} />
          <div style={etiket}>Bu muayenede uygulanan aşılar <span style={{ fontWeight: 400, color: CHROME_RENK.muted }}>(onayda aşı kartına işlenir · planlanan aşılar burada değil, planda kalır)</span></div>
          {asilar.length === 0 ? (
            <div style={{ fontSize: 12, color: CHROME_RENK.muted, marginBottom: 6 }}>Bu muayenede uygulanan aşı yok.</div>
          ) : (
            <div style={{ display: 'grid', gap: 8, marginBottom: 6 }}>
              {asilar.map((a, i) => {
                const guncelle = (p: Partial<NotAsisi>) => isaretle(setAsilar)(asilar.map((x, j) => (j === i ? { ...x, ...p } : x)));
                const kartDurumu = a.asi_adi.trim() ? notAsisiKartDurumu(a, veri.not.asiKart || []) : null;
                return (
                  <div key={i} style={{ border: '1px solid rgba(58,44,34,0.14)', borderRadius: 8, padding: 8 }}>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                      <input aria-label="Aşı" value={a.asi_adi} onChange={(e) => guncelle({ asi_adi: e.target.value })} placeholder="Aşı (örn. Hepatit B)" style={{ ...kutu, flex: '2 1 180px', width: 'auto', padding: '6px 8px' }} />
                      <input aria-label="Doz" type="number" min={1} max={12} value={a.doz_no ?? ''} onChange={(e) => guncelle({ doz_no: e.target.value ? Number(e.target.value) : null, doz_hesaplandi: false })} placeholder="Doz" style={{ ...kutu, width: 70, padding: '6px 8px', ...(a.doz_hesaplandi ? { borderColor: '#B4832F', background: 'rgba(180,131,47,0.12)' } : {}) }} />
                      <TrTarihGirdisi ariaLabel="Tarih" value={a.uygulama_tarihi || ''} onChange={(iso) => guncelle({ uygulama_tarihi: iso || null })} style={{ ...kutu, width: 150, padding: '6px 8px' }} />
                      <input aria-label="Lot" value={a.lot_no || ''} onChange={(e) => guncelle({ lot_no: e.target.value || null })} placeholder="Lot (ops.)" style={{ ...kutu, width: 110, padding: '6px 8px' }} />
                      <input aria-label="Uygulama yeri" value={a.uygulama_yeri || ''} onChange={(e) => guncelle({ uygulama_yeri: e.target.value || null })} placeholder="Yer (ops.)" style={{ ...kutu, width: 130, padding: '6px 8px' }} />
                      <button type="button" onClick={() => isaretle(setAsilar)(asilar.filter((_, j) => j !== i))} aria-label="Aşıyı kaldır" style={{ background: 'transparent', border: '1px solid rgba(180,60,40,0.4)', color: '#A4453C', borderRadius: 8, padding: '5px 10px', fontSize: 12, cursor: 'pointer' }}>Kaldır</button>
                    </div>
                    {a.doz_hesaplandi ? <div style={{ fontSize: 12, color: '#B4832F', marginTop: 4 }}>Doz: {DOZ_HESAPLANDI_ETIKETI}</div> : null}
                    {kartDurumu?.tur === 'kartta_var' ? <div style={{ fontSize: 12, color: CHROME_RENK.muted, marginTop: 4 }}>Bu aşı aynı tarihle aşı kartında zaten var — ikinci kayıt açılmaz.</div> : null}
                    {kartDurumu?.tur === 'catisma' ? <div role="alert" style={{ fontSize: 12, color: '#B4832F', marginTop: 4 }}>⚠ {kartDurumu.mesaj}. Doz numarasını değiştirene kadar bu satır aşı kartına yazılmaz.</div> : null}
                  </div>
                );
              })}
            </div>
          )}
          {asilar.length < NOT_ASI_AZAMI ? (
            <button type="button" onClick={() => isaretle(setAsilar)([...asilar, { asi_adi: '', doz_no: null, uygulama_tarihi: new Date(not.createdAt).toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' }) }])} style={{ background: 'transparent', border: '1px solid rgba(47,67,52,0.4)', color: CHROME_RENK.pine, borderRadius: 999, padding: '4px 12px', fontSize: 12, cursor: 'pointer' }}>+ Aşı ekle</button>
          ) : null}
        </div>
        <div>
          <div style={etiket}>Evde dikkat edilmesi gerekenler <span style={{ fontWeight: 400, color: CHROME_RENK.muted }}>({kapsam.hitap.evdeDikkatHedefi} · her satır bir madde)</span></div>
          <textarea value={alarm} onChange={(e) => isaretle(setAlarm)(e.target.value)} rows={Math.max(3, alarm.split('\n').length)} style={kutu} />
        </div>
        <div>
          <div style={etiket}>{kapsam.hitap.ozetEtiketi} <span style={{ fontWeight: 400, color: CHROME_RENK.muted }}>(portala gider)</span></div>
          <textarea value={ozet} onChange={(e) => isaretle(setOzet)(e.target.value)} rows={4} style={kutu} />
        </div>
        {/* MUAYENE-EKLERI-07: visit uploads as links; the viewer opens beside the report (no navigation, no unmount). */}
        <MuayeneEkleri hastaId={veri.hasta.patientId} visitId={not.sessionId ?? null} hastaAdi={veri.hasta.ad} onYuklendi={() => setEkSayac((n) => n + 1)} onNotaEklendi={() => { void ekBloklariniAl(); }} />
        <YuklenenDosyalar key={ekSayac} sessionId={not.sessionId} />
      </NotDuzeni>
    </div>
  );
}
