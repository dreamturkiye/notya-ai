'use client'
export const dynamic = 'force-dynamic'
/**
 * MALI-AYARLAR-PARITE-01 — Derya öğrenme & hafıza (Ayarlar). Doktor "Ayşe'nin hafızası" sayfasının
 * (app/dashboard/doktor/ayarlar/ayse-hafizasi) mali karşılığı; Derya'nın beyni = Ayşe'nin beyni
 * olduğundan (lib/mali/derya/beyin.ts) aynı PAYLAŞILAN hafıza motoru ve aynı görünüm dili kullanılır,
 * yalnız sözcükler mali (müşavir/mükellef/mevzuat).
 *
 * Buradan: öğrenmeyi aç/kapat, meslektaş (10. seans) durumu, Derya'nın öğrendikleri (görür + unutur),
 * ve firma→hesap kodu öğrenme özeti (sıfırlanabilir). Sesle İLGİSİ YOK (SES-OMURGA-V2 kilidi); bu
 * yalnız yazılı hafıza/öğrenme katmanıdır. Türkiye only.
 */
import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { CHROME_RENK as R, CHROME_FONT } from '@/lib/doktor/chromeTheme'
import { hafizaGrupla } from '@/lib/doktor/ogrenme/gorunum'
import type { HafizaKayit } from '@/lib/doktor/hafiza'

const KATEGORI_ETIKET: Record<string, string> = {
  uslup: 'Üslup ve yazım', klinik: 'Mesleki / mevzuat', uygulama: 'Uygulama', rutin: 'Çalışma ritmi', iletisim: 'İletişim', kisisel: 'Kişisel',
}
const DURUM_ETIKET: Record<string, string> = { aday: 'aday', uygulanir: 'uygulanır', kapali: 'kapalı' }
const KAYNAK_ETIKET: Record<string, string> = { doktor_soyledi: 'siz söylediniz', duzeltme: 'düzeltmenizden', gozlem: 'gözlem' }

function sb() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
}

type Durum = {
  kayitlar: HafizaKayit[]
  seans: number
  asama: string
  asamaEtiket: string
  meslektasMi: boolean
  hesapOgrenmeSayisi: number
  ogrenmeAcik: boolean
}

const DUGME = { border: `1px solid ${R.border}`, background: '#fff', borderRadius: 8, padding: '6px 10px', fontSize: 12, fontWeight: 700, cursor: 'pointer', color: R.ink } as const

export default function MaliOgrenmePage() {
  const [token, setToken] = useState<string | null>(null)
  const [d, setD] = useState<Durum | null>(null)
  const [yukleniyor, setYukleniyor] = useState(true)

  async function yukle(tok: string) {
    try {
      const r = await fetch('/api/mali/derya-hafiza/kayitlar', { headers: { Authorization: 'Bearer ' + tok }, cache: 'no-store' })
      const j = await r.json()
      setD({
        kayitlar: Array.isArray(j.kayitlar) ? j.kayitlar : [],
        seans: j.seans ?? 0,
        asama: j.asama ?? 'tanisma',
        asamaEtiket: j.asamaEtiket ?? 'Tanışma',
        meslektasMi: !!j.meslektasMi,
        hesapOgrenmeSayisi: j.hesapOgrenmeSayisi ?? 0,
        ogrenmeAcik: j.ogrenmeAcik !== false,
      })
    } catch { /* boş durum */ }
    setYukleniyor(false)
  }

  useEffect(() => {
    (async () => {
      const { data: { session } } = await sb().auth.getSession()
      if (!session) { window.location.href = '/giris/mali'; return }
      setToken(session.access_token)
      void yukle(session.access_token)
    })()
  }, [])

  async function post(body: Record<string, unknown>) {
    if (!token) return
    await fetch('/api/mali/derya-hafiza/kayitlar', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(body),
    }).catch(() => null)
    await yukle(token)
  }

  const gruplar = d ? hafizaGrupla(d.kayitlar.filter((k) => k.durum !== 'kapali' && k.aktif !== false)) : []

  return (
    <div style={{ maxWidth: 720, fontFamily: CHROME_FONT.sans, color: R.ink }}>
      <a href="/dashboard/mali/ayarlar" style={{ fontFamily: CHROME_FONT.serif, fontStyle: 'italic', fontSize: 15, color: '#6d6055', marginBottom: 4, display: 'inline-block', textDecoration: 'none' }}>‹ Ayarlar</a>
      <h1 style={{ fontFamily: CHROME_FONT.serif, fontWeight: 500, fontSize: 32, margin: '0 0 6px', color: '#2e251d' }}>Derya öğrenme &amp; hafıza</h1>
      <p style={{ fontSize: 14, color: R.muted, marginBottom: 22 }}>Derya sizinle çalıştıkça hitabınızı, çalışma ritminizi ve tercihlerinizi öğrenir. Öğrendiği her şey burada — görünür, kapatılır, unutulur.</p>

      {yukleniyor && <div style={{ color: R.muted }}>Yükleniyor…</div>}

      {d && (
        <>
          {/* Öğrenme aç/kapat */}
          <section style={{ background: '#fff', border: `1px solid ${R.border}`, borderRadius: 14, padding: '14px 16px', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700 }}>Öğrenme {d.ogrenmeAcik ? 'açık' : 'kapalı'}</div>
                <div style={{ fontSize: 12, color: R.muted, marginTop: 2 }}>Kapalıyken Derya yeni tercih ve firma→hesap kodu kuralı öğrenmez; önceden öğrendikleri korunur.</div>
              </div>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                <input type="checkbox" checked={d.ogrenmeAcik} onChange={(e) => void post({ ogrenme_acik: e.target.checked })} /> {d.ogrenmeAcik ? 'Açık' : 'Kapalı'}
              </label>
            </div>
          </section>

          {/* Meslektaş (10. seans) durumu */}
          <section style={{ background: '#fff', border: `1px solid ${R.border}`, borderRadius: 14, padding: '14px 16px', marginBottom: 16 }}>
            <h2 style={{ fontFamily: CHROME_FONT.serif, fontSize: 20, fontWeight: 500, margin: '0 0 6px', color: '#2e251d' }}>Birlikte çalışma</h2>
            <div style={{ fontSize: 14, color: R.ink }}>
              Şu an <b>{d.asamaEtiket}</b> aşamasındasınız · <b>{d.seans}</b> oturum.
            </div>
            <div style={{ fontSize: 13, color: R.muted, marginTop: 6, lineHeight: 1.5 }}>
              {d.meslektasMi
                ? 'Derya artık yıllardır aynı büroda çalışan bir meslektaş gibi: tercihlerinizi sormadan uygular, yalnız yeni veya riskli durumda sorar.'
                : 'İlk oturumlarda Derya tercihlerinizi öğrenir. 10. oturuma doğru, aynı büroda çalışan bir meslektaş gibi sormadan uygulamaya başlar.'}
            </div>
          </section>

          {/* Derya'nın öğrendikleri */}
          <h2 style={{ fontFamily: CHROME_FONT.serif, fontSize: 22, fontWeight: 500, margin: '8px 0 10px', color: '#2e251d' }}>Derya'nın öğrendikleri</h2>
          {!gruplar.length && (
            <div style={{ background: '#fff', border: `1px solid ${R.border}`, borderRadius: 14, padding: '14px 16px', marginBottom: 16, color: R.muted, fontSize: 14 }}>
              Henüz öğrenilen bir kural yok. Derya ile çalıştıkça tercihleriniz burada görünecek.
            </div>
          )}
          {gruplar.map((g) => (
            <section key={g.kategori} style={{ marginBottom: 18 }}>
              <h3 style={{ fontFamily: CHROME_FONT.serif, fontSize: 18, fontWeight: 500, margin: '0 0 8px', color: '#2e251d' }}>{KATEGORI_ETIKET[g.kategori] || g.kategori}</h3>
              {g.kayitlar.map((k) => {
                const durum = (k.durum || (k.kesin ? 'uygulanir' : 'aday')) as 'aday' | 'uygulanir' | 'kapali'
                return (
                  <div key={`${k.kategori}-${k.anahtar}`} style={{ background: '#fff', border: `1px solid ${R.border}`, borderRadius: 14, padding: '14px 16px', marginBottom: 8 }}>
                    <div style={{ fontSize: 15, fontWeight: 600, color: R.ink }}>{k.deger}</div>
                    <div style={{ fontSize: 12, color: R.muted, marginTop: 4 }}>
                      {KAYNAK_ETIKET[k.kaynak] || k.kaynak} · {k.kanit_sayisi} kez · {DURUM_ETIKET[durum]}
                      {k.son_gorulme ? ` · son ${String(k.son_gorulme).slice(0, 10)}` : ''}
                    </div>
                    {Array.isArray(k.ornekler) && k.ornekler.length > 0 && (
                      <div style={{ fontSize: 12, color: R.muted, marginTop: 6 }}>{k.ornekler.map((o) => `“${o}”`).join(' · ')}</div>
                    )}
                    <div style={{ marginTop: 10 }}>
                      <button type="button" onClick={() => void post({ unut: k.anahtar })} style={{ border: 'none', background: 'transparent', color: '#8C2F2F', fontSize: 12, fontWeight: 700, cursor: 'pointer', padding: 0 }}>Unut</button>
                    </div>
                  </div>
                )
              })}
            </section>
          ))}

          {/* Firma → hesap kodu öğrenmesi */}
          <section style={{ background: '#fff', border: `1px solid ${R.border}`, borderRadius: 14, padding: '14px 16px', marginBottom: 16 }}>
            <h2 style={{ fontFamily: CHROME_FONT.serif, fontSize: 20, fontWeight: 500, margin: '0 0 6px', color: '#2e251d' }}>Firma → hesap kodu öğrenmesi</h2>
            <div style={{ fontSize: 14, color: R.ink }}>
              {d.hesapOgrenmeSayisi > 0
                ? `Onaylarınızdan ${d.hesapOgrenmeSayisi} firma için hesap kodu tercihinizi öğrendim; yeni fişlerde bunu öneririm.`
                : 'Henüz firma bazında hesap kodu tercihi öğrenmedim. Fiş onaylarınızdan zamanla öğrenilir.'}
            </div>
            {d.hesapOgrenmeSayisi > 0 && (
              <div style={{ marginTop: 10 }}>
                <button type="button" onClick={() => { if (confirm('Firma→hesap kodu öğrenmelerinin tümü silinsin mi? Bu geri alınamaz.')) void post({ sifirla: 'hesap' }) }} style={DUGME}>Hesap kodu öğrenmelerini sıfırla</button>
              </div>
            )}
          </section>

          {/* Tümünü unut */}
          {gruplar.length > 0 && (
            <section style={{ marginBottom: 24 }}>
              <button type="button" onClick={() => { if (confirm('Derya’nın öğrendiği tüm tercih kuralları unutulsun mu? Bu geri alınamaz.')) void post({ sifirla: 'hafiza' }) }} style={{ ...DUGME, color: '#8C2F2F', borderColor: '#8C2F2F55' }}>Tüm öğrenilen kuralları unut</button>
            </section>
          )}
        </>
      )}
    </div>
  )
}
