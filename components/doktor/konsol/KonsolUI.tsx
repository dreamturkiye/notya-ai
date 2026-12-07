'use client';

/**
 * NOTYA-MALI-KABUK-01 / KONSOL-UI — shared, word-free presentation primitives for the console pages, lifted verbatim
 * from the doctor pages' own inner-content design language (app/dashboard/doktor/page.tsx + app/doktor-tools/page.tsx)
 * so every vertical renders identical cards, tiles, headings and buttons. Tokens come from lib/doktor/chromeRenk.ts
 * (cream/paper/ink/pine/gold/warn, Fraunces + Source Sans). PURE: every word/number/handler is a prop — a vertical
 * injects only its own content (görünüm paritesi: share the component, inject words/data; no per-vertical visual fork).
 *
 * These match what the doctor console draws today byte-for-byte in look; the doctor pages still render inline, and may
 * later be refactored onto these same primitives with no visual change.
 */

import React, { useState } from 'react';
import { CHROME_RENK, CHROME_FONT } from '@/lib/doktor/chromeRenk';

const S = (s: Record<string, unknown>) => s as React.CSSProperties;

/** Paper card surface — the doctor app's section/card shell (big soft shadow). */
export const KONSOL_KART: React.CSSProperties = {
  background: CHROME_RENK.paper,
  border: `1px solid ${CHROME_RENK.border}`,
  borderRadius: 20,
  boxShadow: '0 16px 34px rgba(58,44,34,0.06)',
};

/** A plain paper card. Pass extra style via `stil`. */
export function KonsolKart({ children, stil, onClick, id }: { children: React.ReactNode; stil?: React.CSSProperties; onClick?: () => void; id?: string }) {
  return (
    <div id={id} onClick={onClick} style={S({ ...KONSOL_KART, padding: '20px 22px', ...(onClick ? { cursor: 'pointer' } : {}), ...stil })}>
      {children}
    </div>
  );
}

/** Page header: serif italic kicker + big Fraunces title + optional muted sub; optional right-aligned slot. */
export function KonsolBaslik({ kicker, baslik, aciklama, sag }: { kicker?: string; baslik: string; aciklama?: string; sag?: React.ReactNode }) {
  return (
    <div style={S({ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', marginBottom: 22 })}>
      <div>
        {kicker ? <div style={S({ fontFamily: CHROME_FONT.serif, fontStyle: 'italic', fontSize: 18, color: '#6d6055', marginBottom: 2 })}>{kicker}</div> : null}
        <h1 style={S({ fontFamily: CHROME_FONT.serif, fontWeight: 500, fontSize: 'clamp(26px, 6vw, 40px)', letterSpacing: '-0.03em', lineHeight: 1.05, color: '#2e251d', margin: 0 })}>{baslik}</h1>
        {aciklama ? <div style={S({ marginTop: 10, fontSize: 15, color: CHROME_RENK.muted, lineHeight: 1.55, maxWidth: 720 })}>{aciklama}</div> : null}
      </div>
      {sag ? <div style={S({ flexShrink: 0 })}>{sag}</div> : null}
    </div>
  );
}

/** Section heading: 3px accent bar + h2 + optional muted desc (the doctor tools page pattern). */
export function KonsolBolum({ baslik, aciklama, renk = CHROME_RENK.pine }: { baslik: string; aciklama?: string; renk?: string }) {
  return (
    <div style={S({ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' })}>
      <span style={S({ width: 3, height: 16, backgroundColor: renk, borderRadius: 2, flexShrink: 0 })} />
      <h2 style={S({ fontSize: 16, fontWeight: 700, margin: 0, letterSpacing: '-0.01em', color: CHROME_RENK.ink })}>{baslik}</h2>
      {aciklama ? <span style={S({ fontSize: 12, color: CHROME_RENK.muted })}>{aciklama}</span> : null}
    </div>
  );
}

/** Responsive card grid (auto-fit, min 260px) — the doctor tool grid. */
export function AracIzgara({ children, min = 260 }: { children: React.ReactNode; min?: number }) {
  return <div style={S({ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${min}px), 1fr))`, gap: 12 })}>{children}</div>;
}

/** A tool tile — exactly the doctor tools-page card (white, left accent bar, circle badge, title, desc, arrow, hover lift). */
export function AracKart({ baslik, aciklama, kisa, renk, ikon, onClick }: { baslik: string; aciklama?: string; kisa: string; renk: string; ikon?: React.ReactNode; onClick: () => void }) {
  const [acik, setAcik] = useState(false);
  return (
    <div
      role="link"
      tabIndex={0}
      aria-label={baslik}
      onClick={onClick}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }}
      onMouseEnter={() => setAcik(true)}
      onMouseLeave={() => setAcik(false)}
      style={S({
        position: 'relative', backgroundColor: '#FFFFFF',
        border: `1px solid ${acik ? 'rgba(58,44,34,0.18)' : CHROME_RENK.border}`, borderRadius: 16,
        padding: '16px 18px 16px 22px', cursor: 'pointer', transition: 'all .15s ease',
        transform: acik ? 'translateY(-2px)' : 'translateY(0)',
        boxShadow: acik ? '0 12px 26px rgba(58,44,34,0.1)' : '0 8px 18px rgba(58,44,34,0.045)',
        minHeight: 44, overflow: 'hidden', height: '100%', boxSizing: 'border-box',
      })}
    >
      <span aria-hidden="true" style={S({ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: renk })} />
      <div style={S({ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 7 })}>
        <span style={S({ width: 28, height: 28, minWidth: 28, borderRadius: '9999px', backgroundColor: ikon ? `${renk}1A` : renk, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: ikon ? 16 : 11.5, fontWeight: 700, color: '#fff' })}>{ikon ?? kisa}</span>
        <span style={S({ fontSize: 15, fontWeight: 600, color: CHROME_RENK.ink, minWidth: 0 })}>{baslik}</span>
        <span style={S({ marginLeft: 'auto', color: acik ? CHROME_RENK.pine : '#C9BEA9', fontSize: 15, flexShrink: 0, transition: 'color .15s ease' })}>→</span>
      </div>
      {aciklama ? <div style={S({ fontSize: 12.5, color: CHROME_RENK.muted, lineHeight: 1.5 })}>{aciklama}</div> : null}
    </div>
  );
}

/** Stat-card grid. */
export function IstatIzgara({ children, min = 200 }: { children: React.ReactNode; min?: number }) {
  return <div style={S({ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${min}px), 1fr))`, gap: 12 })}>{children}</div>;
}

/** A stat card: paper surface, big serif number (in `renk`), label, optional sub. */
export function IstatKart({ etiket, deger, renk = CHROME_RENK.ink, alt, onClick }: { etiket: string; deger: string | number; renk?: string; alt?: string; onClick?: () => void }) {
  return (
    <div onClick={onClick} style={S({ ...KONSOL_KART, borderRadius: 16, boxShadow: '0 8px 18px rgba(58,44,34,0.045)', padding: '16px 20px', ...(onClick ? { cursor: 'pointer' } : {}) })}>
      <div style={S({ fontFamily: CHROME_FONT.serif, fontSize: 30, lineHeight: 1, fontWeight: 500, fontVariantNumeric: 'tabular-nums', color: renk })}>{deger}</div>
      <div style={S({ fontSize: 13, color: CHROME_RENK.ink, marginTop: 6, fontWeight: 600 })}>{etiket}</div>
      {alt ? <div style={S({ fontSize: 11, color: CHROME_RENK.muted, marginTop: 2 })}>{alt}</div> : null}
    </div>
  );
}

/** Pine primary / outline secondary pill button — the doctor app's two button shapes. */
export function KonsolButon({ children, onClick, tur = 'birincil', tip = 'button', stil }: { children: React.ReactNode; onClick?: () => void; tur?: 'birincil' | 'ikincil'; tip?: 'button' | 'submit'; stil?: React.CSSProperties }) {
  const base: React.CSSProperties = { borderRadius: 999, padding: '10px 18px', fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' };
  const birincil: React.CSSProperties = { background: CHROME_RENK.pine, border: 'none', color: '#FAF8F4' };
  const ikincil: React.CSSProperties = { background: 'transparent', border: `1.5px solid ${CHROME_RENK.border}`, color: CHROME_RENK.ink };
  return <button type={tip} onClick={onClick} style={S({ ...base, ...(tur === 'birincil' ? birincil : ikincil), ...stil })}>{children}</button>;
}

export { CHROME_RENK, CHROME_FONT };
