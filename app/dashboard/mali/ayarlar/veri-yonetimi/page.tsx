'use client';
import React, { useState } from 'react';
import { CHROME_FONT, CHROME_RENK } from '@/lib/doktor/chromeTheme';

export default function MaliVeriYonetimi() {
  const [sekme, setSekme] = useState<'import' | 'export'>('import');
  const kart = { background: '#FFFFFF', border: `1px solid ${CHROME_RENK.border}`, borderRadius: 16, padding: 20, marginBottom: 16 };

  return (
    <div style={{ maxWidth: 720 }}>
      <a href="/dashboard/mali/ayarlar" style={{ fontFamily: CHROME_FONT.serif, fontStyle: 'italic', fontSize: 15, color: '#6d6055', textDecoration: 'none' }}>‹ Ayarlar</a>
      <h1 style={{ fontFamily: CHROME_FONT.serif, fontWeight: 500, fontSize: 30, margin: '4px 0 6px' }}>Veri Yönetimi</h1>
      <p style={{ fontSize: 14, color: CHROME_RENK.muted, marginBottom: 20 }}>Müşteri verilerini Ayşe ile içe / dışa aktarın.</p>
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        <button onClick={() => setSekme('import')} style={{ padding: '8px 16px', borderRadius: 999, border: '1px solid ' + CHROME_RENK.border, background: sekme === 'import' ? CHROME_RENK.pine : 'transparent', color: sekme === 'import' ? '#fff' : 'inherit' }}>İçe Aktar</button>
        <button onClick={() => setSekme('export')} style={{ padding: '8px 16px', borderRadius: 999, border: '1px solid ' + CHROME_RENK.border, background: sekme === 'export' ? CHROME_RENK.pine : 'transparent', color: sekme === 'export' ? '#fff' : 'inherit' }}>Dışa Aktar</button>
      </div>
      {sekme === 'import' && <div style={kart}><h2>Excel Auto-Mapping</h2><p style={{ fontSize: 13, color: CHROME_RENK.muted }}>Doktor tarafındaki aynı API kullanılır.</p></div>}
      {sekme === 'export' && <div style={kart}><h2>Dışa Aktar</h2><a href="/dashboard/mali/ayarlar/disa-aktar">Mevcut dışa aktarım</a></div>}
    </div>
  );
}
