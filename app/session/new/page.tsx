"use client"
export const dynamic = "force-dynamic"
import { useState, useRef, useEffect, Suspense } from "react"
import { TrTarihSaatGirdisi } from '@/components/core/TrTarihGirdisi'
import type { SupabaseClient } from "@supabase/supabase-js"
import { doktorSupabase, doktorKullaniciId } from "@/lib/doktor/doktorSupabase"
import { anamnezParcala, fizikParcala } from "@/lib/doktor/anamnezBolumleri"
import { motorAfisiTemizle } from "@/core/belgeler/yazar"
import { useRouter, useSearchParams } from "next/navigation"
import { BRANS_ETIKETLERI } from "@/lib/intake/bransSorulari"
import { bransAnahtari } from "@/lib/specialties/bransAnahtari"
import { muayeneFormuYolu } from "@/lib/doktor/muayeneFormuYolu"
import { onaylananNotYolu, INCELEME_KUYRUGU_YOLU } from "@/lib/doktor/onaySonrasiYol"
import { seansGeriHref } from "@/lib/doktor/geriNavigasyon"
import { SeansSayfasi, SeansKayitKarti, SeansEylemSatiri, SeansIsleniyorKarti } from "@/components/doktor/SeansKurulumu"
import { CHROME_FONT } from "@/lib/doktor/chromeTheme"
import { turkceHataMesaji } from "@/lib/turkce/dogrulamaMesaji"
import MuayeneCekListesi from "@/components/doktor/MuayeneCekListesi"
import IpucuBaloncugu from "@/components/doktor/IpucuBaloncugu"
import MuayeneEklerAdimi, { type EkPayload } from "@/components/doktor/MuayeneEklerAdimi"
import SinavHastaBilgisi from "@/components/doktor/SinavHastaBilgisi"
import { sinavHastaBilgisi } from "@/lib/doktor/sinavHastaBilgisi"
import { onerilerPaneliGorunurMu } from "@/lib/doktor/oneriPaneli"
import {
  cekListeDogrula,
  cekListeSifirla,
  cekListeYaz,
  muayeneCekListesi,
  type CekDogrulamaSatir,
} from "@/lib/doktor/muayeneCekListesi"
import type { SaglamCocukKayitlari } from "@/specialties/pediatri/engines/saglamCocukCek"
import { doktorFetch, oturumSuresiDoldu, oturumYonlendirmesiniErtele } from '@/lib/doktor/oturumFetch'
import OturumBekcisi from '@/components/doktor/OturumBekcisi'
import ElNotuYakala, { type ElNotuSonucu } from '@/components/elNotu/ElNotuYakala'
import { TR_API, TR_METIN, trGetir } from '@/components/elNotu/trBaglam'

// Kaan (2026-09-10): 30 branşın tamamı, kanonik anahtarlarla (BRANS_ETIKETLERI ile aynı) —
// böylece profil branşı hangi branş olursa olsun kilitlenir; eski alt-çizgili anahtarlar eşlenir.
const BRANS_EMOJI: Record<string, string> = { genel: "👨‍⚕️", pediatri: "🧒", kardiyoloji: "❤️", noroloji: "🧠", psikiyatri: "💭", dahiliye: "🩺", ortopedi: "🦴", "kadin-hastaliklari-dogum": "👶", "genel-cerrahi": "🔪", dermatoloji: "🌿", uroloji: "💊", onkoloji: "🎗️", "acil-tip": "🚨", "kulak-burun-bogaz": "👂", "goz-hastaliklari": "👁️", radyoloji: "🩻", anestezi: "😴", "fizik-tedavi": "🏃", "enfeksiyon-hastaliklari": "🦠", endokrinoloji: "🧪", gastroenteroloji: "🫁", nefroloji: "🫘", romatoloji: "🦵", "gogus-hastaliklari": "🫁", "gogus-cerrahisi": "🔬", "plastik-cerrahi": "✂️", "beyin-cerrahisi": "🧠", "kalp-damar-cerrahisi": "❤️‍🩹", "cocuk-cerrahisi": "🧸", "aile-hekimligi": "🏠", "spor-hekimligi": "⚽" }
const SPECIALTIES = [
  { id: "genel", label: "Genel Pratisyen", emoji: BRANS_EMOJI.genel },
  ...(Object.entries(BRANS_ETIKETLERI) as [string, string][]).map(([id, label]) => ({ id, label, emoji: BRANS_EMOJI[id] || "🩺" })),
]

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean; interimResults: boolean; lang: string
  start(): void; stop(): void
  onresult: ((e: SpeechRecognitionEvent) => void) | null
  onerror: ((e: Event) => void) | null
  onend: (() => void) | null
}
interface SpeechRecognitionEvent extends Event {
  results: { length: number; [i: number]: { isFinal: boolean; [j: number]: { transcript: string } } }
}

export default function NewSession() {
  return (
    <Suspense fallback={<div style={{minHeight:"100vh",background:"#f4eee3"}} />}>
      <NewSessionInner />
    </Suspense>
  )
}

function NewSessionInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patientId = searchParams?.get("patientId") || null
  // NOTYA-RANDEVU-TARIH-01 (Kaan/Gökhan, 2026-09-22): randevudan "Muayeneyi Başlat"la gelindiyse
  // randevunun kendi başlangıç saati OTOMATIK olarak muayene tarihi olur — DOKTORA GÖRÜNEN
  // DÜZENLENEBİLİR BİR ALAN DEĞİL (Kaan'ın açık kararı: serbest düzenleme kayıt bütünlüğü
  // riski taşır). Yalnız bilgilendirme amacıyla salt-okunur gösterilir. Randevusuz (walk-in)
  // muayenede bu parametre yok — davranış aynen bugünkü gibi kalır (şimdiki zaman).
  const randevuBaslangicParam = searchParams?.get("randevuBaslangic") || null
  const randevuTarihIso = (() => {
    if (!randevuBaslangicParam) return null
    const t = new Date(randevuBaslangicParam)
    return Number.isNaN(t.getTime()) ? null : t.toISOString()
  })()
  // NOTYA-PEDI-ONERI-01: randevuda seçilen ziyaret tipi (Sağlam / Hasta). Yoksa (walk-in, eski kayıt) null → pediatride hasta çocuk sayılır.
  const hastaDurumuParam = searchParams?.get("hastaDurumu") || null
  const [specialty, setSpecialty] = useState("genel")
  const [bransKilitli, setBransKilitli] = useState(false)

  // NOTYA-BRANS-02: branş onboarding'de alınıyor — her muayenede TEKRAR SORULMAZ.
  // Profilde branş varsa otomatik seçilir ve seçici gizlenir; yoksa seçici yedeğe düşer.
  useEffect(() => {
    (async () => {
      // Kaan/Gökhan (2026-09-10): "Muayeneyi Başlat"tan sonra seçici yine çıktı, Pediatri seçilmedi.
      // Sebep: bu sayfa süresi dolmuş token'la /api/users/me'ye gidiyordu (401 → seçici). Şimdi
      // (1) yenilenen token ile sorulur, (2) sonuç önbelleğe alınır, (3) ağ/oturum hatasında önbellek kullanılır.
      const uygula = (bHam: string | null | undefined) => {
        // Eski anahtarlar ('kadin-dogum', 'kadin_hastaliklari', 'genel_cerrahi', 'acil') tek çözücüden kanonik anahtara; 'genel' olduğu gibi kalır.
        const b = bHam ? (bransAnahtari(bHam) ?? bHam) : bHam
        if (b && SPECIALTIES.some((s) => s.id === b)) { setSpecialty(b); setBransKilitli(true); return true }
        return false
      }
      try {
        const onbellek = localStorage.getItem('notya_doktor_specialty')
        if (onbellek) uygula(onbellek)
      } catch { /* önbellek yok */ }
      try {
        const { ensureDoctorAccessToken } = await import('@/lib/doktor/clientAuth')
        const token = await ensureDoctorAccessToken()
        if (!token) return
        const r = await doktorFetch("/api/users/me", {})
        if (!r.ok) return
        const d = await r.json()
        const b = d?.data?.specialty || d?.specialty
        if (uygula(b)) { try { localStorage.setItem('notya_doktor_specialty', String(b)) } catch { /* yok */ } }
      } catch { /* sessiz — önbellek ya da seçici */ }
    })()
  }, [])

  // Yeni muayene: önceki vizitin işaretleri durmasın.
  // Doğum + pedi kayıtları → dosya riskleri + sağlam çocuk viziti (NOTYA-CEK-HASTA-01).
  useEffect(() => {
    cekListeSifirla(patientId)
    setCekIsaret({})
    setPediKayitlari(null)
    setHastaKarti(null)
    if (!patientId) { setHastaDogumIso(null); return }
    let iptal = false
    ;(async () => {
      try {
        const { ensureDoctorAccessToken } = await import('@/lib/doktor/clientAuth')
        const token = await ensureDoctorAccessToken()
        if (!token || iptal) return
        const [hastaR, taramaR] = await Promise.all([
          doktorFetch(`/api/doktor/hastalar/${patientId}`, {}),
          doktorFetch(`/api/doktor/pediatri/tarama?patientId=${encodeURIComponent(patientId)}`, {}),
        ])
        if (iptal) return
        if (hastaR.ok) {
          const d = await hastaR.json()
          const dob = d?.patient?.dogum_tarihi || d?.dogum_tarihi
          if (dob) setHastaDogumIso(String(dob).slice(0, 10))
          const hp = d?.patient || d
          if (!iptal) setHastaKarti({ adSoyad: hp?.ad_soyad ?? null, cinsiyet: hp?.cinsiyet ?? null, anneAdi: hp?.anne_adi ?? null, babaAdi: hp?.baba_adi ?? null })
        }
        if (taramaR.ok) {
          const t = await taramaR.json()
          if (t?.dogumIso && !iptal) setHastaDogumIso(String(t.dogumIso).slice(0, 10))
          if (!iptal) {
            setPediKayitlari({
              taramalar: Array.isArray(t?.taramalar) ? t.taramalar : [],
              mchat: Array.isArray(t?.mchat) ? t.mchat : [],
              gidr: Array.isArray(t?.gidr) ? t.gidr : [],
              seanslar: Array.isArray(t?.seanslar) ? t.seanslar : [],
              gebelikHaftasi: t?.dogumBilgisi?.gebelikHaftasi ?? null,
              dogumKiloGr: t?.dogumBilgisi?.kiloGram ?? null,
            })
          }
        }
      } catch { /* liste yaş/branş ile açılır; risk satırları sonra gelir */ }
    })()
    return () => { iptal = true }
  }, [patientId])
  const [sessionType, setSessionType] = useState("muayene")
  const [step, setStep] = useState<"setup"|"recording"|"ekler"|"processing"|"done">("setup")
  // NOTYA-GECMIS-MUAYENE-01 (Kaan/Gökhan, 2026-09-22): test/geçmiş veri girişi için opsiyonel
  // geçmiş tarih. Boş bırakılırsa hiçbir şey değişmez (varsayılan: şimdi). Sadece GEÇMİŞ tarih
  // kabul edilir; gelecek tarih sunucuda yok sayılır (aşağıdaki API'ler).
  const [gecmisTarih, setGecmisTarih] = useState("")
  // Manuel test alanı (geçici) doktorun kendi seçimi olduğu için öncelikli; aksi halde
  // randevudan gelen otomatik, düzenlenemeyen değer kullanılır; ikisi de yoksa şimdi.
  const efektifTarihIso = gecmisTarih ? new Date(gecmisTarih).toISOString() : randevuTarihIso
  const [seconds, setSeconds] = useState(0)
  const [transcript, setTranscript] = useState("")
  const [isRecordingVoice, setIsRecordingVoice] = useState(false)
  const [note, setNote] = useState<Record<string,unknown>|null>(null)
  const [onayDurumu, setOnayDurumu] = useState<"beklemede"|"gonderiliyor"|"onaylandi">("beklemede")
  const [onayHata, setOnayHata] = useState("")
  const [sesYukleniyor, setSesYukleniyor] = useState(false)
  // NOTYA-NOT-HIZ-01: istek sürerken ikinci basış (çift tık, state yenilenmeden gelen tık) aynı notu ikinci kez üretmesin.
  // Yalnız istemci korumasıdır — sunucu tarafında tekilleştirme yok (meşru ikinci kayıt düşmesin).
  const notIstegiSuruyorRef = useRef(false)
  const [sesHata, setSesHata] = useState("")
  const [error, setError] = useState("")
  const [cekIsaret, setCekIsaret] = useState<Record<string, boolean>>({})
  const [cekDogrulama, setCekDogrulama] = useState<CekDogrulamaSatir[] | null>(null)
  const [hastaDogumIso, setHastaDogumIso] = useState<string | null>(null)
  // PEDIATRI-SINAV-01: ekran başlığı için hasta kartı alanları (aynı /api/doktor/hastalar/[id] yanıtı; ek istek yok).
  const [hastaKarti, setHastaKarti] = useState<{ adSoyad: string | null; cinsiyet: string | null; anneAdi: string | null; babaAdi: string | null } | null>(null)
  const [pediKayitlari, setPediKayitlari] = useState<SaglamCocukKayitlari | null>(null)
  const cekGirdi = { seansBransi: specialty, hastaDogumIso, referansIso: efektifTarihIso, pediKayitlari }
  // NOTYA-PEDI-ONERI-01: pediatride öneriler paneli yalnız sağlam çocuk muayenesinde; diğer branşlar değişmez.
  const oneriPaneli = onerilerPaneliGorunurMu({ seansBransi: specialty, hastaDurumu: hastaDurumuParam })
  const timerRef = useRef<ReturnType<typeof setInterval>|null>(null)
  const recognitionRef = useRef<SpeechRecognitionInstance|null>(null)
  const transcriptRef = useRef("")  // Keep ref in sync for speech callbacks
  // DIKTE-TIBBI-01 (KBB feedback, 2026-11-21): each dictated chunk is repaired in the browser (branş lexicon + the
  // doctor's own terms, a few ms, lazy-loaded on the first 🎤). `dikteHamRef` keeps what the recogniser heard
  // (stored as sessions.transcript_raw); `dikteMetniRef` what the dictation wrote, so the doctor's own fixes in the
  // text box teach his personal vocabulary. The server repairs the whole transcript again at "Seansı Bitir".
  const duzelticiRef = useRef<((metin: string) => string) | null>(null)
  const dikteHamRef = useRef("")
  const dikteMetniRef = useRef("")
  /** NOTYA-BETA-0925 (d): sunucunun açıkça başarısız dediği seans — tekrar denemede yeniden kullanılır. */
  const basarisizSeansRef = useRef<{ id: string; anahtar: string } | null>(null)
  // MUAYENE-EKLERI-01: kill switch (sunucu NOTYA_MUAYENE_EKLERI, varsayılan açık) istemciye yansıtılır. Durum alınamazsa
  // (hata, zaman aşımı, 404 = kapalı) KAPALI sayılır: kayıt → not akışı tam olarak eski davranıştır.
  const [ekAcik, setEkAcik] = useState(false)
  /** Ek adımı için önceden açılmış seans satırı (ekler bu seansa bağlı yüklenir). */
  const ekSeansRef = useRef<{ id: string; anahtar: string } | null>(null)
  // ESNEK-MUAYENE-A: handwritten pages of THIS visit (a source of the note next to — or instead of — the dictation)
  const [elNotuAcik, setElNotuAcik] = useState(false)
  const [elNotu, setElNotu] = useState<{ sayfa: number; acik: number } | null>(null)
  const [elNotuSeans, setElNotuSeans] = useState<string | null>(null)
  useEffect(() => {
    let iptal = false
    const denetim = new AbortController()
    const zamanAsimi = window.setTimeout(() => denetim.abort(), 4000)
    ;(async () => {
      try {
        const { ensureDoctorAccessToken } = await import('@/lib/doktor/clientAuth')
        const t = await ensureDoctorAccessToken()
        if (!t) return
        const r = await doktorFetch('/api/doktor/muayene-ekleri/durum', { signal: denetim.signal })
        if (!r.ok) return
        const d = await r.json().catch(() => null)
        if (!iptal && d?.acik === true) setEkAcik(true)
      } catch { /* kapalı kalır — eski akış */ } finally { window.clearTimeout(zamanAsimi) }
    })()
    return () => { iptal = true; window.clearTimeout(zamanAsimi); denetim.abort() }
  }, [])

  // NOTYA-KAYIT-SURE-01 (Kaan, 2026-09-23): muayene kaydı 60 dk; 55. dk'da sesli (bip) + görsel uyarı,
  // "+30 dk uzat" (en fazla 120 dk). Süre dolunca dikte durur, yazılan her şey ekranda kalır.
  // Tarayıcı ses tanıma kendiliğinden kapanırsa otomatik yeniden başlar; başlayamazsa kırmızı uyarı.
  // Uyarı konuşma değil bip: mikrofon açıkken TTS cümlesi nota yazılırdı.
  const KAYIT_VARSAYILAN_DK = 60, KAYIT_TAVAN_DK = 120, KAYIT_UYARI_ONCE_DK = 5
  const [kayitHedefDk, setKayitHedefDk] = useState(KAYIT_VARSAYILAN_DK)
  const [sureUyari, setSureUyari] = useState(false)
  const [sureDoldu, setSureDoldu] = useState(false)
  const [kayitDurdu, setKayitDurdu] = useState(false)
  const istenenKayitRef = useRef(false)
  const yenidenBaslamaRef = useRef<number[]>([])
  const uyariCalindiRef = useRef(false)

  // NOTYA-SES-01: hazır ses dosyasını doğrudan Storage'a yükle (Vercel gövde limiti aşılır),
  // sunucu transkript + SOAP üretir, not İnceleme kuyruğuna düşer. Ham ses sunucuda silinir.
  async function sesDosyasiIsle(dosya: File) {
    setSesHata("")
    if (dosya.size > 60 * 1024 * 1024) { setSesHata("Dosya 60 MB'ı aşıyor. Daha kısa bir kayıt deneyin."); return }
    if (notIstegiSuruyorRef.current) return
    notIstegiSuruyorRef.current = true
    setSesYukleniyor(true)
    try {
      // NOTYA-AUTH-01 (Kaan, 2026-09-24): bu, çalışmayan eşdolaylı versiyonuydu — taze bir
      // createClient() oluşturup sb.auth.getSession() çağırmak Supabase JS SDK'nin KENDİ varsayılan
      // oturum saklamasını (sb-<ref>-auth-token) okur; ama bu uygulama HER YERDE ensureDoctorAccessToken()
      // ile KENDİ jetonunu ('auth-token' anahtarı, doğrudan REST çağrılarıyla yönetilir) kullanır ve
      // SDK'nin kendi oturum kurulumunu hiçbir zaman çağırmaz. Bu ikisi hiçbir zaman eşleşmez, yani
      // authSession HER ZAMAN null döner ve doktor bir sonraki satırda "Oturum bulunamadı" görür
      // — hesabı ne kadar yeni giriş yapmış olursa olsun. Bu aynı hatanın aileşi, lib/doktor/
      // clientAuth.ts'in kendi baş yorumunun uyardığı ("iki hata boyle oldu") türünden — sayfa/bileşen
      // kendi localStorage okumasını icat ettiğinde. Düzeltme: her yerdeki gibi ensureDoctorAccessToken()
      // ile jetonu al, Supabase istemcisine Authorization başlığı olarak geç (storage RLS bu şekilde
      // doğru auth.uid()'i görür) — kullanıcı kimliği de zaten elimizdeki JWT'nin sub alanından çıkar,
      // ayrı bir ağ isteği gerekmez.
      const { ensureDoctorAccessToken } = await import('@/lib/doktor/clientAuth')
      const authToken = await ensureDoctorAccessToken()
      if (!authToken) throw new Error("Oturum bulunamadı. Yeniden giriş yapın.")
      let userId: string | null = null
      try {
        const payloadB64 = authToken.split('.')[1]?.replace(/-/g, '+').replace(/_/g, '/')
        userId = payloadB64 ? (JSON.parse(atob(payloadB64)) as { sub?: string }).sub || null : null
      } catch { /* aşağıda null kontrolü yakalar */ }
      if (!userId) throw new Error("Oturum bulunamadı. Yeniden giriş yapın.")
      // NOTYA-OTURUM-01: token-backed client (no session of its own, never refreshes behind clientAuth's back).
      const sb = doktorSupabase()
      const guvenliAd = dosya.name.replace(/[^a-zA-Z0-9_.-]/g, "_").slice(-60) || "kayit"
      const yol = `${userId}/${Date.now()}-${guvenliAd}`
      const { error: yuklemeHatasi } = await sb.storage.from("ses-kayitlari").upload(yol, dosya, { contentType: dosya.type || "audio/mpeg" })
      if (yuklemeHatasi) throw new Error("Ses dosyası yüklenemedi. Bağlantınızı kontrol edip tekrar deneyin.")
      const resp = await doktorFetch("/api/sessions/ses-yukle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: yol, patientId: patientId || null, specialty, sessionType, ...(efektifTarihIso ? { tarih: efektifTarihIso } : {}) }),
      })
      const d = await resp.json()
      if (!resp.ok) throw new Error(d.error || "Not üretilemedi.")
      router.push(d.noteId ? muayeneFormuYolu(String(d.noteId)) : INCELEME_KUYRUGU_YOLU)  // NOTYA-NOT-DUZENLE-01: ses dosyası da doğrudan düzenlenebilir forma
    } catch (e) {
      setSesHata(turkceHataMesaji(e instanceof Error ? e.message : "") || "Yükleme başarısız oldu. Lütfen tekrar deneyin.")
    } finally {
      notIstegiSuruyorRef.current = false
      setSesYukleniyor(false)
    }
  }

  // Keep ref in sync with state
  useEffect(() => { transcriptRef.current = transcript }, [transcript])

  function startTimer() {
    // Duraklat/devam doğru toplansın diye sayaç burada SIFIRLANMAZ; sıfırlama seans girişinde.
    if (timerRef.current) return
    timerRef.current = setInterval(() => setSeconds(s => s + 1), 1000)
  }

  function stopTimer() {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null }
  }

  function uyariSesi(kez: number) {
    try {
      const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }
      const AC = w.AudioContext || w.webkitAudioContext
      if (!AC) return
      const ctx = new AC()
      for (let i = 0; i < kez; i++) {
        const o = ctx.createOscillator(); const g = ctx.createGain()
        o.frequency.value = 880; g.gain.value = 0.18
        o.connect(g); g.connect(ctx.destination)
        const t0 = ctx.currentTime + i * 0.5
        o.start(t0); o.stop(t0 + 0.3)
      }
      setTimeout(() => { try { void ctx.close() } catch { /* yok */ } }, kez * 500 + 400)
    } catch { /* ses çalınamazsa görsel uyarı yeterli */ }
  }

  function kayitKesildi() {
    setIsRecordingVoice(false); stopTimer(); setKayitDurdu(true); uyariSesi(2)
  }

  function sureUzat() {
    setKayitHedefDk((h) => Math.min(KAYIT_TAVAN_DK, h + 30))
    uyariCalindiRef.current = false
    setSureUyari(false); setSureDoldu(false)
  }

  // Süre denetimi — sayaç yalnız gerçek kayıtta ilerler.
  useEffect(() => {
    if (!isRecordingVoice) return
    const hedefSn = kayitHedefDk * 60
    if (seconds >= hedefSn) {
      istenenKayitRef.current = false
      recognitionRef.current?.stop()
      setIsRecordingVoice(false); stopTimer()
      setSureUyari(false); setSureDoldu(true); uyariSesi(2)
      return
    }
    if (seconds >= hedefSn - KAYIT_UYARI_ONCE_DK * 60 && !uyariCalindiRef.current) {
      uyariCalindiRef.current = true
      setSureUyari(true); uyariSesi(1)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds, isRecordingVoice, kayitHedefDk])

  // Sayfadan çıkınca mikrofonu bırak.
  useEffect(() => () => { istenenKayitRef.current = false; try { recognitionRef.current?.stop() } catch { /* yok */ } }, [])

  function dikteDuzelticiHazirla() {
    if (duzelticiRef.current) return
    void (async () => {
      try {
        const [{ tibbiDuzelt }, { dikteSozluguYukle }] = await Promise.all([import("@/lib/dikte/duzelt"), import("@/lib/dikte/sozluk")])
        const sozluk = await dikteSozluguYukle(specialty)
        let kisisel: { duyulan: string; dogru: string }[] = []
        try {
          const r = await doktorFetch("/api/doktor/dikte-sozlugu", { cache: "no-store" })
          const j = await r.json()
          if (Array.isArray(j?.ciftler)) kisisel = j.ciftler.map((c: { duyulan: string; dogru: string }) => ({ duyulan: String(c.duyulan), dogru: String(c.dogru) }))
        } catch { /* kişisel sözlük yoksa dal sözlüğü yine çalışır */ }
        duzelticiRef.current = (metin: string) => tibbiDuzelt(metin, { sozluk, kisisel }).metin
      } catch { /* düzeltici yüklenemezse dikte eskisi gibi çalışır; sunucu yine düzeltir */ }
    })()
  }

  function toggleVoice() {
    if (isRecordingVoice) {
      istenenKayitRef.current = false
      recognitionRef.current?.stop()
      setIsRecordingVoice(false)
      return
    }
    if (seconds >= kayitHedefDk * 60) { setSureDoldu(true); return }
    const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionInstance; webkitSpeechRecognition?: new () => SpeechRecognitionInstance }
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!SR) { setError("Tarayıcınız ses tanımayı desteklemiyor. Chrome veya Safari kullanın."); return }

    const r = new SR()
    r.continuous = true
    r.interimResults = false
    r.lang = "tr-TR"
    dikteDuzelticiHazirla()

    r.onresult = (e: SpeechRecognitionEvent) => {
      let newText = ""
      for (let i = 0; i < e.results.length; i++) {
        if (e.results[i].isFinal) newText += e.results[i][0].transcript + " "
      }
      if (newText.trim()) {
        // DIKTE-TIBBI-01: repaired chunk on screen; the recogniser's own words kept aside
        const ham = newText.trim()
        let duzgun = ham
        try { duzgun = duzelticiRef.current ? duzelticiRef.current(ham) : ham } catch { duzgun = ham }
        dikteHamRef.current = (dikteHamRef.current + " " + ham).trim()
        dikteMetniRef.current = (dikteMetniRef.current + " " + duzgun).trim()
        newText = duzgun
        // Append to existing transcript
        const updated = (transcriptRef.current + " " + newText).trim()
        transcriptRef.current = updated
        setTranscript(updated)
      }
    }

    r.onerror = (e: Event) => {
      // İzin/mikrofon hatası kalıcıdır — yeniden deneme yok, kırmızı uyarı. Diğerleri (no-speech,
      // network, aborted) onend'de otomatik yeniden başlatılır.
      const kod = (e as unknown as { error?: string }).error
      if (kod === 'not-allowed' || kod === 'service-not-allowed' || kod === 'audio-capture') {
        istenenKayitRef.current = false
        kayitKesildi()
      }
    }
    r.onend = () => {
      if (istenenKayitRef.current && recognitionRef.current === r) {
        const simdi = Date.now()
        yenidenBaslamaRef.current = yenidenBaslamaRef.current.filter((t) => simdi - t < 15000).concat(simdi)
        if (yenidenBaslamaRef.current.length <= 5) {
          try { r.start(); return } catch { /* aşağıda uyarı */ }
        }
        istenenKayitRef.current = false
        kayitKesildi()
        return
      }
      setIsRecordingVoice(false); stopTimer()
    }

    recognitionRef.current = r
    istenenKayitRef.current = true
    yenidenBaslamaRef.current = []
    setKayitDurdu(false); setSureDoldu(false)
    r.start()
    setIsRecordingVoice(true)
    // NOTYA-KAYIT-01 (canlı defter): sayaç ve "devam ediyor" ancak gerçek kayıtla başlar.
    startTimer()
  }

  /** Seans satırı: önce ek adımında açılmış olan, sonra başarısız denemeden kalan, yoksa yeni (eski davranış). */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async function seansKaydiHazirla(supabase: SupabaseClient, userId: string): Promise<{ id: string }> {
    const anahtar = [patientId || "", specialty, sessionType, efektifTarihIso || ""].join("|")
    const ek = ekSeansRef.current
    if (ek && ek.anahtar === anahtar) return { id: ek.id }
    const onceki = basarisizSeansRef.current
    if (onceki && onceki.anahtar === anahtar) return { id: onceki.id }
    const { data, error: se } = await supabase.from("sessions").insert({
      doctor_id: userId, patient_id: patientId, specialty, session_type: sessionType,
      status: "processing", duration_seconds: seconds,
      patient_consent_given: true, patient_consent_at: new Date().toISOString(),
      ...(efektifTarihIso ? { started_at: efektifTarihIso } : {}),
    }).select().single()
    if (se || !data) throw new Error("Seans oluşturulamadı. Lütfen tekrar deneyin.")
    return data as { id: string }
  }

  /** "Seansı Bitir": kill switch kapalıysa ya da ek adımı herhangi bir nedenle kurulamazsa eski yol (doğrudan not). */
  /** ESNEK-MUAYENE-A: opens the visit row (same key as the Ekler step) so the pages attach to this muayene. */
  async function elNotuBaslat() {
    try {
      const supabase = doktorSupabase()
      const kullaniciId = await doktorKullaniciId()
      if (!kullaniciId || !patientId) { setError(TR_METIN.hata.genel); return }
      const s = await seansKaydiHazirla(supabase, kullaniciId)
      ekSeansRef.current = { id: s.id, anahtar: [patientId || "", specialty, sessionType, efektifTarihIso || ""].join("|") }
      setElNotuSeans(s.id)
      setElNotuAcik(true)
    } catch { setError(TR_METIN.hata.genel) }
  }

  /** Hand-note-only visit: no dictation → the note is compiled from the pages (Muayene Derleyici). */
  async function elNotundanNot() {
    const sessionId = elNotuSeans || ekSeansRef.current?.id
    if (!sessionId || notIstegiSuruyorRef.current) return
    notIstegiSuruyorRef.current = true
    setStep("processing"); setError("")
    try {
      const r = await trGetir(`${TR_API}/derle`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.noteId) throw new Error(j.error || TR_METIN.hata.genel)
      router.replace(muayeneFormuYolu(String(j.noteId)))
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : TR_METIN.hata.genel)
      setStep("recording")
    } finally { notIstegiSuruyorRef.current = false }
  }

  async function seansiBitir() {
    if (!transcript.trim() && elNotu) return elNotundanNot()
    if (!ekAcik) return processSession()
    if (notIstegiSuruyorRef.current) return
    istenenKayitRef.current = false
    try { recognitionRef.current?.stop() } catch { /* yok */ }
    setIsRecordingVoice(false)
    stopTimer()
    if (!transcript.trim()) { setError("Lütfen önce muayene notlarını yazın veya sesle kaydedin."); return }
    try {
      const supabase = doktorSupabase()
      const kullaniciId = await doktorKullaniciId()
      if (!kullaniciId || !patientId) return processSession()
      const s = await seansKaydiHazirla(supabase, kullaniciId)
      ekSeansRef.current = { id: s.id, anahtar: [patientId || "", specialty, sessionType, efektifTarihIso || ""].join("|") }
      setError("")
      setStep("ekler")
    } catch {
      ekSeansRef.current = null
      return processSession() // ek adımı kurulamadı: not eski yoldan üretilir
    }
  }

  async function processSession(ekPayload?: EkPayload | null) {
    if (notIstegiSuruyorRef.current) return
    istenenKayitRef.current = false
    try { recognitionRef.current?.stop() } catch { /* yok */ }
    setIsRecordingVoice(false)
    stopTimer()
    if (!transcript.trim()) {
      setError("Lütfen önce muayene notlarını yazın veya sesle kaydedin.")
      return
    }
    notIstegiSuruyorRef.current = true
    setStep("processing")
    setError("")

    try {
      const supabase = doktorSupabase()
      const kullaniciId = await doktorKullaniciId()
      // NOTYA-OTURUM-01: no renewable session → the shared path (login with ?next=, or the banner while recording).
      if (!kullaniciId) { oturumSuresiDoldu(); throw new Error("Oturumunuzun süresi doldu. Lütfen tekrar giriş yapın.") }

      // NOTYA-BETA-0925 (d): "Seansı Bitir"e yeniden basmak her seferinde YENİ bir seans satırı açıyordu; ilki
      // processing'de takılı kalıyordu. Sunucu açıkça "not oluşturulamadı" dediyse (JSON hata yanıtı — not
      // kaydedilmedi, seans failed işaretlendi) aynı hasta / branş / tür / tarih için aynı seans yeniden kullanılır.
      // Sonucu bilinmeyen yanıtta (504, bağlantı koptu) not kaydedilmiş olabilir — o zaman eskisi gibi yeni seans.
      const anahtar = [patientId || "", specialty, sessionType, efektifTarihIso || ""].join("|")
      const session = await seansKaydiHazirla(supabase, kullaniciId)
      basarisizSeansRef.current = null

      const resp = await doktorFetch(`/api/sessions/${session.id}/end`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          segments: [{ speaker: "doktor", text: transcript, start_ms: 0, end_ms: seconds*1000, confidence: 0.9 }],
          transcript, duration_seconds: seconds, profession: "doktor",
          ...(dikteHamRef.current ? { dikteHam: dikteHamRef.current, dikteMetni: dikteMetniRef.current } : {}),
          context: { specialty, session_type: sessionType },
          cekListe: cekIsaret,
          ...(ekPayload && ekPayload.ekler.length ? { ekler: ekPayload.ekler, asiOnay: ekPayload.asiOnay } : {}),
          ...(efektifTarihIso ? { tarih: efektifTarihIso } : {}),
        })
      })

      // AUDIT-2026-09-03: 504/Vercel çökmesi düz metin döner — resp.json() ham hatayı gösteriyordu.
      const hamMetin = await resp.text()
      let result: { success?: boolean; error?: string; data?: { note: Record<string, unknown> } }
      try { result = JSON.parse(hamMetin) } catch {
        throw new Error("Sunucu geçici bir sorun yaşadı. Notlarınız güvende — birkaç saniye bekleyip 'Seansı Bitir'e yeniden basın.")
      }
      if (!resp.ok || !result.success) {
        // Sunucu açık hata döndürdü: not kaydedilmedi → tekrar denemede aynı seans kullanılır.
        if (resp.status >= 500 || resp.status === 429) basarisizSeansRef.current = { id: session.id, anahtar }
        throw new Error(result.error || "Not oluşturulamadı")
      }
      const not = (result.data as { note: Record<string, unknown>; cekListeDogrulama?: CekDogrulamaSatir[] }).note
      setNote(not)
      const dog = (result.data as { cekListeDogrulama?: CekDogrulamaSatir[] }).cekListeDogrulama
      if (dog) setCekDogrulama(dog)
      else {
        const maddeler = muayeneCekListesi(cekGirdi)
        setCekDogrulama(cekListeDogrula(maddeler, { transcript, soap: JSON.stringify(not), isaretler: cekIsaret }))
      }
      // NOTYA-NOT-DUZENLE-01 (Gökhan, 2026-09-23): "Notu oluştur"dan sonra salt-okunur "Not Hazır"
      // ara ekranı çıkıyordu; hekim doğrudan düzenlenebilir muayene formuna gitmeli. Önceki düzeltme
      // yalnız "Not Revizyonu" butonunun hedefini değiştirmişti, ara ekran kalmıştı. Çek-liste
      // doğrulaması ai_degerlendirme'ye yazıldığı için formda kaybolmaz. Kimlik yoksa eski ekran yedek.
      if (not?.id) { router.replace(muayeneFormuYolu(String(not.id))); return }
      setStep("done")
    } catch (e: unknown) {
      setError(turkceHataMesaji(e instanceof Error ? e.message : "") || "Bir hata oluştu. Lütfen tekrar deneyin.")
      // Ek adımından gelindiyse oraya dön (yüklenenler korunur); değilse eski davranış.
      setStep(ekPayload !== undefined && ekSeansRef.current ? "ekler" : "recording")
    } finally {
      notIstegiSuruyorRef.current = false
    }
  }

  function fmt(s: number) { return `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}` }

  async function notuOnayla() {
    const noteId = note?.id ? String(note.id) : ""
    if (!noteId) { setOnayHata("Not kimliği bulunamadı — Not Revizyonu'ndan onaylayabilirsiniz."); return }
    setOnayDurumu("gonderiliyor"); setOnayHata("")
    try {
      const r = await doktorFetch(`/api/notes/${noteId}/approve`, { method: "POST" })
      const d = await r.json().catch(() => ({}))
      if (!r.ok || d.success === false) throw new Error(d.error || "Onaylanamadı")
      setOnayDurumu("onaylandi")
      // NOTYA-ONAY-DONUS-01 (Gökhan): onaydan sonra genel panoya değil, notun kesinleşmiş
      // haline — hasta dosyasından açıldığında görülen sayfanın ta kendisine. Oradan
      // "✏️ Yeniden Düzenle" ile düzeltip yeniden onaylayabilir.
      setTimeout(() => router.push(onaylananNotYolu(noteId)), 900)
    } catch (e: unknown) {
      setOnayDurumu("beklemede")
      setOnayHata(turkceHataMesaji(e instanceof Error ? e.message : "") || "Onaylanamadı — Not Revizyonu'ndan deneyin.")
    }
  }

  const S = (s: Record<string,unknown>) => s as React.CSSProperties

  // NOTYA-OTURUM-01: never navigate away from a running recording / unsent note — while one is open an expired session
  // shows the "Giriş yap" banner (OturumBekcisi) instead of the redirect; the doctor's transcript stays on screen.
  const kayitAcik = isRecordingVoice || step === "recording" || step === "ekler" || step === "processing"
  useEffect(() => {
    if (!kayitAcik) return
    return oturumYonlendirmesiniErtele()
  }, [kayitAcik])

  return (
    <SeansSayfasi geri="Geri" onGeri={()=>router.push(seansGeriHref(patientId))} baslik="Yeni Seans" ipucu={<IpucuBaloncugu bolum="yeni-muayene" />} genis={step === "recording" || step === "done"} hata={error}>
      <OturumBekcisi />

        {patientId && hastaKarti && (step === "setup" || step === "recording") && (
          <SinavHastaBilgisi bilgi={sinavHastaBilgisi({ ...hastaKarti, dogumIso: hastaDogumIso, seansBransi: specialty, nowMs: efektifTarihIso ? new Date(efektifTarihIso).getTime() : undefined })} />
        )}

        {step === "setup" && (
          <div style={S({background:"#faf6ee",border:"1px solid rgba(58,44,34,0.08)",borderRadius:"20px",padding:"24px"})}>
            {bransKilitli ? (
              <div style={S({display:"flex",alignItems:"center",gap:"8px",marginBottom:"20px",padding:"10px 12px",background:"#e8ede6",border:"1px solid rgba(47,67,52,0.25)",borderRadius:"10px",fontSize:"13px",color:"#2f4334",fontWeight:"600"})}>
                <span>{SPECIALTIES.find(s=>s.id===specialty)?.emoji}</span>
                <span>Branş: {SPECIALTIES.find(s=>s.id===specialty)?.label}</span>
                <span style={S({fontWeight:"400",color:"#8b7d70"})}>· profilinizden</span>
              </div>
            ) : (<>
            <div style={S({fontSize:"15px",fontWeight:"600",color:"#3b2e24",marginBottom:"16px"})}>Uzmanlık Seçin</div>
            <div style={S({display:"grid",gridTemplateColumns:"1fr 1fr",gap:"8px",marginBottom:"20px"})}>
              {SPECIALTIES.map(s => (
                <div key={s.id} onClick={()=>setSpecialty(s.id)}
                  style={S({padding:"10px 12px",borderRadius:"10px",border:`1.5px solid ${specialty===s.id?"#2f4334":"#e5ddd0"}`,background:specialty===s.id?"#e8ede6":"#fff",cursor:"pointer",display:"flex",alignItems:"center",gap:"8px",fontSize:"13px",fontWeight:specialty===s.id?"600":"400",color:specialty===s.id?"#2f4334":"#3b2e24"})}>
                  <span>{s.emoji}</span>{s.label}
                </div>
              ))}
            </div>
            </>)}
            <div style={S({fontSize:"15px",fontWeight:"600",color:"#3b2e24",marginBottom:"12px"})}>Seans Türü</div>
            <div style={S({display:"flex",gap:"8px",marginBottom:"20px"})}>
              {["muayene","kontrol","konsültasyon"].map(t=>(
                <div key={t} onClick={()=>setSessionType(t)}
                  style={S({padding:"8px 16px",borderRadius:"20px",border:`1.5px solid ${sessionType===t?"#2f4334":"#e5ddd0"}`,background:sessionType===t?"#e8ede6":"#fff",cursor:"pointer",fontSize:"13px",fontWeight:sessionType===t?"600":"400",color:sessionType===t?"#2f4334":"#3b2e24"})}>
                  {t}
                </div>
              ))}
            </div>
            <button onClick={()=>{cekListeSifirla(patientId);setCekIsaret({});setSeconds(0);setStep("recording")}}
              style={S({width:"100%",padding:"16px",background:"#2f4334",color:"#fff",border:"none",borderRadius:"12px",fontSize:"16px",fontWeight:"600",cursor:"pointer"})}>
              🎙️ Seansa Başla
            </button>
            {patientId && (
              <button type="button" onClick={()=>{cekListeSifirla(patientId);setCekIsaret({});setSeconds(0);setStep("recording");void elNotuBaslat()}}
                style={S({width:"100%",marginTop:"10px",padding:"14px",background:"#fff",color:"#2f4334",border:"1.5px solid #2f4334",borderRadius:"12px",fontSize:"15px",fontWeight:"600",cursor:"pointer"})}>
                ✍️ {TR_METIN.masa.yalnizElNotu}
              </button>
            )}
            {/* NOTYA-RANDEVU-TARIH-01: randevudan gelindiyse otomatik tarih — SALT-OKUNUR, düzenlenemez. */}
            {randevuTarihIso && !gecmisTarih && (
              <div style={S({marginTop:"14px",padding:"10px 12px",background:"#ECFDF5",border:"1px solid #6EE7B7",borderRadius:"10px",fontSize:"12px",color:"#065F46"})}>
                📅 Bu muayene randevu saatiyle kaydedilecek: <strong>{new Date(randevuTarihIso).toLocaleString("tr-TR", { dateStyle: "long", timeStyle: "short" })}</strong>
              </div>
            )}
            {/* NOTYA-GECMIS-MUAYENE-01: geçmiş veri girişi/test için opsiyonel geçmiş tarih — boş
                bırakılırsa hiçbir şey değişmez, not her zamanki gibi şimdiki tarihle kaydedilir. */}
            <div style={S({marginTop:"14px",padding:"10px 12px",background:"#F6F0E4",border:"1px dashed #c9bfa9",borderRadius:"10px"})}>
              <label style={S({display:"block",fontSize:"12px",fontWeight:"600",color:"#3b2e24",marginBottom:"6px"})}>
                📅 Geçmişe dönük tarih <span style={S({fontWeight:"400",color:"#8b7d70"})}>(opsiyonel — geçmiş kayıt girişi için)</span>
              </label>
              {/* NOTYA-TARIH-TR-01: gg.aa.yyyy + SS:DD whatever the browser locale (native datetime-local painted mm/dd/yyyy). */}
              <TrTarihSaatGirdisi value={gecmisTarih} ariaLabel="Geçmişe dönük tarih"
                enGec={(() => { const d = new Date(Date.now() - 60000); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0,16) })()}
                onChange={setGecmisTarih}
                style={S({minWidth:0,maxWidth:"100%",minHeight:"40px",padding:"8px 10px",border:"1.5px solid #e5ddd0",borderRadius:"8px",fontSize:"13px",color:"#3b2e24",background:"#fff",boxSizing:"border-box"})} />
              {gecmisTarih && (
                <div style={S({fontSize:"11px",color:"#2f4334",marginTop:"6px"})}>
                  Bu muayene {new Date(gecmisTarih).toLocaleDateString("tr-TR")} tarihiyle kaydedilecek — 
                  <span onClick={()=>setGecmisTarih("")} style={S({textDecoration:"underline",cursor:"pointer",marginLeft:"4px"})}>temizle</span>
                </div>
              )}
            </div>
            {/* NOTYA-SES-01: hazır ses kaydı yükle — telefonda kaydedilen ya da kayıt başlatılmayı
                unutulan muayeneler için aynı Ayşe Kaya SOAP motoru. Ses, transkript sonrası silinir. */}
            <div style={S({textAlign:"center",margin:"14px 0 6px",color:"#8b7d70",fontSize:"12px"})}>ya da</div>
            <label style={S({display:"block",width:"100%",padding:"13px",background:sesYukleniyor?"#e8ede6":"#F6F0E4",color:"#3b2e24",border:"1.5px dashed #c9bfa9",borderRadius:"12px",fontSize:"14px",fontWeight:"600",cursor:sesYukleniyor?"default":"pointer",textAlign:"center",boxSizing:"border-box"})}>
              {sesYukleniyor ? "⏳ Ses çözümlüyor ve not üretiliyor… birkaç dakika sürebilir, sayfayı kapatmayın" : "📁 Ses dosyası yükle (m4a / mp3 / wav)"}
              <input type="file" accept="audio/*,.m4a,.mp3,.wav,.aac,.ogg" style={{display:"none"}} disabled={sesYukleniyor}
                onChange={(e)=>{const f=e.target.files?.[0]; if(f) sesDosyasiIsle(f); e.target.value=""}} />
            </label>
            {sesHata && <div style={S({marginTop:"8px",color:"#DC2626",fontSize:"13px"})}>{sesHata}</div>}
          </div>
        )}

        {step === "recording" && (
          <div className="notya-grid-yigin notya-seans-cek" style={S({display:"grid",gridTemplateColumns:oneriPaneli?"minmax(0,1.15fr) minmax(240px,0.85fr)":"minmax(0,1fr)",gap:"16px",alignItems:"start"})}>
          <SeansKayitKarti sinif="notya-seans-kayit" aktif={isRecordingVoice} sure={fmt(seconds)}
            durum={<>{isRecordingVoice ? "Kayıt devam ediyor" : seconds > 0 ? "Kayıt duraklatıldı" : "Kayıt başlamadı — 🎤 Sesle Dikte Et'e basın"} · {SPECIALTIES.find(s=>s.id===specialty)?.label} · üst sınır {kayitHedefDk} dk</>}>

            {/* Voice recording button */}
            <div style={S({display:"flex",alignItems:"center",justifyContent:"center",gap:"10px",marginBottom:"14px"})}>
              <button onClick={toggleVoice}
                style={S({padding:"10px 20px",background:isRecordingVoice?"#DC2626":"#2f4334",color:"#fff",border:"none",borderRadius:"20px",fontSize:"13px",fontWeight:"600",cursor:"pointer",display:"flex",alignItems:"center",gap:"6px"})}>
                {isRecordingVoice ? "⏹ Sesi Durdur" : "🎤 Sesle Dikte Et"}
              </button>
              {isRecordingVoice && <span style={S({fontSize:"12px",color:"#DC2626",animation:"pulse 1s infinite"})}>● Dinliyor...</span>}
            </div>

            {sureUyari && !sureDoldu && (
              <div style={S({background:"#FEF3C7",border:"1px solid #F59E0B",borderRadius:"10px",padding:"10px 12px",marginBottom:"12px",fontSize:"13px",color:"#92400E",display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap"})}>
                <span>⏱️ Kayıt {Math.max(1, Math.ceil((kayitHedefDk * 60 - seconds) / 60))} dakika içinde duracak.</span>
                {kayitHedefDk < KAYIT_TAVAN_DK
                  ? <button type="button" onClick={sureUzat} style={S({background:"#F59E0B",border:"none",color:"#1F2937",borderRadius:"8px",padding:"6px 12px",fontSize:"13px",fontWeight:"700",cursor:"pointer"})}>+30 dk uzat</button>
                  : <span>(en fazla {KAYIT_TAVAN_DK} dk)</span>}
              </div>
            )}
            {sureDoldu && (
              <div style={S({background:"#FEF3C7",border:"1px solid #F59E0B",borderRadius:"10px",padding:"10px 12px",marginBottom:"12px",fontSize:"13px",color:"#92400E",display:"flex",alignItems:"center",gap:"10px",flexWrap:"wrap"})}>
                <span>⏱️ {kayitHedefDk} dakikalık süre doldu, dikte durdu. Yazılanlar aşağıda duruyor — "Seansı Bitir → Not Oluştur"a basabilirsiniz.</span>
                {kayitHedefDk < KAYIT_TAVAN_DK && <button type="button" onClick={sureUzat} style={S({background:"#F59E0B",border:"none",color:"#1F2937",borderRadius:"8px",padding:"6px 12px",fontSize:"13px",fontWeight:"700",cursor:"pointer"})}>+30 dk uzat, sonra 🎤</button>}
              </div>
            )}
            {kayitDurdu && !sureDoldu && (
              <div style={S({background:"#FEE2E2",border:"1px solid #DC2626",borderRadius:"10px",padding:"10px 12px",marginBottom:"12px",fontSize:"13px",color:"#991B1B",fontWeight:"600"})}>
                ⚠️ Kayıt durdu — mikrofon dinlemeyi bıraktı. Devam etmek için "🎤 Sesle Dikte Et"e tekrar basın. Yazılanlar kaybolmadı.
              </div>
            )}

            <div style={S({fontSize:"13px",fontWeight:"500",color:"#3b2e24",marginBottom:"8px"})}>
              Seans notları <span style={S({color:"#DC2626"})}>*</span>
              <span style={S({fontSize:"11px",color:"#8b7d70",marginLeft:"8px",fontWeight:"400"})}>Sesle veya yazarak girin</span>
            </div>
            <textarea value={transcript} onChange={e=>setTranscript(e.target.value)}
              placeholder={"Muayene bulgularını buraya yazın...\n\nÖrnek: 7 yaşında erkek hasta, 3 gündür devam eden ateş şikayeti var. Ateş 38.8°C. Boğaz kırmızı, tonsiller hiperemik..."}
              style={S({width:"100%",minHeight:"180px",padding:"12px",border:"1.5px solid #e5ddd0",borderRadius:"10px",fontSize:"16px",fontFamily:CHROME_FONT.sans,resize:"vertical",marginBottom:"16px",color:"#3b2e24",lineHeight:"1.6",outline:"none",boxSizing:"border-box"})}
            />
            <SeansEylemSatiri sinif="notya-seans-aksiyon" vazgecMetni="İptal"
              onVazgec={()=>{dikteHamRef.current="";dikteMetniRef.current="";istenenKayitRef.current=false;stopTimer();recognitionRef.current?.stop();setIsRecordingVoice(false);setStep("setup");setSeconds(0);setTranscript("");setKayitHedefDk(KAYIT_VARSAYILAN_DK);uyariCalindiRef.current=false;setSureUyari(false);setSureDoldu(false);setKayitDurdu(false)}}
              bitirMetni="⏹ Seansı Bitir → Not Oluştur" onBitir={() => void seansiBitir()} bitirPasif={!transcript.trim() && !elNotu} />
            {/* ESNEK-MUAYENE-A: the doctor's handwritten pages are a source of this note (with or without dictation). */}
            {patientId && (
              <div style={S({display:"flex",alignItems:"center",justifyContent:"center",gap:"10px",marginTop:"12px",flexWrap:"wrap"})}>
                <button type="button" onClick={() => void elNotuBaslat()} style={S({padding:"10px 16px",background:"#fff",color:"#2f4334",border:"1.5px solid #2f4334",borderRadius:"20px",fontSize:"13px",fontWeight:"600",cursor:"pointer"})}>✍️ {TR_METIN.elNotuEkle}</button>
                {elNotu && <span style={S({fontSize:"12px",color:"#2f4334"})}>{TR_METIN.okundu}: {elNotu.sayfa} {TR_METIN.sayfalar}{elNotu.acik ? ` · ${TR_METIN.dogrula.baslik}: ${elNotu.acik}` : ''}</span>}
              </div>
            )}
            <div style={S({textAlign:"center",marginTop:"10px",fontSize:"11px",color:"#8b7d70"})}>
              Notları yazdıktan sonra "Seansı Bitir" butonuna basın
            </div>
          </SeansKayitKarti>
          {oneriPaneli && (
          <MuayeneCekListesi
            acikRenk
            maddeler={muayeneCekListesi(cekGirdi)}
            isaretler={cekIsaret}
            onToggle={(id) => {
              const sonraki = { ...cekIsaret, [id]: !cekIsaret[id] }
              setCekIsaret(sonraki)
              cekListeYaz(patientId, sonraki)
            }}
          />
          )}
          </div>
        )}

        {step === "ekler" && ekSeansRef.current && (
          <MuayeneEklerAdimi
            sessionId={ekSeansRef.current.id}
            patientId={patientId || ""}
            transcript={transcript}
            pediatrik={specialty === "pediatri"}
            hata={error}
            onDevam={(payload) => { void processSession(payload) }}
          />
        )}

        {step === "processing" && (
          <SeansIsleniyorKarti baslik="Yapay zekâ notu oluşturuyor" alt="30-60 saniye..." />
        )}

        {step === "done" && note && (
          <div style={S({background:"#faf6ee",border:"1px solid rgba(58,44,34,0.08)",borderRadius:"20px",padding:"24px"})}>
            <div style={S({display:"flex",alignItems:"center",gap:"10px",marginBottom:"20px",paddingBottom:"16px",borderBottom:"1px solid #e5ddd0"})}>
              <div style={S({fontSize:"24px"})}>✅</div>
              <div>
                <div style={S({fontSize:"16px",fontWeight:"600",color:"#3b2e24"})}>Not Hazır</div>
                <div style={S({fontSize:"12px",color:"#8b7d70"})}>Yapay zekâ güveni: %{Math.round(((note.ai_confidence as number)||0.9)*100)}</div>
              </div>
            </div>
            {/* NOTYA-BASLIK-01: Anamnez bölümleri kendi başlıklarıyla (Şikayet, Şikayetin Hikayesi, Özgeçmiş...) */}
            {anamnezParcala(String((note as Record<string, unknown>).content_subjektif || '')).map((b, bi) => (
              <div key={'anm' + bi} style={S({marginBottom:"14px"})}>
                <div style={S({fontSize:"10px",fontWeight:"600",color:"#2f4334",textTransform:"uppercase",letterSpacing:".5px",marginBottom:"5px"})}>{b.baslik}</div>
                <div style={S({fontSize:"13px",color:"#3b2e24",lineHeight:"1.6",whiteSpace:"pre-wrap",background:"#F6F0E4",borderRadius:"10px",padding:"12px"})}>{b.metin}</div>
              </div>
            ))}
            {fizikParcala(motorAfisiTemizle(String((note as Record<string, unknown>).content_objektif || ''))).map((b, bi) => (
              <div key={'fm' + bi} style={S({marginBottom:"14px"})}>
                <div style={S({fontSize:"10px",fontWeight:"600",color:"#059669",textTransform:"uppercase",letterSpacing:".5px",marginBottom:"5px"})}>{b.baslik}</div>
                <div style={S({fontSize:"13px",color:"#3b2e24",lineHeight:"1.6",whiteSpace:"pre-wrap",background:"#F6F0E4",borderRadius:"10px",padding:"12px"})}>{b.metin}</div>
              </div>
            ))}
            {([
              {label:"Tanı",key:"content_degerlendirme",color:"#D97706"},
              {label:"Tedavi",key:"content_plan",color:"#7C3AED"},
            ] as {label:string;key:string;color:string}[]).filter(s=>(note as Record<string,unknown>)[s.key]).map(section=>(
              <div key={section.key} style={S({marginBottom:"14px"})}>
                <div style={S({fontSize:"10px",fontWeight:"600",color:section.color,textTransform:"uppercase",letterSpacing:".5px",marginBottom:"5px"})}>{section.label}</div>
                <div style={S({fontSize:"13px",color:"#3b2e24",background:"#F6F0E4",borderRadius:"8px",padding:"10px 12px",lineHeight:"1.6"})}>{String((note as Record<string,unknown>)[section.key])}</div>
              </div>
            ))}
            {Array.isArray(note.kritik_bulgular) && (note.kritik_bulgular as string[]).length > 0 && (
              <div style={S({background:"#FEF9E7",borderRadius:"10px",padding:"12px",marginBottom:"14px",border:"1px solid #F5D97E"})}>
                <div style={S({fontSize:"12px",fontWeight:"600",color:"#92700A",marginBottom:"4px"})}>💡 Dikkate almayı düşünür müsünüz?</div>
                {(note.kritik_bulgular as string[]).map((b,i)=><div key={i} style={S({fontSize:"12px",color:"#6B5306"})}>• {b}</div>)}
              </div>
            )}
            {!!note.takip_suresi && (
              <div style={S({fontSize:"13px",color:"#3b2e24",background:"#e8ede6",borderRadius:"8px",padding:"10px 12px",marginBottom:"14px"})}>
                📅 <strong>Takip:</strong> {String(note.takip_suresi)}
              </div>
            )}
            <div style={S({display:"flex",gap:"10px",marginTop:"8px"})}>
              {/* NOTYA-ONAY-DONUS-01: "Not Revizyonu" genel kuyruğa atıyordu — notu orada aramak
                  gerekiyordu. Not kimliği varsa doğrudan O notun muayene formuna gider. */}
              <button onClick={()=>router.push(note?.id ? muayeneFormuYolu(String(note.id)) : INCELEME_KUYRUGU_YOLU)}
                style={S({flex:1,padding:"14px",background:"#F1F5F9",color:"#3b2e24",border:"none",borderRadius:"10px",fontSize:"14px",fontWeight:"600",cursor:"pointer"})}>
                Not Revizyonu
              </button>
              <button onClick={notuOnayla} disabled={onayDurumu==="gonderiliyor"}
                style={S({flex:1,padding:"14px",background:onayDurumu==="onaylandi"?"#16A34A":"#2f4334",color:"#fff",border:"none",borderRadius:"10px",fontSize:"14px",fontWeight:"600",cursor:onayDurumu==="gonderiliyor"?"default":"pointer",opacity:onayDurumu==="gonderiliyor"?0.7:1})}>
                {onayDurumu==="gonderiliyor"?"Onaylanıyor…":onayDurumu==="onaylandi"?"✓ Onaylandı":"Notu Onayla"}
              </button>
            </div>
            {onayHata && <div style={S({marginTop:"8px",color:"#DC2626",fontSize:"13px",textAlign:"center"})}>{onayHata}</div>}
            {oneriPaneli && cekDogrulama && (
              <div style={S({marginTop:"16px"})}>
                <MuayeneCekListesi
                  acikRenk
                  maddeler={muayeneCekListesi(cekGirdi)}
                  isaretler={cekIsaret}
                  dogrulama={cekDogrulama}
                  onToggle={() => { /* not üretildikten sonra kilit */ }}
                />
              </div>
            )}
          </div>
        )}
      {elNotuAcik && patientId && elNotuSeans && (
        <ElNotuYakala metin={TR_METIN} getir={trGetir} api={TR_API} patientId={patientId} sessionId={elNotuSeans} kanal="kamera"
          onKapat={() => setElNotuAcik(false)}
          onTamam={(s: ElNotuSonucu) => { setElNotuAcik(false); setElNotu((e) => ({ sayfa: (e?.sayfa || 0) + s.okunan, acik: s.acik })) }} />
      )}
    </SeansSayfasi>
  )
}
