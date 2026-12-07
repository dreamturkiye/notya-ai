'use client';

/**
 * MALI-RAPOR-01 — Raporlar bölümü için bağımsız (dependency-free) erişilebilir görselleştirme ve KPI
 * bileşenleri. Repoda genel bir grafik toolkit'i yoktu (mevcut grafikler klinik büyüme/landing'e özel),
 * bu yüzden bu küçük SVG seti oluşturuldu. Tasarım ilkeleri: erişilebilir kategorik palet, doğrudan
 * etiketler (legend doğrudan etiket görevi görür), renk asla tek başına anlam taşımaz (her zaman etiket
 * + değer). Tokenlar CHROME_RENK (krem/çam) ile uyumludur. Türkiye'ye özel mali dikey.
 */
import React from 'react';
import { CHROME_RENK, CHROME_FONT } from '@/lib/doktor/chromeRenk';

const S = (s: Record<string, unknown>) => s as React.CSSProperties;

/** Kategorik palet — krem zeminde ayırt edilebilir, mali konsolun tonlarıyla uyumlu. */
export const RAPOR_PALET = ['#2f4334', '#B4832F', '#30557A', '#A45B3E', '#6D4C7D', '#2E7D8A', '#8a6d3b', '#7a2e3e'];

/** Anlamsal durum renkleri (WCAG AA, krem zeminde). Renk tek başına değil; her zaman etiketle birlikte. */
export const DURUM_RENK = {
  tamam: '#2f7d5b',
  bekle: '#B4832F',
  gecik: '#a3201a',
  onay: '#30557A',
  iptal: '#8b7d70',
  notr: CHROME_RENK.ink,
} as const;

export function tl(n: number): string {
  return (Number(n) || 0).toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) + ' TL';
}
export function tlKurus(n: number): string {
  return (Number(n) || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';
}

export interface HalkaDilim { etiket: string; deger: number; renk?: string }

/** Erişilebilir halka (donut) grafiği + doğrudan etiketli legend. */
export function Halka({ dilimler, baslik, merkezEtiket }: { dilimler: HalkaDilim[]; baslik: string; merkezEtiket?: string }) {
  const toplam = dilimler.reduce((a, d) => a + Math.max(0, d.deger), 0);
  const R = 52, C = 2 * Math.PI * R;
  let offset = 0;
  const payli = dilimler.map((d, i) => {
    const renk = d.renk || RAPOR_PALET[i % RAPOR_PALET.length];
    const oran = toplam > 0 ? Math.max(0, d.deger) / toplam : 0;
    const uzunluk = oran * C;
    const seg = { renk, oran, dash: `${uzunluk} ${C - uzunluk}`, offset: -offset };
    offset += uzunluk;
    return { ...d, ...seg };
  });
  const ozet = dilimler.map((d) => `${d.etiket}: ${d.deger}`).join(', ');

  if (toplam <= 0) {
    return <div style={S({ fontSize: 13, color: CHROME_RENK.muted, padding: '18px 0', textAlign: 'center' })}>Henüz veri yok</div>;
  }
  return (
    <div style={S({ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' })}>
      <svg width="132" height="132" viewBox="0 0 132 132" role="img" aria-label={`${baslik}. ${ozet}`} style={S({ flexShrink: 0 })}>
        <circle cx="66" cy="66" r={R} fill="none" stroke={CHROME_RENK.border} strokeWidth="16" />
        {payli.map((p, i) => (
          <circle key={i} cx="66" cy="66" r={R} fill="none" stroke={p.renk} strokeWidth="16"
            strokeDasharray={p.dash} strokeDashoffset={p.offset} transform="rotate(-90 66 66)"
            style={S({ transition: 'stroke-dasharray .4s ease' })}>
            <title>{`${p.etiket}: ${p.deger} (%${Math.round(p.oran * 100)})`}</title>
          </circle>
        ))}
        <text x="66" y="62" textAnchor="middle" style={S({ fontFamily: CHROME_FONT.serif, fontSize: 24, fill: CHROME_RENK.ink })}>{toplam}</text>
        {merkezEtiket ? <text x="66" y="80" textAnchor="middle" style={S({ fontSize: 10, fill: CHROME_RENK.muted })}>{merkezEtiket}</text> : null}
      </svg>
      <div style={S({ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 140, flex: 1 })}>
        {payli.map((p, i) => (
          <div key={i} style={S({ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 })}>
            <span aria-hidden style={S({ width: 11, height: 11, borderRadius: 3, background: p.renk, flexShrink: 0 })} />
            <span style={S({ color: CHROME_RENK.ink, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' })}>{p.etiket}</span>
            <span style={S({ fontWeight: 700, color: CHROME_RENK.ink, fontVariantNumeric: 'tabular-nums' })}>{p.deger}</span>
            <span style={S({ color: CHROME_RENK.muted, fontVariantNumeric: 'tabular-nums', minWidth: 34, textAlign: 'end' })}>%{Math.round(p.oran * 100)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface CubukKalem { etiket: string; deger: number; renk?: string; ikincilEtiket?: string }

/** Yatay çubuk grafiği — dağılımlar için. En büyük değere göre ölçeklenir; değer doğrudan yazılır. */
export function YatayCubuk({ kalemler, birim }: { kalemler: CubukKalem[]; birim?: 'adet' | 'tl' }) {
  const enb = Math.max(1, ...kalemler.map((k) => Math.abs(k.deger)));
  if (!kalemler.length) return <div style={S({ fontSize: 13, color: CHROME_RENK.muted, padding: '12px 0' })}>Henüz veri yok</div>;
  return (
    <div style={S({ display: 'flex', flexDirection: 'column', gap: 10 })}>
      {kalemler.map((k, i) => {
        const renk = k.renk || RAPOR_PALET[i % RAPOR_PALET.length];
        const genislik = Math.round((Math.abs(k.deger) / enb) * 100);
        const deger = birim === 'tl' ? tl(k.deger) : String(k.deger);
        return (
          <div key={i}>
            <div style={S({ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4, gap: 8 })}>
              <span style={S({ color: CHROME_RENK.ink, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' })}>{k.etiket}{k.ikincilEtiket ? <span style={S({ color: CHROME_RENK.muted })}> · {k.ikincilEtiket}</span> : null}</span>
              <span style={S({ fontWeight: 700, color: CHROME_RENK.ink, fontVariantNumeric: 'tabular-nums', flexShrink: 0 })}>{deger}</span>
            </div>
            <div style={S({ height: 9, background: CHROME_RENK.border, borderRadius: 6, overflow: 'hidden' })}>
              <div style={S({ width: `${genislik}%`, height: '100%', background: renk, borderRadius: 6, transition: 'width .4s ease' })} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Renkli KPI kartı — paper zemin, üst renk şeridi, büyük serif sayı, opsiyonel delta rozeti. */
export function RaporKpi({ etiket, deger, renk = CHROME_RENK.pine, alt, delta, onClick }: {
  etiket: string; deger: string | number; renk?: string; alt?: string;
  delta?: { yon: 'artis' | 'azalis' | 'notr'; metin: string }; onClick?: () => void;
}) {
  const deltaRenk = delta?.yon === 'artis' ? DURUM_RENK.tamam : delta?.yon === 'azalis' ? DURUM_RENK.gecik : CHROME_RENK.muted;
  const ok = delta?.yon === 'artis' ? '↑' : delta?.yon === 'azalis' ? '↓' : '→';
  return (
    <div onClick={onClick} style={S({
      background: CHROME_RENK.paper, border: `1px solid ${CHROME_RENK.border}`, borderRadius: 16,
      boxShadow: '0 8px 18px rgba(58,44,34,0.045)', padding: '0 0 14px', overflow: 'hidden',
      ...(onClick ? { cursor: 'pointer' } : {}),
    })}>
      <div aria-hidden style={S({ height: 4, background: renk })} />
      <div style={S({ padding: '14px 18px 0' })}>
        <div style={S({ fontFamily: CHROME_FONT.serif, fontSize: 28, lineHeight: 1, fontWeight: 500, fontVariantNumeric: 'tabular-nums', color: renk })}>{deger}</div>
        <div style={S({ fontSize: 13, color: CHROME_RENK.ink, marginTop: 6, fontWeight: 600 })}>{etiket}</div>
        <div style={S({ display: 'flex', alignItems: 'center', gap: 8, marginTop: 3, flexWrap: 'wrap' })}>
          {alt ? <span style={S({ fontSize: 11, color: CHROME_RENK.muted })}>{alt}</span> : null}
          {delta ? <span style={S({ fontSize: 11, fontWeight: 700, color: deltaRenk })}>{ok} {delta.metin}</span> : null}
        </div>
      </div>
    </div>
  );
}

export interface KarsilastirmaSatir { etiket: string; cari: number; onceki: number; delta: number; yuzde: number | null }

/** Cari vs. önceki dönem karşılaştırma çubukları — iki çubuk + delta. */
export function KarsilastirmaCubuk({ satirlar, cariEtiket, oncekiEtiket }: { satirlar: KarsilastirmaSatir[]; cariEtiket: string; oncekiEtiket: string }) {
  const enb = Math.max(1, ...satirlar.flatMap((s) => [Math.abs(s.cari), Math.abs(s.onceki)]));
  return (
    <div style={S({ display: 'flex', flexDirection: 'column', gap: 14 })}>
      <div style={S({ display: 'flex', gap: 14, fontSize: 11.5, color: CHROME_RENK.muted })}>
        <span style={S({ display: 'flex', alignItems: 'center', gap: 6 })}><span aria-hidden style={S({ width: 11, height: 11, borderRadius: 3, background: RAPOR_PALET[2] })} />{cariEtiket}</span>
        <span style={S({ display: 'flex', alignItems: 'center', gap: 6 })}><span aria-hidden style={S({ width: 11, height: 11, borderRadius: 3, background: CHROME_RENK.gold })} />{oncekiEtiket}</span>
      </div>
      {satirlar.map((s, i) => {
        const deltaRenk = s.delta > 0 ? DURUM_RENK.tamam : s.delta < 0 ? DURUM_RENK.gecik : CHROME_RENK.muted;
        return (
          <div key={i}>
            <div style={S({ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 5, gap: 8 })}>
              <span style={S({ color: CHROME_RENK.ink, fontWeight: 600 })}>{s.etiket}</span>
              <span style={S({ fontSize: 11.5, fontWeight: 700, color: deltaRenk, fontVariantNumeric: 'tabular-nums' })}>
                {s.delta >= 0 ? '+' : ''}{tl(s.delta)}{s.yuzde != null ? ` (%${s.yuzde >= 0 ? '+' : ''}${s.yuzde})` : ''}
              </span>
            </div>
            <div style={S({ display: 'flex', flexDirection: 'column', gap: 3 })}>
              <div style={S({ height: 8, background: CHROME_RENK.border, borderRadius: 5, overflow: 'hidden' })}>
                <div style={S({ width: `${Math.round((Math.abs(s.cari) / enb) * 100)}%`, height: '100%', background: RAPOR_PALET[2], borderRadius: 5 })} />
              </div>
              <div style={S({ height: 8, background: CHROME_RENK.border, borderRadius: 5, overflow: 'hidden' })}>
                <div style={S({ width: `${Math.round((Math.abs(s.onceki) / enb) * 100)}%`, height: '100%', background: CHROME_RENK.gold, borderRadius: 5 })} />
              </div>
            </div>
            <div style={S({ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: CHROME_RENK.muted, marginTop: 2, fontVariantNumeric: 'tabular-nums' })}>
              <span>{tl(s.cari)}</span><span>{tl(s.onceki)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export { CHROME_RENK, CHROME_FONT };
