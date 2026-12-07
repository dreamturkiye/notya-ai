'use client'
/** MALI-AYARLAR-01 — bağlantı/bilgi tipi ayar bölümü (form olmayan). Görünüm doktor Ayarlar ile aynı. */
import { CHROME_RENK as R, CHROME_FONT } from '@/lib/doktor/chromeTheme'

export type BilgiBaglanti = { etiket: string; aciklama?: string; rota: string; ikon?: string }

export function MaliAyarBilgi({ baslik, aciklama, paragraflar = [], baglantilar = [] }: { baslik: string; aciklama: string; paragraflar?: string[]; baglantilar?: BilgiBaglanti[] }) {
  return (
    <div style={{ fontFamily: CHROME_FONT.sans, color: R.ink, maxWidth: 600 }}>
      <a href="/dashboard/mali/ayarlar" style={{ fontSize: 13, color: R.muted, textDecoration: 'none' }}>‹ Ayarlar</a>
      <h1 style={{ fontFamily: CHROME_FONT.serif, fontWeight: 500, fontSize: 28, margin: '8px 0 4px', color: '#2e251d' }}>{baslik}</h1>
      <p style={{ fontSize: 13, color: R.muted, marginBottom: 18 }}>{aciklama}</p>
      {paragraflar.map((p, i) => (
        <p key={i} style={{ fontSize: 14, lineHeight: 1.6, color: R.ink, marginBottom: 12 }}>{p}</p>
      ))}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
        {baglantilar.map((b) => (
          <a key={b.rota} href={b.rota} style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#FFFFFF', border: `1px solid ${R.border}`, borderRadius: 14, padding: '14px 16px', textDecoration: 'none', color: R.ink }}>
            {b.ikon && <span style={{ fontSize: 20 }}>{b.ikon}</span>}
            <span style={{ flex: 1 }}>
              <span style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>{b.etiket}</span>
              {b.aciklama && <span style={{ display: 'block', fontSize: 12, color: R.muted, marginTop: 2 }}>{b.aciklama}</span>}
            </span>
            <span style={{ color: '#C9BEA9', fontSize: 18 }}>›</span>
          </a>
        ))}
      </div>
    </div>
  )
}
