"use client"
export const dynamic = "force-dynamic"
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Conversation } from '@/components/AsistanConversation'
import { useMaliKompakt } from '@/components/mali/MaliChrome'
import { SES_CALAR } from '@/lib/asistan/sesCalar'
import { CHROME_RENK, CHROME_FONT, CHROME_FONT_HREF } from '@/lib/doktor/chromeTheme'
// NOTYA-ASISTAN-GERI-01 (Kaan, 2026-12-08): Derya SES ifadesi bir uygulama geri bildirimiyse OTOMATİK
// yakalanır (ayrı buton yok). Kilitli ses yoluna DOKUNULMAZ — ElevenLabs'in zaten verdiği kullanıcı mesajını
// (onMessage) pure sınıflandırıcıdan geçirir; geri bildirimse onay gösterir ve kilitsiz gözlem ucuna iletir.
import GeriBildirimOnay from '@/components/asistan/GeriBildirimOnay'
import { geriBildirimMi, geriBildirimSesIlet } from '@/lib/asistan/geriBildirim/istemci'

// supabase: init inside async functions only
type CS = 'idle'|'connecting'|'listening'|'speaking'|'error'
type Msg = { id: string; role: 'user'|'ai'; text: string }
type AC = Awaited<ReturnType<typeof Conversation.startSession>>

const DERYA = { name: 'Uzman Derya Yılmaz', title: 'Mali Müşavirlik Asistanı', avatar: '/derya-avatar.png' }
// İlk selam: TTS "Uzm." kısaltmasını "uzem" gibi okumasın diye tam "Uzman" yazılır.
const DERYA_ILK_SELAM = 'Merhaba. Ben Uzman Derya Yılmaz, Mali Müşavirlik Yapay Zeka Asistanınızım. Size nasıl yardımcı olabilirim?'
const R = CHROME_RENK

export default function MaliAsistanPage() {
  const router = useRouter()
  // NOTYA-MALI-KABUK-01: keep the shared sidebar, let this immersive voice canvas own the rest of the viewport
  // (same deal the doctor /asistan voice page gets).
  useMaliKompakt(true)
  const [status, setStatus] = useState<CS>('idle')
  const [messages, setMessages] = useState<Msg[]>([])
  const [errorMsg, setErrorMsg] = useState('')
  const [token, setToken] = useState<string|null>(null)
  const [onay, setOnay] = useState(false)
  const tokenRef = useRef<string|null>(null)
  const convRef = useRef<AC|null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  // NOTYA-MALI-SES-SAFARI-01: a page-owned AudioContext unlocked on the user gesture (see sesKilidiAc).
  const audioCtxRef = useRef<AudioContext|null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const raw = localStorage.getItem(Object.keys(localStorage).find(k=>k.includes('auth-token'))||'')
    const session = raw ? JSON.parse(raw) : null
    if (!session?.access_token) { router.push('/giris/mali'); return }
    setToken(session.access_token)
    tokenRef.current = session.access_token
    return () => { void endConv() }
  }, [])

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  function addMsg(role: 'user'|'ai', text: string) {
    if (!text?.trim()) return
    setMessages(p => [...p, { id: Date.now()+'-'+Math.random(), role, text: text.trim() }])
    // NOTYA-ASISTAN-GERI-01: yalnız MÜŞAVİRİN kendi söylediği (role=user) ifade — Derya'nın cevabı değil —
    // pure sınıflandırıcıdan geçer. Geri bildirimse onay gösterilir + kilitsiz gözlem ucuna iletilir
    // (yazım + Telegram orada). Ses davranışı değişmez; kilitli hiçbir dosya çağrılmaz. KVKK: yalnız kendi sözü.
    if (role === 'user' && geriBildirimMi(text)) {
      setOnay(true)
      const t = tokenRef.current
      if (t) {
        void geriBildirimSesIlet(
          (url, init) => fetch(url, { ...init, headers: { ...(init.headers as Record<string,string>), Authorization: 'Bearer ' + t } }),
          '/api/mali/feedback/gozlem',
          { metin: text.trim(), ekran: '/asistan/mali' },
        )
      }
    }
  }

  async function endConv() {
    const conv = convRef.current; convRef.current = null
    if (conv) try { await conv.endSession() } catch {}
  }

  /**
   * NOTYA-MALI-SES-SAFARI-01 — fix for the desktop (Safari) two-way-audio bug.
   * The old flow did `await fetch(signed-url)` BEFORE startSession, so by the time the SDK created its
   * AudioContext the user-gesture token was spent and Safari left the context suspended — breaking BOTH
   * Derya's playback AND the mic worklet (same context). This runs SYNCHRONOUSLY inside the click
   * gesture (before any await): it resumes a page-owned AudioContext (+ a silent tick) and pre-grants
   * the mic, so audio is unlocked for the whole session on Safari/desktop as well as Android/mobile.
   */
  async function sesKilidiAc() {
    try {
      const Ctor = (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext })
      const AC2 = Ctor.AudioContext || Ctor.webkitAudioContext
      if (AC2) {
        if (!audioCtxRef.current) audioCtxRef.current = new AC2()
        await audioCtxRef.current.resume()
        // A silent tick keeps Safari's audio output unlocked for subsequently-created contexts.
        const buf = audioCtxRef.current.createBuffer(1, 1, audioCtxRef.current.sampleRate)
        const src = audioCtxRef.current.createBufferSource()
        src.buffer = buf; src.connect(audioCtxRef.current.destination); src.start(0)
      }
    } catch { /* non-fatal */ }
    try {
      // Pre-grant the mic inside the gesture so the SDK's later getUserMedia needs no fresh gesture.
      const s = await navigator.mediaDevices.getUserMedia({ audio: true })
      s.getTracks().forEach(t => t.stop())
    } catch { /* permission handled by the SDK path too */ }
  }

  async function startConv() {
    if (!token) { router.push('/giris/mali'); return }
    await endConv()
    setStatus('connecting'); setErrorMsg(''); setMessages([])
    // Unlock audio/mic FIRST, in the gesture context, before any network await (Safari requirement).
    await sesKilidiAc()
    try {
      const r = await fetch('/api/asistan/mali-signed-url', { headers: { Authorization: 'Bearer ' + token } })
      if (!r.ok) { const b = await r.json().catch(() => ({})); throw new Error((b as {error?:string}).error || 'Sunucu hatası: ' + r.status) }
      const body = await r.json()
      const signed_url = body.signed_url as string
      if (!signed_url) throw new Error('Bağlantı adresi alınamadı')
      // NOTYA-DERYA-SES-BEYIN-01: when mali-signed-url minted a Custom-LLM token, hand it to the agent as
      // customLlmExtraBody (same as the doctor path) so Derya's voice is driven by OUR mali brain. Absent → hosted.
      const tekBeyin = Boolean(body.tek_beyin && body.notya_jeton)
      const conv = await Conversation.startSession({
        signedUrl: signed_url, connectionType: 'websocket',
        ...SES_CALAR,
        ...(tekBeyin ? { customLlmExtraBody: { notya_jeton: body.notya_jeton as string } } : {}),
        overrides: {
          agent: {
            language: 'tr',
            // NOTYA-MALI-SES-UZMAN-01: ilk selamda "Uzm." kısaltması yerine tam "Uzman" söylesin.
            firstMessage: DERYA_ILK_SELAM,
          },
          tts: { voiceId: body.voice_id as string },
        },
        // Single greeting: the agent speaks its own opening (arrives via onMessage). No client-injected
        // duplicate bubble here (NOTYA-MALI-SES-TEKSELAM-01 — was a double greeting).
        onConnect: () => { setStatus('listening'); setErrorMsg('') },
        onDisconnect: (d: { reason: string; message?: string }) => {
          convRef.current = null
          if (d.reason === 'error') { setErrorMsg(d.message || 'Bağlantı kesildi'); setStatus('error') }
          else setStatus('idle')
        },
        onError: (m: string) => { setErrorMsg(m); setStatus('error') },
        onMessage: ({ message, role }: {message:string;role:string}) => { addMsg(role==='user'?'user':'ai', message) },
        onModeChange: ({ mode }: {mode:string}) => { setStatus(mode==='speaking'?'speaking':'listening') },
        onStatusChange: ({ status: s }: {status:string}) => {
          if (s === 'connecting') setStatus('connecting')
          if (s === 'connected') setStatus('listening')
        }
      })
      convRef.current = conv
    } catch (e: unknown) { setErrorMsg(e instanceof Error ? e.message : String(e)); setStatus('error'); convRef.current = null }
  }

  const isActive = ['connecting','listening','speaking'].includes(status)
  const label = { idle:'Konuşmak için dokunun', connecting:'Bağlanıyor...', listening:'Dinliyor — konuşun', speaking:'Uzman Derya konuşuyor...', error:'Tekrar deneyin' }[status]

  const Avatar = ({ size }: { size: number }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={DERYA.avatar} alt={DERYA.name} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0, border: `1px solid ${R.border}` }} />
  )

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link rel='stylesheet' href={CHROME_FONT_HREF} />
      <div style={{height:'100%',minHeight:0,background:R.cream,display:'flex',flexDirection:'column',fontFamily:CHROME_FONT.sans,color:R.ink,overflow:'hidden',userSelect:'none',position:'relative'}}>
      <style>{'@keyframes bounce{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-5px)}}'}</style>
      {/* NOTYA-ASISTAN-GERI-01: geri bildirim yakalanınca küçük onay satırı (kilitli ses motorundan bağımsız). */}
      <div style={{position:'absolute',insetInlineStart:0,insetInlineEnd:0,insetBlockStart:12,display:'flex',justifyContent:'center',zIndex:50,pointerEvents:'none',paddingInline:12}}>
        <GeriBildirimOnay acik={onay} onKapat={() => setOnay(false)} arka={R.pine} />
      </div>
      <div style={{padding:'12px 16px',display:'flex',alignItems:'center',gap:'12px',borderBottom:`1px solid ${R.border}`,background:R.paper}}>
        <div onClick={() => { void endConv(); router.push('/dashboard/mali') }} style={{color:R.muted,cursor:'pointer',fontSize:'24px',padding:'4px'}}>&#8249;</div>
        <div style={{flex:1}}>
          <div style={{fontSize:'15px',fontWeight:600,color:R.ink,fontFamily:CHROME_FONT.serif}}>{DERYA.name}</div>
          <div style={{fontSize:'11px',color:R.muted}}>{DERYA.title}</div>
        </div>
        <Avatar size={34} />
      </div>
      <div style={{flex:1,overflowY:'auto',padding:'16px',display:'flex',flexDirection:'column',gap:'10px'}}>
        {messages.length===0 && status==='idle' && (
          <div style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:'12px'}}>
            <Avatar size={288} />
            <div style={{fontSize:'17px',fontWeight:600,color:R.ink,fontFamily:CHROME_FONT.serif}}>{DERYA.name}</div>
            <div style={{fontSize:'13px',color:R.muted}}>{DERYA.title}</div>
            <div style={{fontSize:'12px',color:R.muted,marginTop:'8px',textAlign:'center',maxWidth:'280px',lineHeight:'1.6'}}>Sesli görüşme — beyan takvimi, eksik belgeler ve mükellefleriniz için Uzman Derya'ya sorun.</div>
          </div>
        )}
        {messages.map(msg => (
          <div key={msg.id} style={{display:'flex',justifyContent:msg.role==='user'?'flex-end':'flex-start',alignItems:'flex-end',gap:'8px'}}>
            {msg.role==='ai' && <Avatar size={28} />}
            <div style={{maxWidth:'78%',padding:'10px 14px',fontSize:'14px',lineHeight:'1.55',borderRadius:msg.role==='user'?'16px 16px 3px 16px':'16px 16px 16px 3px',background:msg.role==='user'?R.pine:R.paper,color:msg.role==='user'?'#fff':R.ink,border:msg.role==='user'?'none':`1px solid ${R.border}`}}>{msg.text}</div>
          </div>
        ))}
        {status==='connecting' && (
          <div style={{display:'flex',alignItems:'flex-end',gap:'8px'}}>
            <Avatar size={28} />
            <div style={{padding:'12px 16px',background:R.paper,border:`1px solid ${R.border}`,borderRadius:'16px 16px 16px 3px',display:'flex',gap:'5px',alignItems:'center'}}>
              {[0,1,2].map(i => <div key={i} style={{width:'6px',height:'6px',borderRadius:'50%',background:R.muted,animation:'bounce 1.2s ease-in-out '+(i*.2)+'s infinite'}} />)}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>
      <div style={{padding:'16px 16px 24px',display:'flex',flexDirection:'column',alignItems:'center',gap:'12px',borderTop:`1px solid ${R.border}`,background:R.paper}}>
        {errorMsg && <div style={{fontSize:'12px',color:R.warn,background:'rgba(164,91,62,0.1)',padding:'10px 18px',borderRadius:'10px',textAlign:'center',maxWidth:'320px',lineHeight:'1.5'}}>{errorMsg}</div>}
        <div style={{fontSize:'13px',color:R.muted,display:'flex',alignItems:'center',gap:'8px'}}>
          {isActive && <div style={{width:'7px',height:'7px',borderRadius:'50%',background:status==='speaking'?R.gold:status==='connecting'?R.gold:R.pine,boxShadow:'0 0 8px '+(status==='speaking'?R.gold:R.pine)}} />}
          {label}
        </div>
        <div onClick={isActive?()=>void endConv().then(()=>setStatus('idle')):()=>void startConv()} style={{width:'80px',height:'80px',borderRadius:'50%',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'32px',background:isActive?R.pine:R.cream,border:'2px solid '+(isActive?R.pine:R.border),boxShadow:isActive?`0 0 32px ${R.pine}44`:'none',transition:'all .25s',color:'#fff'}}>
          {status==='connecting'?'⏳':status==='speaking'?'🔊':'🎤'}
        </div>
        <div style={{fontSize:'11px',color:R.muted}}>{isActive?'Bitirmek için dokunun':'Konuşmak için dokunun'}</div>
      </div>
    </div>
    </>
  )
}
