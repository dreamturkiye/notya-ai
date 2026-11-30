'use client'

/**
 * MBYS-YARDIMCI-01 — Gün sonu MBYS kuyruğu (e-Nabız aracı içinde).
 * The day's closed visits that still need MBYS entry, the pre-send checks with a fix for each, and the hand-over to
 * the browser helper ("MBYS'ye aktar") with a clipboard copy as the fallback. Notya never calls a Ministry address.
 *
 * SEKRETER-01 (Kaan, 2026-11-30) — "Günün MBYS listesi": for the doctor and for a secretary whose doctor turned on
 * "MBYS bildirimini benim adıma yapabilir", every visit also lists its items (muayene, reçete, rapor, epikriz, …) with a
 * status each (Bekliyor / Aktarıldı / Bildirildi / Hata), one-tap copies of each MBYS field group in MBYS order, who
 * did what ("Dr. X adına, Y tarafından") and the day-end reminder. Without the switch the secretary keeps exactly the
 * old identity-only queue.
 */
import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { useSearchParams } from 'next/navigation'
import { ensureDoctorAccessToken } from '@/lib/doktor/clientAuth'
import { toolsCard, toolsInput, toolsLabel, toolsPrimaryBtn } from '@/lib/doktor/toolsUi'
import { CHROME_FONT, CHROME_RENK } from '@/lib/doktor/chromeTheme'
import {
  MBYS_DURUM_AD,
  MBYS_KAYIT_TURU_AD,
  MBYS_MUAYENE_TURU_ONERI,
  MBYS_VAKA_TURU_ONERI,
  type MbysAyar,
  type MbysDurum,
  type MbysEksik,
  type MbysKayit,
  type MbysKayitTuru,
} from '@/lib/enabiz/mbys/kontrol'
import { MBYS_ADRES, yardimciKuruluMu, yardimciyaGonder } from '@/lib/enabiz/mbys/yardimci'
import { doktorFetch } from '@/lib/doktor/oturumFetch'
import { hekimSec, seciliHekim } from '@/lib/doktor/hekimSecimi'
import { GUNLUK_DURUM_AD, MBYS_SAYI_OLAY, type AlanGrubu, type GunlukDurum, type MbysKalem } from '@/lib/enabiz/mbys/gunlukListe'
import MbysBildirButonu from '@/components/doktor/MbysBildirButonu'

type KimlikOzet = { kayitTuru: MbysKayitTuru | ''; ad: string; soyad: string; cinsiyet: string; dogumTarihi: string; uyruk: string }
type Kalem = { kalem: MbysKalem; ad: string; durum: GunlukDurum; durumAd: string; hataNotu: string; yapan: string; zaman: string }
type Satir = { notId: string; hastaId: string; hastaAd: string; saat: string; durum: MbysDurum; eksikler: MbysEksik[]; kimlik: KimlikOzet; kilit?: boolean; kalemler?: Kalem[] }

const KALEM_RENK: Record<GunlukDurum, { zemin: string; yazi: string }> = {
  bekliyor: { zemin: '#F2EDE3', yazi: '#5E5246' },
  aktarildi: { zemin: '#EAF0FA', yazi: '#2D4A7A' },
  bildirildi: { zemin: '#EEF5EF', yazi: '#2E6E4E' },
  hata: { zemin: '#FBECEC', yazi: '#8C2F2F' },
}
type KimlikForm = KimlikOzet & { tcKimlikNo: string; pasaportNo: string; sahisNo: string }

const API = '/api/doktor/araclar/enabiz/mbys'

const DURUM_RENK: Record<MbysDurum, { zemin: string; yazi: string }> = {
  hazir: { zemin: '#E4F3F1', yazi: CHROME_RENK.pine },
  eksik: { zemin: '#FFF6E5', yazi: '#7A5B1E' },
  aktarildi: { zemin: '#EAF0FA', yazi: '#2D4A7A' },
  kaydedildi: { zemin: '#EEF5EF', yazi: '#2E6E4E' },
}

const sayiDegisti = () => { if (typeof window !== 'undefined') window.dispatchEvent(new Event(MBYS_SAYI_OLAY)) }

function trBugun(): string {
  return new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10)
}
function gunKaydir(gun: string, n: number): string {
  const d = new Date(`${gun}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
function gunAdi(gun: string): string {
  const d = new Date(`${gun}T12:00:00Z`)
  return d.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

async function yetkili(yol: string, init?: RequestInit) {
  const t = await ensureDoctorAccessToken()
  if (!t) throw new Error('Oturum bulunamadı.')
  const r = await doktorFetch(yol, { ...init, headers: { ...(init?.headers || {}), 'Content-Type': 'application/json' }, cache: 'no-store' })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(String(j.error || 'İşlem yapılamadı.'))
  return j
}

const ikincilBtn: CSSProperties = { ...toolsPrimaryBtn(false), width: 'auto', padding: '8px 12px', background: '#fff', color: CHROME_RENK.pine, border: `1px solid ${CHROME_RENK.pine}` }
const linkBtn: CSSProperties = { background: 'none', border: 'none', padding: 0, color: CHROME_RENK.pine, fontWeight: 700, fontSize: 12, textDecoration: 'underline', cursor: 'pointer' }

export default function MbysKuyrugu() {
  // SEKRETER-10: "En eskisine git" links here with ?gun=YYYY-MM-DD.
  const aramaParam = useSearchParams()
  const [gun, setGun] = useState(() => {
    const g = aramaParam?.get('gun') || ''
    return /^\d{4}-\d{2}-\d{2}$/.test(g) && g <= trBugun() ? g : trBugun()
  })
  const [satirlar, setSatirlar] = useState<Satir[]>([])
  const [ayar, setAyar] = useState<MbysAyar | null>(null)
  const [rol, setRol] = useState<'doktor' | 'sekreter'>('doktor')
  const [yukleniyor, setYukleniyor] = useState(false)
  const [hata, setHata] = useState('')
  const [bilgi, setBilgi] = useState<{ notId: string; metin: string } | null>(null)
  const [yardimci, setYardimci] = useState<boolean | null>(null)
  const [ayarAcik, setAyarAcik] = useState(false)
  const [ayarTaslak, setAyarTaslak] = useState<MbysAyar>({ muayeneTuru: '', vakaTuru: '' })
  const [kimlikAcik, setKimlikAcik] = useState<string>('')
  const [kimlikTaslak, setKimlikTaslak] = useState<KimlikForm | null>(null)
  const [mesgul, setMesgul] = useState('')
  const [tamYetki, setTamYetki] = useState(false)
  const [bildirilmemis, setBildirilmemis] = useState(0)
  /** SEKRETER-10: open items relative to TODAY (today + previous 30 days), whatever day is shown. */
  const [genel, setGenel] = useState<{ bugun: number; onceki: { sayi: number; enEskiGun: string | null; gunSiniri: number } } | null>(null)
  const [hekimler, setHekimler] = useState<{ doktorId: string; doktorAdi: string }[]>([])
  const [seciliDr, setSeciliDr] = useState('')
  /** `${notId}:${kalem}` → the field groups being shown. */
  const [gruplar, setGruplar] = useState<Record<string, AlanGrubu[] | 'yukleniyor'>>({})
  const [kopyalanan, setKopyalanan] = useState('')

  const yukle = useCallback(async (g: string) => {
    setYukleniyor(true)
    setHata('')
    try {
      const j = await yetkili(`${API}?gun=${encodeURIComponent(g)}`)
      setSatirlar(Array.isArray(j.satirlar) ? j.satirlar : [])
      setAyar(j.ayar || null)
      // Any staff role counts as staff here (the server already leaves the muayene part out for every non-doctor).
      setRol(j.rol && j.rol !== 'doktor' ? 'sekreter' : 'doktor')
      setTamYetki(j.tamYetki === true)
      setBildirilmemis(Number(j.ozet?.bildirilmemis) || 0)
      setGenel(j.ozet?.onceki ? { bugun: Number(j.ozet.bugun) || 0, onceki: j.ozet.onceki } : null)
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Kuyruk yüklenemedi.')
    } finally {
      setYukleniyor(false)
    }
  }, [])

  useEffect(() => { void yukle(gun) }, [gun, yukle])
  useEffect(() => { void yardimciKuruluMu().then(setYardimci) }, [])
  // A secretary who works for several doctors picks the doctor here too (the same device-wide choice as the menu).
  useEffect(() => {
    if (rol === 'doktor') return
    void (async () => {
      try {
        const r = await doktorFetch('/api/personel/me', { cache: 'no-store' })
        const j = await r.json().catch(() => ({}))
        if (r.ok && Array.isArray(j.hekimler)) { setHekimler(j.hekimler); setSeciliDr(String(j.doktorId || seciliHekim() || '')) }
      } catch { /* single doctor: no selector */ }
    })()
  }, [rol])

  const kalemGuncelle = (notId: string, kalem: MbysKalem, k: Partial<Kalem>) =>
    setSatirlar((l) => l.map((x) => (x.notId === notId && x.kalemler ? { ...x, kalemler: x.kalemler.map((y) => (y.kalem === kalem ? { ...y, ...k } : y)) } : x)))

  /** Status of one item. Every change is written to the audit trail on the server with who did it. */
  const kalemIsaretle = async (s: Satir, k: Kalem, durum: 'aktarildi' | 'bildirildi' | 'hata') => {
    let hataNotu = ''
    if (durum === 'hata') {
      const n = typeof window !== 'undefined' ? window.prompt('MBYS ne dedi? (kısa not, isteğe bağlı)', k.hataNotu || '') : ''
      if (n === null) return
      hataNotu = n
    }
    const anahtar = `${s.notId}:${k.kalem}`
    setMesgul(anahtar)
    setHata('')
    try {
      const j = await yetkili(API, { method: 'POST', body: JSON.stringify({ islem: 'durum', notId: s.notId, kalem: k.kalem, durum, hataNotu }) })
      const yeni = (j.gunlukDurum as GunlukDurum) || (durum === 'bildirildi' ? 'bildirildi' : durum)
      kalemGuncelle(s.notId, k.kalem, { durum: yeni, durumAd: GUNLUK_DURUM_AD[yeni], yapan: String(j.yapan || ''), hataNotu: durum === 'hata' ? hataNotu.trim() : '', zaman: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }) })
      if (k.kalem === 'muayene') {
        const md: MbysDurum = durum === 'bildirildi' ? 'kaydedildi' : durum === 'aktarildi' ? 'aktarildi' : s.durum
        setSatirlar((l) => l.map((x) => (x.notId === s.notId ? { ...x, durum: md } : x)))
      }
      const fark = k.durum !== 'bildirildi' && yeni === 'bildirildi' ? -1 : k.durum === 'bildirildi' && yeni !== 'bildirildi' ? 1 : 0
      setBildirilmemis((b) => Math.max(0, b + fark))
      if (fark) setGenel((g) => (g ? (gun === trBugun() ? { ...g, bugun: Math.max(0, g.bugun + fark) } : { ...g, onceki: { ...g.onceki, sayi: Math.max(0, g.onceki.sayi + fark) } }) : g))
      sayiDegisti()
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Kaydedilemedi.')
    } finally {
      setMesgul('')
    }
  }

  /** Field groups in MBYS order: the muayene from the MBYS record, any other item from the e-Nabız masa. */
  const gruplariAc = async (s: Satir, k: Kalem) => {
    const anahtar = `${s.notId}:${k.kalem}`
    if (gruplar[anahtar]) { setGruplar((g) => { const y = { ...g }; delete y[anahtar]; return y }); return }
    setGruplar((g) => ({ ...g, [anahtar]: 'yukleniyor' }))
    try {
      let liste: AlanGrubu[] = []
      if (k.kalem === 'muayene') {
        const j = await yetkili(`${API}?notId=${encodeURIComponent(s.notId)}`)
        liste = Array.isArray(j.gruplar) ? j.gruplar : []
      } else {
        const j = await yetkili(`/api/doktor/araclar/enabiz?notId=${encodeURIComponent(s.notId)}&tur=${encodeURIComponent(k.kalem)}`)
        const alanlar = j.tur === k.kalem && Array.isArray(j.cikti?.alanlar) ? (j.cikti.alanlar as { etiket: string; deger: string }[]) : []
        if (alanlar.length) {
          const a = alanlar.map((x) => ({ etiket: String(x.etiket), deger: String(x.deger || '') }))
          liste = [{ id: 'muayene', baslik: k.ad, alanlar: a, metin: a.map((x) => `${x.etiket}: ${x.deger || '—'}`).join('\n') }]
        }
      }
      if (!liste.length) throw new Error('Bu kayıt için kopyalanacak alan bulunamadı.')
      setGruplar((g) => ({ ...g, [anahtar]: liste }))
    } catch (e) {
      setGruplar((g) => { const y = { ...g }; delete y[anahtar]; return y })
      setHata(e instanceof Error ? e.message : 'Alanlar yüklenemedi.')
    }
  }

  const kopyala = async (s: Satir, k: Kalem, metin: string, iz: string) => {
    try {
      await navigator.clipboard.writeText(metin)
      setKopyalanan(iz)
      setTimeout(() => setKopyalanan((x) => (x === iz ? '' : x)), 1500)
      // The first copy of a waiting item means it is on its way into MBYS.
      if (k.durum === 'bekliyor') await kalemIsaretle(s, k, 'aktarildi')
    } catch {
      setHata('Panoya kopyalanamadı. Tarayıcınızın pano iznini kontrol edin.')
    }
  }

  const aktar = async (s: Satir) => {
    setMesgul(s.notId)
    setBilgi(null)
    setHata('')
    try {
      const j = await yetkili(`${API}?notId=${encodeURIComponent(s.notId)}`)
      const kayit = j.kayit as MbysKayit | null
      if (!kayit) throw new Error('Bu hasta için MBYS kaydı hazırlanmaz.')
      let panoda = false
      try { await navigator.clipboard.writeText(String(j.metin || '')); panoda = true } catch { panoda = false }
      const yardimciAldi = await yardimciyaGonder(kayit)
      if (!yardimciAldi && !panoda) throw new Error('Kayıt aktarılamadı: yardımcı bulunamadı ve panoya kopyalanamadı.')
      await yetkili(API, { method: 'POST', body: JSON.stringify({ islem: 'durum', notId: s.notId, durum: 'aktarildi' }) })
      setSatirlar((l) => l.map((x) => (x.notId === s.notId ? { ...x, durum: 'aktarildi' } : x)))
      if (s.kalemler) kalemGuncelle(s.notId, 'muayene', { durum: 'aktarildi', durumAd: GUNLUK_DURUM_AD.aktarildi })
      setBilgi({
        notId: s.notId,
        metin: yardimciAldi
          ? `Kayıt yardımcıya aktarıldı (10 dakika geçerli). MBYS sekmesinde “Notya'dan doldur”a basın.${panoda ? ' Metin ayrıca panoya kopyalandı.' : ''}`
          : 'Yardımcı bulunamadı — kayıt metni panoya kopyalandı. MBYS formuna yapıştırabilirsiniz.',
      })
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Aktarılamadı.')
    } finally {
      setMesgul('')
    }
  }

  const kaydettim = async (s: Satir) => {
    setMesgul(s.notId)
    try {
      await yetkili(API, { method: 'POST', body: JSON.stringify({ islem: 'durum', notId: s.notId, durum: 'kaydedildi' }) })
      setSatirlar((l) => l.map((x) => (x.notId === s.notId ? { ...x, durum: 'kaydedildi' } : x)))
      if (bilgi?.notId === s.notId) setBilgi(null)
      sayiDegisti()
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Kaydedilemedi.')
    } finally {
      setMesgul('')
    }
  }

  const kimlikAc = async (s: Satir) => {
    if (kimlikAcik === s.notId) { setKimlikAcik(''); return }
    setKimlikAcik(s.notId)
    const taslak: KimlikForm = { ...s.kimlik, tcKimlikNo: '', pasaportNo: '', sahisNo: '' }
    setKimlikTaslak(taslak)
    try {
      const j = await yetkili(`${API}?notId=${encodeURIComponent(s.notId)}`)
      const k = (j.kayit as MbysKayit | null)?.kimlik
      if (k) setKimlikTaslak({ ...taslak, tcKimlikNo: k.tcKimlikNo, pasaportNo: k.pasaportNo, sahisNo: k.sahisNo })
    } catch { /* boş alanlarla açılır */ }
  }

  const kimlikKaydet = async (s: Satir) => {
    if (!kimlikTaslak) return
    setMesgul(s.notId)
    try {
      await yetkili(API, { method: 'POST', body: JSON.stringify({ islem: 'kimlik', hastaId: s.hastaId, kimlik: kimlikTaslak }) })
      setKimlikAcik('')
      await yukle(gun)
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Kaydedilemedi.')
    } finally {
      setMesgul('')
    }
  }

  const ayarKaydet = async () => {
    try {
      const j = await yetkili(API, { method: 'POST', body: JSON.stringify({ islem: 'ayar', ...ayarTaslak }) })
      setAyar(j.ayar)
      setAyarAcik(false)
      await yukle(gun)
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Ayar kaydedilemedi.')
    }
  }

  const duzelt = (s: Satir, e: MbysEksik) => {
    if (e.duzelt === 'kimlik') return <button type="button" style={linkBtn} onClick={() => void kimlikAc(s)}>Düzelt</button>
    // SEKRETER-DENETIM-2026-11: the note screen is closed to staff (MOBIL-PERSONEL-04) — tell her who fixes it instead of a dead link.
    if (e.duzelt === 'not') return rol === 'doktor'
      ? <a href={`/dashboard/doktor/notlar/${s.notId}`} style={linkBtn}>Notu aç</a>
      : <span style={{ fontSize: 12, color: CHROME_RENK.muted }}>Hekim notta düzeltir</span>
    if (e.duzelt === 'ayar' && rol === 'doktor') {
      return <button type="button" style={linkBtn} onClick={() => { setAyarTaslak(ayar || { muayeneTuru: '', vakaTuru: '' }); setAyarAcik(true) }}>Ayarlar</button>
    }
    return null
  }

  const bekleyen = satirlar.filter((s) => s.durum !== 'kaydedildi').length
  const kt = kimlikTaslak?.kayitTuru || ''

  return (
    <div style={{ maxWidth: 860, margin: '0 auto', padding: '24px 16px 48px' }}>
      <div style={{ fontFamily: CHROME_FONT.serif, fontStyle: 'italic', fontSize: 15, color: '#6d6055', marginBottom: 4 }}>
        <a href="/doktor-tools/enabiz" style={{ color: 'inherit', textDecoration: 'none' }}>Araçlar · e-Nabız</a>
      </div>
      <h1 style={{ margin: 0, fontFamily: CHROME_FONT.serif, fontWeight: 500, fontSize: 30, color: '#2e251d', lineHeight: 1.2 }}>{tamYetki ? 'Günün MBYS listesi' : 'Gün sonu MBYS kuyruğu'}</h1>
      <p style={{ marginTop: 8, color: CHROME_RENK.muted, fontSize: 14, lineHeight: 1.5 }}>
        {tamYetki
          ? <>Hekimin gün içinde onayladığı her muayene, reçete ve rapor buraya kendiliğinden düşer. Akşam her kaydın alanlarını MBYS sırasıyla kopyalayıp MBYS'ye girin, sonra “Bildirildi olarak işaretle”ye dokunun. Notya MBYS'ye kendisi göndermez; MBYS'deki düğmelere siz basarsınız.</>
          : <>Günün kapanmış vizitleri. “MBYS'ye aktar” kaydı tarayıcınızdaki MBYS Yardımcısı'na verir; MBYS'de alanları o doldurur. Sorgula, Kaydet ve diğer bütün MBYS düğmelerine yalnız siz basarsınız.</>}
      </p>

      <div style={{ ...toolsCard, marginTop: 14, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontSize: 13, color: CHROME_RENK.ink }}>
          {yardimci === null ? 'MBYS Yardımcısı denetleniyor…' : yardimci
            ? <><b style={{ color: CHROME_RENK.pine }}>MBYS Yardımcısı kurulu.</b> Aktardığınız kayıt 10 dakika tutulur.</>
            : <><b>MBYS Yardımcısı bu tarayıcıda yok.</b> “MBYS'ye aktar” kaydı panoya metin olarak kopyalar.</>}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {rol === 'doktor' && (
            <button type="button" style={ikincilBtn} onClick={() => { setAyarTaslak(ayar || { muayeneTuru: '', vakaTuru: '' }); setAyarAcik((v) => !v) }}>Ayarlar</button>
          )}
          <a href={MBYS_ADRES} target="_blank" rel="noreferrer" style={{ ...ikincilBtn, textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>MBYS'yi aç</a>
        </div>
      </div>

      {ayarAcik && rol === 'doktor' && (
        <div style={{ ...toolsCard, marginTop: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: CHROME_RENK.pine, marginBottom: 10 }}>Varsayılanlar (her vizit için)</div>
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            <label>
              <span style={toolsLabel}>Muayene türü</span>
              <input list="mbys-muayene-turu" value={ayarTaslak.muayeneTuru} onChange={(e) => setAyarTaslak((a) => ({ ...a, muayeneTuru: e.target.value }))} style={toolsInput} />
              <datalist id="mbys-muayene-turu">{MBYS_MUAYENE_TURU_ONERI.map((o) => <option key={o} value={o} />)}</datalist>
            </label>
            <label>
              <span style={toolsLabel}>Vaka türü</span>
              <input list="mbys-vaka-turu" value={ayarTaslak.vakaTuru} onChange={(e) => setAyarTaslak((a) => ({ ...a, vakaTuru: e.target.value }))} style={toolsInput} />
              <datalist id="mbys-vaka-turu">{MBYS_VAKA_TURU_ONERI.map((o) => <option key={o} value={o} />)}</datalist>
            </label>
          </div>
          <p style={{ fontSize: 12, color: CHROME_RENK.muted, margin: '8px 0 10px' }}>MBYS'deki seçenek adıyla aynı yazın; yardımcı bu metni listede arar.</p>
          <button type="button" onClick={() => void ayarKaydet()} style={{ ...toolsPrimaryBtn(false), width: 'auto' }}>Kaydet</button>
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
        <button type="button" style={ikincilBtn} onClick={() => setGun((g) => gunKaydir(g, -1))} aria-label="Önceki gün">‹</button>
        <div style={{ fontWeight: 700, color: CHROME_RENK.ink, minWidth: 220, textAlign: 'center' }}>{gunAdi(gun)}</div>
        <button type="button" style={ikincilBtn} onClick={() => setGun((g) => gunKaydir(g, 1))} disabled={gun >= trBugun()} aria-label="Sonraki gün">›</button>
        {gun !== trBugun() && <button type="button" style={linkBtn} onClick={() => setGun(trBugun())}>Bugün</button>}
        <input
          type="date"
          aria-label="Tarih seçin"
          value={gun}
          max={trBugun()}
          onChange={(e) => { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) setGun(e.target.value > trBugun() ? trBugun() : e.target.value) }}
          style={{ ...toolsInput, width: 'auto', minHeight: 40, padding: '6px 10px' }}
        />
        {hekimler.length > 1 && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: CHROME_RENK.muted }}>
            Hekim
            <select
              value={seciliDr}
              onChange={(e) => { hekimSec(e.target.value); window.location.reload() }}
              style={{ ...toolsInput, width: 'auto', minHeight: 40, padding: '6px 10px' }}
            >
              {hekimler.map((h) => <option key={h.doktorId} value={h.doktorId}>{h.doktorAdi}</option>)}
            </select>
          </label>
        )}
        {!yukleniyor && satirlar.length > 0 && !tamYetki && <span style={{ marginLeft: 'auto', fontSize: 13, color: CHROME_RENK.muted }}>{bekleyen} vizit MBYS bekliyor</span>}
      </div>

      {tamYetki && !yukleniyor && !hata && satirlar.length > 0 && (
        <div role="status" style={{ marginTop: 12, borderRadius: 12, padding: '10px 14px', fontSize: 14, fontWeight: 700, background: bildirilmemis ? '#FFF6E5' : '#EEF5EF', color: bildirilmemis ? '#7A5B1E' : '#2E6E4E' }}>
          {bildirilmemis
            ? `${gun === trBugun() ? 'Bugün' : gunAdi(gun)} bildirilmemiş ${bildirilmemis} kayıt var.`
            : `${gun === trBugun() ? 'Bugünün' : `${gunAdi(gun)} gününün`} bütün kayıtları bildirildi.`}
        </div>
      )}
      {tamYetki && !yukleniyor && genel && (genel.onceki.sayi > 0 || (gun !== trBugun() && genel.bugun > 0)) && (
        <div role="status" style={{ marginTop: 8, borderRadius: 12, padding: '10px 14px', fontSize: 14, background: '#FFF6E5', color: '#7A5B1E', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ flex: 1, minWidth: 200, fontWeight: 700 }}>
            {[
              gun !== trBugun() && genel.bugun > 0 ? `Bugün bildirilmemiş ${genel.bugun} kayıt` : '',
              genel.onceki.sayi > 0 ? `Önceki günlerden ${genel.onceki.sayi} bildirilmemiş kayıt (son ${genel.onceki.gunSiniri} gün)` : '',
            ].filter(Boolean).join(' · ')}
          </span>
          {genel.onceki.enEskiGun && genel.onceki.enEskiGun !== gun && (
            <button type="button" style={ikincilBtn} onClick={() => setGun(genel.onceki.enEskiGun as string)}>
              En eskisine git ({gunAdi(genel.onceki.enEskiGun)})
            </button>
          )}
          {gun !== trBugun() && <button type="button" style={linkBtn} onClick={() => setGun(trBugun())}>Bugüne dön</button>}
        </div>
      )}

      {hata && <p style={{ color: '#8C2F2F', fontSize: 13 }}>{hata}</p>}
      {yukleniyor && <p style={{ color: CHROME_RENK.muted, fontSize: 13 }}>Yükleniyor…</p>}

      {!yukleniyor && !hata && satirlar.length === 0 && (
        <div style={{ ...toolsCard, marginTop: 12, textAlign: 'center', color: CHROME_RENK.muted, fontSize: 14 }}>
          Bu gün için MBYS'ye girilecek kapanmış vizit yok. Onayladığınız muayene notları burada sıralanır.
        </div>
      )}

      <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
        {satirlar.map((s) => {
          const r = DURUM_RENK[s.durum]
          return (
            <div key={s.notId} style={toolsCard}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: 16, color: CHROME_RENK.ink }}>{s.hastaAd || 'Hasta'}</div>
                  <div style={{ fontSize: 12, color: CHROME_RENK.muted }}>{s.saat ? `Vizit ${s.saat}` : 'Vizit'}{s.kimlik.kayitTuru ? ` · ${MBYS_KAYIT_TURU_AD[s.kimlik.kayitTuru]}` : ''}</div>
                </div>
                <span style={{ background: r.zemin, color: r.yazi, borderRadius: 999, padding: '4px 10px', fontSize: 12, fontWeight: 800 }}>{MBYS_DURUM_AD[s.durum]}</span>
                {s.durum !== 'kaydedildi' && (
                  <button
                    type="button"
                    disabled={s.durum === 'eksik' || mesgul === s.notId}
                    title={s.durum === 'eksik' ? 'Önce eksikleri tamamlayın' : undefined}
                    onClick={() => void aktar(s)}
                    style={{ ...toolsPrimaryBtn(s.durum === 'eksik' || mesgul === s.notId), width: 'auto', padding: '9px 14px' }}
                  >
                    {mesgul === s.notId ? 'Aktarılıyor…' : s.durum === 'aktarildi' ? 'Yeniden aktar' : "MBYS'ye aktar"}
                  </button>
                )}
                {s.durum === 'aktarildi' && !s.kalemler && (
                  <button type="button" disabled={mesgul === s.notId} onClick={() => void kaydettim(s)} style={ikincilBtn}>Kaydettim</button>
                )}
              </div>

              {bilgi?.notId === s.notId && (
                <div style={{ marginTop: 10, background: '#E4F3F1', color: CHROME_RENK.pine, borderRadius: 10, padding: '8px 10px', fontSize: 13 }}>
                  {bilgi.metin} MBYS'de kaydettikten sonra “Kaydettim”e dokunun.
                </div>
              )}

              {s.eksikler.length > 0 && s.durum !== 'kaydedildi' && (
                <ul style={{ margin: '10px 0 0', padding: 0, listStyle: 'none', display: 'grid', gap: 4 }}>
                  {s.eksikler.map((e, i) => (
                    <li key={`${e.alan}-${i}`} style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 13, color: '#7A5B1E', background: '#FFF6E5', borderRadius: 8, padding: '6px 10px' }}>
                      <span style={{ flex: 1 }}>{e.mesaj}</span>
                      {duzelt(s, e)}
                    </li>
                  ))}
                </ul>
              )}

              {s.kalemler && s.kalemler.length > 0 && (
                <ul style={{ margin: '12px 0 0', padding: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
                  {s.kalemler.map((k) => {
                    const anahtar = `${s.notId}:${k.kalem}`
                    const g = gruplar[anahtar]
                    const kr = KALEM_RENK[k.durum]
                    const mesgulMu = mesgul === anahtar
                    return (
                      <li key={k.kalem} style={{ border: `1px solid ${CHROME_RENK.border}`, borderRadius: 12, padding: '10px 12px', background: '#FFFDF8' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 800, fontSize: 14, color: CHROME_RENK.ink, minWidth: 92 }}>{k.ad}</span>
                          <span style={{ background: kr.zemin, color: kr.yazi, borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 800 }}>{k.durumAd}</span>
                          {k.yapan && <span style={{ fontSize: 12, color: CHROME_RENK.muted }}>{k.yapan}{k.zaman ? ` · ${k.zaman}` : ''}</span>}
                          <span style={{ flex: 1 }} />
                          {!s.kilit && (
                            <button type="button" style={ikincilBtn} onClick={() => void gruplariAc(s, k)} aria-expanded={!!g}>
                              {g ? 'Alanları gizle' : 'Alanları kopyala'}
                            </button>
                          )}
                          {!s.kilit && k.durum !== 'bildirildi' && (
                            <button type="button" disabled={mesgulMu} onClick={() => void kalemIsaretle(s, k, 'bildirildi')} style={{ ...toolsPrimaryBtn(mesgulMu), width: 'auto', padding: '8px 12px' }}>
                              Bildirildi olarak işaretle
                            </button>
                          )}
                          {!s.kilit && k.durum !== 'hata' && (
                            <button type="button" disabled={mesgulMu} onClick={() => void kalemIsaretle(s, k, 'hata')} style={{ ...linkBtn, color: '#8C2F2F' }}>Hata</button>
                          )}
                          {k.kalem === 'muayene' && !s.kilit && k.durum !== 'bildirildi' && <MbysBildirButonu notId={s.notId} onayli />}
                        </div>
                        {k.durum === 'hata' && k.hataNotu && <div style={{ marginTop: 6, fontSize: 12.5, color: '#8C2F2F' }}>{k.hataNotu}</div>}
                        {g === 'yukleniyor' && <div style={{ marginTop: 8, fontSize: 13, color: CHROME_RENK.muted }}>Alanlar hazırlanıyor…</div>}
                        {Array.isArray(g) && (
                          <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                            {g.map((grp, gi) => (
                              <div key={`${grp.id}-${gi}`} style={{ background: '#F6F1E6', borderRadius: 10, padding: '8px 10px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                                  <span style={{ fontSize: 12, fontWeight: 800, color: CHROME_RENK.pine }}>{gi + 1}. {grp.baslik}</span>
                                  <span style={{ flex: 1 }} />
                                  <button type="button" style={linkBtn} onClick={() => void kopyala(s, k, grp.metin, `${anahtar}:${gi}`)}>
                                    {kopyalanan === `${anahtar}:${gi}` ? 'Kopyalandı ✓' : 'Grubu kopyala'}
                                  </button>
                                </div>
                                <div style={{ display: 'grid', gap: 4 }}>
                                  {grp.alanlar.map((a, ai) => (
                                    <div key={`${a.etiket}-${ai}`} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13 }}>
                                      <span style={{ color: CHROME_RENK.muted, minWidth: 110, flexShrink: 0 }}>{a.etiket}</span>
                                      <span style={{ flex: 1, color: CHROME_RENK.ink, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{a.deger || '—'}</span>
                                      {a.deger && (
                                        <button type="button" style={{ ...linkBtn, fontSize: 11.5 }} onClick={() => void kopyala(s, k, a.deger, `${anahtar}:${gi}:${ai}`)}>
                                          {kopyalanan === `${anahtar}:${gi}:${ai}` ? '✓' : 'Kopyala'}
                                        </button>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}

              {kimlikAcik === s.notId && kimlikTaslak && (
                <div style={{ marginTop: 12, borderTop: `1px solid ${CHROME_RENK.border}`, paddingTop: 12 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: CHROME_RENK.pine, marginBottom: 8 }}>MBYS kimlik bilgileri</div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                    {(Object.keys(MBYS_KAYIT_TURU_AD) as MbysKayitTuru[]).map((t) => (
                      <button key={t} type="button" onClick={() => setKimlikTaslak((k) => (k ? { ...k, kayitTuru: t, uyruk: t === 'vatandas' ? 'TR' : k.uyruk === 'TR' ? '' : k.uyruk } : k))}
                        style={{ borderRadius: 999, padding: '6px 12px', fontWeight: 700, cursor: 'pointer', border: `1px solid ${kt === t ? CHROME_RENK.pine : CHROME_RENK.border}`, background: kt === t ? CHROME_RENK.pine : '#fff', color: kt === t ? '#FAF8F4' : CHROME_RENK.ink }}>
                        {MBYS_KAYIT_TURU_AD[t]}
                      </button>
                    ))}
                  </div>
                  <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
                    {kt === 'vatandas' && <Alan etiket="T.C. kimlik no" deger={kimlikTaslak.tcKimlikNo} inputMode="numeric" maxLength={11} degis={(v) => setKimlikTaslak((k) => (k ? { ...k, tcKimlikNo: v.replace(/\D/g, '') } : k))} />}
                    {kt === 'yabanci' && <Alan etiket="Pasaport no" deger={kimlikTaslak.pasaportNo} degis={(v) => setKimlikTaslak((k) => (k ? { ...k, pasaportNo: v } : k))} />}
                    {kt === 'vatansiz' && <Alan etiket="Şahıs numarası" deger={kimlikTaslak.sahisNo} degis={(v) => setKimlikTaslak((k) => (k ? { ...k, sahisNo: v } : k))} />}
                    <Alan etiket="Ad" deger={kimlikTaslak.ad} degis={(v) => setKimlikTaslak((k) => (k ? { ...k, ad: v } : k))} />
                    <Alan etiket="Soyad" deger={kimlikTaslak.soyad} degis={(v) => setKimlikTaslak((k) => (k ? { ...k, soyad: v } : k))} />
                    <label>
                      <span style={toolsLabel}>Cinsiyet</span>
                      <select value={kimlikTaslak.cinsiyet} onChange={(e) => setKimlikTaslak((k) => (k ? { ...k, cinsiyet: e.target.value } : k))} style={toolsInput}>
                        <option value="">Seçin</option>
                        <option value="K">Kadın</option>
                        <option value="E">Erkek</option>
                      </select>
                    </label>
                    <Alan etiket="Doğum tarihi" tip="date" deger={kimlikTaslak.dogumTarihi} degis={(v) => setKimlikTaslak((k) => (k ? { ...k, dogumTarihi: v } : k))} />
                    {kt !== 'vatandas' && <Alan etiket="Uyruk (ülke)" deger={kimlikTaslak.uyruk} degis={(v) => setKimlikTaslak((k) => (k ? { ...k, uyruk: v } : k))} />}
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                    <button type="button" disabled={mesgul === s.notId} onClick={() => void kimlikKaydet(s)} style={{ ...toolsPrimaryBtn(mesgul === s.notId), width: 'auto' }}>Kaydet</button>
                    <button type="button" onClick={() => setKimlikAcik('')} style={ikincilBtn}>Vazgeç</button>
                  </div>
                  <p style={{ fontSize: 12, color: CHROME_RENK.muted, margin: '8px 0 0' }}>Bu bilgiler yalnız MBYS aktarımı için şifreli saklanır; hasta kaydınızı değiştirmez.</p>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Alan({ etiket, deger, degis, tip, inputMode, maxLength }: {
  etiket: string
  deger: string
  degis: (v: string) => void
  tip?: string
  inputMode?: 'numeric' | 'text'
  maxLength?: number
}) {
  return (
    <label>
      <span style={toolsLabel}>{etiket}</span>
      <input type={tip || 'text'} value={deger} inputMode={inputMode} maxLength={maxLength} onChange={(e) => degis(e.target.value)} style={toolsInput} autoComplete="off" />
    </label>
  )
}
