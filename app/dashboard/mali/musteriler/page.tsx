'use client'
export const dynamic = "force-dynamic"
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import { ornekMusteriMiGorunum, ORNEK_ROZET } from '@/lib/mali/ornek/sabitler'

type Musteri = { id:string; sirket_adi:string; vergi_no:string; yetkili_kisi:string; telefon:string; email:string; faaliyet_alani:string; sirket_turu:string; notlar:string; is_active:boolean }

export default function MusteriYonetimi() {
  const router = useRouter()
  const [musteriler, setMusteriler] = useState<Musteri[]>([])
  const [loading, setLoading] = useState(true)
  const [token, setToken] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<string|null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [mesaj, setMesaj] = useState('')
  const [ornekMesgul, setOrnekMesgul] = useState(false)
  const [form, setForm] = useState({ sirket_adi:'', vergi_no:'', yetkili_kisi:'', telefon:'', email:'', faaliyet_alani:'', sirket_turu:'limited', notlar:'' })

  const ornekVar = musteriler.some(ornekMusteriMiGorunum)

  async function tazeToken(): Promise<string> {
    if (token) return token
    const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
    const { data: { session } } = await sb.auth.getSession()
    const t = session?.access_token || ''
    if (t) setToken(t)
    return t
  }

  async function ornekEkle() {
    setOrnekMesgul(true); setError(''); setMesaj('')
    try {
      const tok = await tazeToken()
      if (!tok) { setError('Oturum bulunamadı. Lütfen sayfayı yenileyin veya tekrar giriş yapın.'); setOrnekMesgul(false); return }
      const res = await fetch('/api/mali/ornek', { method:'POST', headers:{ Authorization:'Bearer ' + tok, 'Content-Type':'application/json' } })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success) {
        setError(data.error || data.mesaj || `Örnek müşteri oluşturulamadı (${res.status}).`)
        setOrnekMesgul(false)
        return
      }
      setMesaj(data.mesaj || 'Örnek müşteri eklendi.')
      if (data.musteriId) {
        router.push('/dashboard/mali/musteri/' + data.musteriId)
        return
      }
    } catch (e) {
      setError('Bağlantı hatası: örnek müşteri oluşturulamadı.')
    }
    await load(await tazeToken())
    setOrnekMesgul(false)
  }

  async function ornekKaldir() {
    if (!confirm('Örnek müşteri ve tüm örnek verileri kaldırılsın mı?')) return
    setOrnekMesgul(true); setError(''); setMesaj('')
    try {
      const tok = await tazeToken()
      const res = await fetch('/api/mali/ornek', { method:'DELETE', headers:{ Authorization:'Bearer ' + tok } })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success) setError(data.error || 'Örnek müşteri kaldırılamadı')
      else setMesaj(data.mesaj || 'Örnek müşteri kaldırıldı.')
    } catch {
      setError('Bağlantı hatası.')
    }
    await load(await tazeToken()); setOrnekMesgul(false)
  }

  useEffect(() => {
    const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
    sb.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.push('/giris/mali'); return }
      setToken(session.access_token)
      load(session.access_token)
    })
  }, [])

  async function load(tok: string) {
    if (!tok) return
    setLoading(true)
    const res = await fetch('/api/mali/musteriler', { headers: { Authorization: 'Bearer ' + tok } })
    const data = await res.json().catch(() => ({}))
    if (data.success) setMusteriler(data.data || [])
    else if (data.error) setError(data.error)
    setLoading(false)
  }

  function startEdit(m: Musteri) {
    setEditId(m.id)
    setForm({ sirket_adi:m.sirket_adi, vergi_no:m.vergi_no, yetkili_kisi:m.yetkili_kisi, telefon:m.telefon, email:m.email, faaliyet_alani:m.faaliyet_alani, sirket_turu:m.sirket_turu, notlar:m.notlar })
    setShowForm(true)
  }

  function resetForm() { setShowForm(false); setEditId(null); setError(''); setForm({ sirket_adi:'', vergi_no:'', yetkili_kisi:'', telefon:'', email:'', faaliyet_alani:'', sirket_turu:'limited', notlar:'' }) }

  async function save() {
    if (!form.sirket_adi.trim()) { setError('Sirket adi gereklidir'); return }
    setSaving(true); setError('')
    const res = await fetch('/api/mali/musteriler', {
      method: editId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(editId ? { ...form, id: editId } : form)
    })
    const data = await res.json()
    if (data.success) { resetForm(); load(token) }
    else setError(data.error || 'Hata')
    setSaving(false)
  }

  async function sil(id: string) {
    if (!confirm('Bu müşteri silinsin mi?')) return
    await fetch('/api/mali/musteriler?id=' + id, { method: 'DELETE', headers: { Authorization: 'Bearer ' + token } })
    load(token)
  }

  const inp: React.CSSProperties = { width:'100%', padding:'9px 12px', border:'1px solid #e7ddcb', borderRadius:7, fontSize:14, outline:'none', background:'#fff', boxSizing:'border-box' }

  return (
    <div>
      <div style={{ maxWidth:900, margin:'0 auto' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
          <div>
            <button onClick={() => router.push('/dashboard/mali')} style={{ background:'none', border:'none', color:'#5b4f42', cursor:'pointer', fontSize:13, fontWeight:600, marginBottom:4 }}>← Panel</button>
            <div style={{ fontSize:22, fontWeight:700, color:'#1E293B' }}>Müşteri Yönetimi</div>
            <div style={{ fontSize:13, color:'#8b7d70' }}>{musteriler.length} müşteri kayıtlı</div>
          </div>
          <div style={{ display:'flex', gap:10, alignItems:'center' }}>
            {ornekVar ? (
              <button onClick={ornekKaldir} disabled={ornekMesgul} title='Beta için eklenmiş örnek mükellefi ve tüm örnek verilerini kaldırır' style={{ background:'#FEF2F2', border:'1px solid #FECACA', color:'#B91C1C', padding:'10px 16px', borderRadius:8, cursor:'pointer', fontWeight:600, fontSize:13 }}>{ornekMesgul?'Kaldırılıyor...':'Örnek müşteriyi kaldır'}</button>
            ) : (
              <button onClick={ornekEkle} disabled={ornekMesgul} title='Beta tanıtımı için tamamı kurgusal, zengin örnek bir mükellef (Limited Şti., ~50 çalışan, 12 ay) oluşturur' style={{ background:'#EEF4FF', border:'1px solid #C7D7FE', color:'#2f4334', padding:'10px 16px', borderRadius:8, cursor:'pointer', fontWeight:600, fontSize:13 }}>{ornekMesgul?'Ekleniyor...':'+ Örnek müşteri ekle'}</button>
            )}
            <button onClick={() => router.push('/dashboard/mali/musteri-ekle')} style={{ background:'#10B981', border:'none', color:'#fff', padding:'10px 20px', borderRadius:8, cursor:'pointer', fontWeight:600, fontSize:14 }}>+ Yeni Müşteri</button>
          </div>
        </div>

        {mesaj && (
          <div style={{ background:'#F0FDF4', border:'1px solid #BBF7D0', color:'#15803D', padding:'12px 16px', borderRadius:10, marginBottom:16, fontSize:13 }}>
            {mesaj}
          </div>
        )}
        {error && !showForm && (
          <div style={{ background:'#FEF2F2', border:'1px solid #FECACA', color:'#B91C1C', padding:'12px 16px', borderRadius:10, marginBottom:16, fontSize:13 }}>
            {error}
          </div>
        )}

        {showForm && (
          <div style={{ background:'#fff', borderRadius:12, padding:24, marginBottom:24, border:'1px solid #e7ddcb', boxShadow:'0 2px 8px rgba(0,0,0,.06)' }}>
            <div style={{ fontWeight:700, fontSize:16, marginBottom:16, color:'#1E293B' }}>{editId ? 'Müşteri Düzenle' : 'Yeni Müşteri Ekle'}</div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:12 }}>
              <div><label style={{ fontSize:12, color:'#8b7d70', display:'block', marginBottom:4 }}>Şirket Adı *</label><input value={form.sirket_adi} onChange={e=>setForm(f=>({...f,sirket_adi:e.target.value}))} placeholder='ABC Ltd. Şti.' style={inp} /></div>
              <div><label style={{ fontSize:12, color:'#8b7d70', display:'block', marginBottom:4 }}>Vergi No</label><input value={form.vergi_no} onChange={e=>setForm(f=>({...f,vergi_no:e.target.value}))} placeholder='1234567890' style={inp} /></div>
              <div><label style={{ fontSize:12, color:'#8b7d70', display:'block', marginBottom:4 }}>Yetkili Kişi</label><input value={form.yetkili_kisi} onChange={e=>setForm(f=>({...f,yetkili_kisi:e.target.value}))} placeholder='Ahmet Yılmaz' style={inp} /></div>
              <div><label style={{ fontSize:12, color:'#8b7d70', display:'block', marginBottom:4 }}>Telefon</label><input value={form.telefon} onChange={e=>setForm(f=>({...f,telefon:e.target.value}))} placeholder='0532 000 0000' style={inp} /></div>
              <div><label style={{ fontSize:12, color:'#8b7d70', display:'block', marginBottom:4 }}>E-posta</label><input type='text' value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder='info@sirket.com' style={inp} /></div>
              <div><label style={{ fontSize:12, color:'#8b7d70', display:'block', marginBottom:4 }}>Şirket Türü</label><select value={form.sirket_turu} onChange={e=>setForm(f=>({...f,sirket_turu:e.target.value}))} style={{...inp,cursor:'pointer'}}><option value='limited'>Limited Şirketi</option><option value='anonim'>Anonim Şirketi</option><option value='sahis'>Şahıs İşletmesi</option><option value='koop'>Kooperatif</option></select></div>
              <div style={{ gridColumn:'1/-1' }}><label style={{ fontSize:12, color:'#8b7d70', display:'block', marginBottom:4 }}>Faaliyet Alanı</label><input value={form.faaliyet_alani} onChange={e=>setForm(f=>({...f,faaliyet_alani:e.target.value}))} placeholder='Ticaret, inşaat, hizmet...' style={inp} /></div>
              <div style={{ gridColumn:'1/-1' }}><label style={{ fontSize:12, color:'#8b7d70', display:'block', marginBottom:4 }}>Notlar</label><textarea value={form.notlar} onChange={e=>setForm(f=>({...f,notlar:e.target.value}))} rows={3} placeholder='Ek notlar...' style={{...inp,resize:'vertical'}} /></div>
            </div>
            {error && <div style={{ color:'#DC2626', fontSize:13, marginBottom:10 }}>{error}</div>}
            <div style={{ display:'flex', gap:10 }}>
              <button onClick={save} disabled={saving} style={{ background:'#10B981', border:'none', color:'#fff', padding:'10px 24px', borderRadius:8, cursor:'pointer', fontWeight:600, fontSize:14 }}>{saving?'Kaydediliyor...':'Kaydet'}</button>
              <button onClick={resetForm} style={{ background:'#EFE9DC', border:'none', color:'#8b7d70', padding:'10px 20px', borderRadius:8, cursor:'pointer', fontSize:14 }}>İptal</button>
            </div>
          </div>
        )}

        {loading ? (
          <div style={{ textAlign:'center', padding:60, color:'#8b7d70' }}>Yükleniyor...</div>
        ) : musteriler.length === 0 ? (
          <div style={{ textAlign:'center', padding:60, background:'#fff', borderRadius:12, border:'1px solid #e7ddcb' }}>
            <div style={{ fontSize:40, marginBottom:12 }}>?</div>
            <div style={{ fontWeight:600, fontSize:16, color:'#1E293B', marginBottom:8 }}>Henüz müşteri eklenmedi</div>
            <div style={{ color:'#8b7d70', fontSize:14, marginBottom:16 }}>İlk müşterinizi ekleyin — ya da Notya'yı zengin örnek verilerle denemek için örnek bir mükellef oluşturun.</div>
            {error && <div style={{ color:'#DC2626', fontSize:13, marginBottom:12 }}>{error}</div>}
            <button onClick={ornekEkle} disabled={ornekMesgul} style={{ background:'#2f4334', border:'none', color:'#fff', padding:'11px 22px', borderRadius:8, cursor:'pointer', fontWeight:600, fontSize:14 }}>{ornekMesgul?'Ekleniyor...':'Örnek müşteri oluştur (Limited Şti., ~50 çalışan, 12 ay)'}</button>
          </div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            {musteriler.map(m => (
              <div key={m.id} style={{ background:'#fff', borderRadius:12, padding:'16px 20px', border:'1px solid #e7ddcb', display:'flex', justifyContent:'space-between', alignItems:'center', boxShadow:'0 1px 4px rgba(0,0,0,.04)' }}>
                <div onClick={() => router.push('/dashboard/mali/musteri/' + m.id)} style={{ cursor:'pointer', flex:1 }}>
                  <div style={{ fontWeight:600, fontSize:15, color:'#1E293B', display:'flex', alignItems:'center', gap:8 }}>
                    {m.sirket_adi}
                    {ornekMusteriMiGorunum(m) && <span style={{ background:'#FEF3C7', color:'#92400E', padding:'2px 8px', borderRadius:20, fontSize:10, fontWeight:700, letterSpacing:0.3 }}>{ORNEK_ROZET}</span>}
                  </div>
                  <div style={{ fontSize:13, color:'#8b7d70', marginTop:2 }}>{m.yetkili_kisi} {m.telefon ? '| ' + m.telefon : ''} {m.vergi_no ? '| VN: ' + m.vergi_no : ''}</div>
                  {m.faaliyet_alani && <div style={{ fontSize:12, color:'#a99e90', marginTop:2 }}>{m.faaliyet_alani}</div>}
                  <div style={{ fontSize:11, color:'#2f4334', marginTop:4, fontWeight:600 }}>Dosyayı aç →</div>
                </div>
                <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                  <span style={{
                    display:'inline-flex', alignItems:'center', justifyContent:'center',
                    background:m.sirket_turu==='limited'?'#DBEAFE':m.sirket_turu==='anonim'?'#FEF3C7':'#F0FDF4',
                    color:m.sirket_turu==='limited'?'#2f4334':m.sirket_turu==='anonim'?'#D97706':'#15803D',
                    padding:'6px 12px', borderRadius:7, fontSize:11, fontWeight:600,
                    lineHeight:1, minHeight:28, boxSizing:'border-box',
                  }}>{(m.sirket_turu || '').toUpperCase()}</span>
                  <button onClick={() => startEdit(m)} style={{ background:'#EFE9DC', border:'none', color:'#3b2e24', padding:'6px 14px', borderRadius:7, cursor:'pointer', fontSize:12, lineHeight:1, minHeight:28, boxSizing:'border-box' }}>Düzenle</button>
                  <button onClick={() => sil(m.id)} style={{ background:'#FEF2F2', border:'none', color:'#DC2626', padding:'6px 14px', borderRadius:7, cursor:'pointer', fontSize:12, lineHeight:1, minHeight:28, boxSizing:'border-box' }}>Sil</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
