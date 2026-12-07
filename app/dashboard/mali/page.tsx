'use client'
export const dynamic = "force-dynamic"
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import { getBeyanTakvimi, MEVZUAT_DATABASE } from '@/lib/ai/mevzuatEngine'
import { KonsolBaslik, KonsolBolum, KonsolKart, KonsolButon, IstatIzgara, IstatKart, AracIzgara, AracKart, CHROME_RENK } from '@/components/doktor/konsol/KonsolUI'
import MaliFisildiyor from '@/components/mali/MaliFisildiyor'

// One palette, the doctor app's: pine = primary/positive, gold-amber = caution, warn = alert, ink = neutral text.
const G = CHROME_RENK.ink
const BLUE = CHROME_RENK.pine
const GREEN = CHROME_RENK.pine
const AMBER = '#B4832F'
const RED = CHROME_RENK.warn
const PAPER = CHROME_RENK.paper
const BORDER = CHROME_RENK.border
const SOFT = '#EFE9DC'
const KART_GOLGE = '0 8px 18px rgba(58,44,34,0.045)'

type Stats = {
  toplamBelge: number
  incelemeBekleyen: number
  aktifMusteri: number
  yaklasanBeyan: number
  netKdv: number | null
  buAyBelge: number
}

type SessionNote = {
  id: string
  created_at: string
  notlar: string
  session_type?: string
  vergi_risk_skoru?: number
}

export default function MaliDashboard() {
  const router = useRouter()
  const [user, setUser]       = useState<Record<string,unknown>|null>(null)
  const [stats, setStats]     = useState<Stats>({ toplamBelge:0, incelemeBekleyen:0, aktifMusteri:0, yaklasanBeyan:0, netKdv:null, buAyBelge:0 })
  const [sessionNotes, setSessionNotes] = useState<SessionNote[]>([])
  const [loading, setLoading] = useState(true)
  const [mevzuatSearch, setMevzuatSearch] = useState('')
  const [token, setToken]     = useState<string|null>(null)

  const now   = new Date()
  const donem = now.toISOString().slice(0,7)
  const beyanlar = [
    ...getBeyanTakvimi(now.getFullYear(), now.getMonth()+1),
    ...getBeyanTakvimi(now.getMonth()===11 ? now.getFullYear()+1 : now.getFullYear(), now.getMonth()===11 ? 1 : now.getMonth()+2)
  ]
  const upcoming = beyanlar.filter(b => {
    const [dd,mm,yyyy] = b.son_gun.split('.')
    return (new Date(+yyyy, +mm-1, +dd).getTime() - now.getTime()) / 86400000 <= 7
  }).length

  useEffect(() => {
    const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
    sb.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.push('/giris/mali'); return }
      const tok = session.access_token
      setToken(tok)

      // User profile
      const { data: u } = await sb.from('users').select('*').eq('id', session.user.id).single()
      if (u && !u.onboarding_completed && !u.profession_type) { router.push('/onboarding'); return }
      setUser(u)

      // Parallel data fetch
      const [belgeRes, musterilerRes, sessionRes, kdvRes] = await Promise.all([
        sb.from('mali_belgeler').select('id,inceleme_bekliyor,created_at,musavir_id').eq('musavir_id', session.user.id),
        sb.from('mali_musteriler').select('id').eq('musavir_id', session.user.id),
        sb.from('mali_session_notes').select('id,created_at,notlar,session_type,vergi_risk_skoru').eq('musavir_id', session.user.id).order('created_at',{ascending:false}).limit(5),
        fetch('/api/mali/kdv-ozet?donem='+donem, { headers: { Authorization: 'Bearer '+tok } }).then(r=>r.json()).catch(()=>null)
      ])

      const belgeler  = belgeRes.data || []
      const buAy      = belgeler.filter(b => b.created_at?.startsWith(donem)).length
      const inceleme  = belgeler.filter(b => b.inceleme_bekliyor).length
      const musteriler = musterilerRes.data || []

      setStats({
        toplamBelge:      belgeler.length,
        incelemeBekleyen: inceleme,
        aktifMusteri:     musteriler.length,
        yaklasanBeyan:    upcoming,
        netKdv:           kdvRes?.netKdv ?? null,
        buAyBelge:        buAy
      })
      setSessionNotes((sessionRes.data || []) as SessionNote[])
      setLoading(false)
    })
  }, [])

  const selamla = () => {
    const h = parseInt(new Date().toLocaleString('tr-TR', { timeZone:'Europe/Istanbul', hour:'2-digit', hour12:false }))
    const g = h < 12 ? 'Günaydın' : h < 18 ? 'İyi Günler' : 'İyi Akşamlar'
    return user?.first_name ? g + ' ' + user.first_name + '!' : g + '!'
  }

  const mevzuatEntries = Object.entries(MEVZUAT_DATABASE).filter(([k,v]) =>
    !mevzuatSearch ||
    k.includes(mevzuatSearch.toLowerCase()) ||
    (v as Record<string,string>).kanun?.toLowerCase().includes(mevzuatSearch.toLowerCase()) ||
    (v as Record<string,string>).ozet?.toLowerCase().includes(mevzuatSearch.toLowerCase())
  )

  if (loading) return <div style={{display:'flex',alignItems:'center',justifyContent:'center',padding:'64px 0',color:'#6e6256'}}><div>Yükleniyor...</div></div>

  return (
    <div>
      <div style={{maxWidth:1200,margin:'0 auto',padding:'0 0 8px'}}>

        {/* GREETING */}
        <KonsolBaslik kicker="Mali Müşavir" baslik={selamla()} />

        {/* MALI-FISILTI-01 — proactive whisper (beyan/belge/onay/iş/mevzuat), one most-urgent card */}
        <MaliFisildiyor />

        {/* STATS — from real tables */}
        <div style={{marginBottom:24}}>
          <IstatIzgara>
            <IstatKart etiket="Toplam Belge"      deger={stats.toplamBelge} renk={G}     alt="Tüm dönemler" />
            <IstatKart etiket="Bu Ay"             deger={stats.buAyBelge}   renk={G}     alt={donem} />
            <IstatKart etiket="İnceleme Bekliyor" deger={stats.incelemeBekleyen} renk={stats.incelemeBekleyen>0?RED:GREEN} alt="Onay gerekli" onClick={()=>router.push('/dashboard/mali/review')} />
            <IstatKart etiket="Aktif Müşteri"     deger={stats.aktifMusteri} renk={G}    alt="Kayıtlı müşteri" />
            <IstatKart etiket="Yaklaşan Beyan"    deger={stats.yaklasanBeyan} renk={stats.yaklasanBeyan>0?AMBER:GREEN} alt="7 gün içinde" />
            <IstatKart etiket="Net KDV"           deger={stats.netKdv != null ? stats.netKdv.toLocaleString('tr-TR')+' TL' : '—'} renk={stats.netKdv!=null&&stats.netKdv>0?RED:GREEN} alt={donem+' dönemi'} />
          </IstatIzgara>
        </div>

        {/* QUICK ACTIONS */}
        <div style={{marginBottom:28}}>
          <KonsolBolum baslik="Hızlı Erişim" />
          <AracIzgara min={180}>
            <AracKart baslik="Belge Yükle"      kisa="BY" ikon="📤" renk="#2E7D8A" onClick={()=>router.push('/dashboard/mali/ingestion')} />
            <AracKart baslik="İnceleme Kuyruğu" kisa="İK" ikon="🔍" renk={stats.incelemeBekleyen>0?RED:'#B4832F'} aciklama={stats.incelemeBekleyen>0?`${stats.incelemeBekleyen} belge onay bekliyor`:undefined} onClick={()=>router.push('/dashboard/mali/review')} />
            <AracKart baslik="Belge Arşivi"     kisa="AR" ikon="🗂️" renk="#6D4C7D" onClick={()=>router.push('/dashboard/mali/belgeler')} />
            <AracKart baslik="Mutabakat"        kisa="MT" ikon="⚖️" renk="#2F4334" onClick={()=>router.push('/dashboard/mali/mutabakat')} />
            <AracKart baslik="Müşteriler"       kisa="MÜ" ikon="👥" renk="#30557A" onClick={()=>router.push('/dashboard/mali/musteriler')} />
            <AracKart baslik="Araçlar"          kisa="AÇ" ikon="🧰" renk="#A45B3E" onClick={()=>router.push('/mali-tools')} />
          </AracIzgara>
        </div>

        <div className="main-grid" style={{display:'grid',gap:24}}>

          {/* LEFT: KDV özet + session notes + beyan takvimi */}
          <div>

            {/* KDV MINI CARD */}
            {token && (
              <KonsolKart stil={{marginBottom:20}}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
                  <span style={{fontWeight:700,fontSize:15,color:G}}>KDV Durumu — {donem}</span>
                  <KonsolButon tur="ikincil" stil={{padding:'4px 12px',fontSize:12}} onClick={()=>router.push('/dashboard/mali/aylik-rapor')}>Detay →</KonsolButon>
                </div>
                <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:10}}>
                  {[
                    ['Tahsil',  stats.netKdv != null ? '—' : '—', GREEN],
                    ['İndirilen','—', AMBER],
                    ['Net KDV', stats.netKdv != null ? stats.netKdv.toLocaleString('tr-TR')+' TL' : '—', stats.netKdv!=null&&stats.netKdv>0?RED:GREEN]
                  ].map(([l,v,c])=>(
                    <div key={String(l)} style={{textAlign:'center',padding:'10px 6px',background:SOFT,borderRadius:8}}>
                      <div style={{fontSize:15,fontWeight:800,color:String(c)}}>{String(v)}</div>
                      <div style={{fontSize:11,color:CHROME_RENK.muted,marginTop:2}}>{String(l)}</div>
                    </div>
                  ))}
                </div>
                {stats.incelemeBekleyen > 0 && (
                  <div style={{marginTop:10,padding:'8px 12px',background:'rgba(164,91,62,0.1)',borderRadius:8,fontSize:12,color:RED}}>
                    ⚠️ {stats.incelemeBekleyen} belge onaylanmadan beyan hesabı eksik
                  </div>
                )}
              </KonsolKart>
            )}

            {/* SESSION NOTES */}
            <KonsolBolum baslik="Son Görüşmeler" />
            {sessionNotes.length === 0 ? (
              <KonsolKart stil={{padding:30,textAlign:'center',color:CHROME_RENK.muted,marginBottom:20}}>
                <div style={{fontSize:32,marginBottom:8}}>📝</div>
                <p style={{margin:'0 0 12px',fontSize:14}}>Henüz görüşme notunuz yok</p>
                <KonsolButon onClick={()=>router.push('/session/mali')}>Yeni Görüşme Başlat</KonsolButon>
              </KonsolKart>
            ) : (
              <div style={{display:'flex',flexDirection:'column',gap:8,marginBottom:20}}>
                {sessionNotes.map(n => (
                  <div key={n.id} style={{background:PAPER,borderRadius:14,padding:'12px 16px',boxShadow:KART_GOLGE,border:`1px solid ${BORDER}`,borderInlineStart:'3px solid '+( n.vergi_risk_skoru && n.vergi_risk_skoru>6?RED:n.vergi_risk_skoru&&n.vergi_risk_skoru>3?AMBER:CHROME_RENK.pine)}}>
                    <div style={{display:'flex',justifyContent:'space-between',marginBottom:4}}>
                      <span style={{fontWeight:600,fontSize:13,color:G}}>{(n.session_type||'Görüşme').replace(/_/g,' ')}</span>
                      {n.vergi_risk_skoru && <span style={{fontSize:11,fontWeight:700,color:n.vergi_risk_skoru>6?RED:AMBER}}>Risk {n.vergi_risk_skoru}/10</span>}
                    </div>
                    <div style={{fontSize:12,color:CHROME_RENK.muted}}>{new Date(n.created_at).toLocaleDateString('tr-TR',{day:'2-digit',month:'long',year:'numeric'})}</div>
                    {n.notlar && <div style={{fontSize:12,color:CHROME_RENK.ink,marginTop:4}}>{n.notlar.substring(0,80)}{n.notlar.length>80?'...':''}</div>}
                  </div>
                ))}
                <KonsolButon stil={{alignSelf:'flex-start'}} onClick={()=>router.push('/session/mali')}>+ Yeni Görüşme</KonsolButon>
              </div>
            )}

            {/* BEYAN TAKVİMİ */}
            <KonsolBolum baslik="Beyan Takvimi" />
            <KonsolKart>
              {beyanlar.map((b, i) => {
                const [dd,mm,yyyy] = b.son_gun.split('.')
                const daysLeft = Math.ceil((new Date(+yyyy,+mm-1,+dd).getTime()-now.getTime())/86400000)
                const col = daysLeft<=3?RED:daysLeft<=7?AMBER:GREEN
                return (
                  <div key={i} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'10px 0',borderBottom:i<beyanlar.length-1?`1px solid ${BORDER}`:'none'}}>
                    <div>
                      <div style={{fontWeight:600,fontSize:13,color:G}}>{b.beyan}</div>
                      <div style={{fontSize:11,color:CHROME_RENK.muted}}>{b.kanun}</div>
                    </div>
                    <div style={{textAlign:'right'}}>
                      <div style={{fontWeight:700,fontSize:13,color:col}}>{b.son_gun}</div>
                      <div style={{fontSize:11,color:col}}>{daysLeft<=0?'Geçti!':daysLeft===1?'Yarın!':daysLeft+' gün'}</div>
                    </div>
                  </div>
                )
              })}
            </KonsolKart>
          </div>

          {/* RIGHT: mevzuat */}
          <div>
            <KonsolBolum baslik="Mevzuat Referans" />
            <KonsolKart stil={{padding:16}}>
              <input value={mevzuatSearch} onChange={e=>setMevzuatSearch(e.target.value)}
                placeholder='KDV, SGK, MASAK...'
                style={{width:'100%',padding:'8px 12px',borderRadius:8,border:`1px solid ${BORDER}`,marginBottom:12,boxSizing:'border-box',fontSize:13,background:'#fff',color:CHROME_RENK.ink}} />
              {mevzuatEntries.slice(0,8).map(([k,v]) => {
                const mv = v as Record<string,string>
                return (
                  <div key={k} style={{padding:'10px 0',borderBottom:`1px solid ${BORDER}`}}>
                    <div style={{fontWeight:700,fontSize:12,color:G}}>{mv.kanun}</div>
                    <div style={{fontSize:11,color:BLUE}}>{mv.madde}</div>
                    <div style={{fontSize:11,color:CHROME_RENK.muted,marginTop:2}}>{mv.ozet?.slice(0,80)}{mv.ozet?.length>80?'...':''}</div>
                    <a href={'https://'+mv.url} target='_blank' rel='noreferrer' style={{fontSize:10,color:BLUE,textDecoration:'none'}}>{mv.url}</a>
                  </div>
                )
              })}
            </KonsolKart>
          </div>
        </div>
      </div>
      <style dangerouslySetInnerHTML={{__html:`
        .stats-grid   { grid-template-columns: repeat(2,1fr); }
        .actions-grid { grid-template-columns: repeat(2,1fr); }
        .main-grid    { grid-template-columns: 1fr; }
        @media(min-width:769px){
          .stats-grid   { grid-template-columns: repeat(6,1fr); }
          .actions-grid { grid-template-columns: repeat(6,1fr); }
          .main-grid    { grid-template-columns: 2fr 1fr; }
        }
      `}} />
    </div>
  )
}
