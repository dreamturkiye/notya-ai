'use client'
export const dynamic = 'force-dynamic'
/**
 * MALI-DERYA-EYLEM-01 — Derya ile YAZILI sohbet (işlem kartlı agentic yüzey).
 *
 * Sesli yüzey (/asistan/mali) ElevenLabs ağzıyla çalışır ve ses-kilit altındadır; onay kartı
 * gösteremez. Bu yazılı yüzey mali-chat'i kullanır: Derya bir iş önerdiğinde kartını burada
 * gösterir, müşavir Kaydet'e dokununca kayıt gerçekleşir. Türkiye only. Hiçbir ses-kilit dosyasına
 * dokunmaz.
 */
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CHROME_RENK as R, CHROME_FONT } from '@/lib/doktor/chromeTheme'
import { MaliEylemKarti, type MaliOneriKart } from '@/components/mali/MaliEylemKarti'
// NOTYA-ASISTAN-GERI-01 (Kaan, 2026-12-08): yazılı Derya ifadesi geri bildirimse SUNUCUDA (mali-chat)
// yakalanır; burada yalnız onay satırı ("Not aldım…") gösterilir (çift yazımı önlemek için POST yok).
import GeriBildirimOnay from '@/components/asistan/GeriBildirimOnay'
import { geriBildirimMi } from '@/lib/asistan/geriBildirim/istemci'

type Yonlendirme = { etiket: string; yol: string }
type Msg = { id: string; role: 'user' | 'ai'; text: string; oneriler?: MaliOneriKart[]; yonlendirme?: Yonlendirme | null }
type Musteri = { id: string; sirket_adi: string }

export default function DeryaSohbetPage() {
  const router = useRouter()
  const [token, setToken] = useState<string | null>(null)
  const [musteriler, setMusteriler] = useState<Musteri[]>([])
  const [musteriId, setMusteriId] = useState<string>('')
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [gonderiliyor, setGonderiliyor] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [hata, setHata] = useState('')
  const [onay, setOnay] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const raw = localStorage.getItem(Object.keys(localStorage).find((k) => k.includes('auth-token')) || '')
    const s = raw ? JSON.parse(raw) : null
    if (!s?.access_token) { router.push('/giris/mali'); return }
    setToken(s.access_token)
    fetch('/api/mali/musteriler', { headers: { Authorization: 'Bearer ' + s.access_token } })
      .then((r) => r.json()).then((b) => { if (Array.isArray(b.data)) setMusteriler(b.data) }).catch(() => {})
  }, [])

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  async function gonder() {
    const metin = input.trim()
    if (!metin || !token || gonderiliyor) return
    setInput(''); setHata(''); setGonderiliyor(true)
    const myId = Date.now() + '-u'
    setMessages((p) => [...p, { id: myId, role: 'user', text: metin }])
    // NOTYA-ASISTAN-GERI-01: müşavirin kendi yazısı geri bildirimse onay göster (sunucu zaten yazar).
    if (geriBildirimMi(metin)) setOnay(true)
    try {
      const r = await fetch('/api/asistan/mali-chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ message: metin, maliSessionId: sessionId, musteriId: musteriId || null }),
      })
      const b = await r.json().catch(() => ({}))
      if (!r.ok || !b.success) { setHata(b.error || 'Derya şu an yanıt veremiyor.'); setGonderiliyor(false); return }
      const d = b.data
      if (d.maliSessionId) setSessionId(d.maliSessionId)
      setMessages((p) => [...p, { id: Date.now() + '-a', role: 'ai', text: d.speech || '', oneriler: (d.eylemOnerileri as MaliOneriKart[]) || [], yonlendirme: (d.eylemYonlendirme as Yonlendirme | null) || null }])
    } catch { setHata('Bağlantı hatası.') }
    setGonderiliyor(false)
  }

  const musteriAdi = musteriler.find((m) => m.id === musteriId)?.sirket_adi

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, fontFamily: CHROME_FONT.sans, color: R.ink, position: 'relative' }}>
      {/* NOTYA-ASISTAN-GERI-01: geri bildirim onayı (kilitli ses motorundan bağımsız). */}
      <div style={{ position: 'absolute', insetInlineStart: 0, insetInlineEnd: 0, insetBlockStart: 0, display: 'flex', justifyContent: 'center', zIndex: 50, pointerEvents: 'none' }}>
        <GeriBildirimOnay acik={onay} onKapat={() => setOnay(false)} arka={R.pine} />
      </div>
      <div style={{ marginBottom: 10 }}>
        <div style={{ fontFamily: CHROME_FONT.serif, fontStyle: 'italic', fontSize: 14, color: '#6d6055' }}>Mali</div>
        <h1 style={{ fontFamily: CHROME_FONT.serif, fontWeight: 500, fontSize: 26, margin: '0 0 2px', color: '#2e251d' }}>Derya ile yazış</h1>
        <p style={{ fontSize: 13, color: R.muted, margin: 0 }}>Bir iş isteyin — Derya kartını hazırlar, siz onaylayınca kaydeder. (Beyan gönderimi her zaman sizde kalır.)</p>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <span style={{ fontSize: 12, color: R.muted }}>Aktif mükellef:</span>
        <select value={musteriId} onChange={(e) => setMusteriId(e.target.value)} style={{ padding: '6px 10px', borderRadius: 8, border: `1px solid ${R.border}`, fontSize: 13, background: '#fff', color: R.ink }}>
          <option value="">— seçili değil (yalnız yeni mükellef açılabilir) —</option>
          {musteriler.map((m) => <option key={m.id} value={m.id}>{m.sirket_adi}</option>)}
        </select>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, padding: '4px 2px' }}>
        {messages.length === 0 && (
          <div style={{ fontSize: 13, color: R.muted, background: R.paper, border: `1px solid ${R.border}`, borderRadius: 12, padding: 14 }}>
            Örnek: “{musteriAdi ? `${musteriAdi} için KDV beyanını 24’ünde hatırlat` : 'Yeni mükellef ekle: Kaya Ticaret Ltd., vergi no 1234567890'}” ya da “bu müşterinin banka ekstresini eşleştir”.
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id}>
            <div style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
              <div style={{ maxWidth: '82%', padding: '9px 13px', fontSize: 14, lineHeight: 1.55, borderRadius: m.role === 'user' ? '14px 14px 3px 14px' : '14px 14px 14px 3px', background: m.role === 'user' ? R.pine : R.paper, color: m.role === 'user' ? '#fff' : R.ink, border: m.role === 'user' ? 'none' : `1px solid ${R.border}`, whiteSpace: 'pre-wrap' }}>{m.text}</div>
            </div>
            {!!m.oneriler?.length && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
                {m.oneriler.map((o) => <MaliEylemKarti key={o.id} oneri={o} token={token!} />)}
              </div>
            )}
            {/* NOTYA-MALI-REHBER-01: "götür" düğmesi — Derya nereye gidileceğini söyler VE oraya götürür.
                Sessiz yönlendirme yok; kullanıcı dokununca router.push ile ilgili ekrana gider. */}
            {m.role === 'ai' && m.yonlendirme?.yol && (
              <div style={{ marginTop: 8 }}>
                <button
                  onClick={() => router.push(m.yonlendirme!.yol)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', background: R.pine, color: '#fff', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 600, fontSize: 13 }}
                >
                  {m.yonlendirme.etiket} →
                </button>
              </div>
            )}
          </div>
        ))}
        {gonderiliyor && <div style={{ fontSize: 12, color: R.muted }}>Derya düşünüyor…</div>}
        <div ref={endRef} />
      </div>

      {hata && <div style={{ fontSize: 12, color: R.warn, padding: '6px 0' }}>{hata}</div>}
      <div style={{ display: 'flex', gap: 8, paddingTop: 10, borderTop: `1px solid ${R.border}` }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void gonder() } }} placeholder="Derya'ya bir iş verin veya soru sorun…" style={{ flex: 1, padding: '11px 14px', borderRadius: 10, border: `1px solid ${R.border}`, fontSize: 14, background: '#fff', color: R.ink }} />
        <button onClick={() => void gonder()} disabled={gonderiliyor || !input.trim()} style={{ padding: '11px 18px', background: R.pine, color: '#fff', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 600 }}>Gönder</button>
      </div>
    </div>
  )
}
