'use client';
/**
 * Veri Yönetimi — Ayşe tabanlı self-learning import + export (end-to-end)
 */
import React, { useState, useEffect } from 'react';
import { CHROME_FONT, CHROME_RENK } from '@/lib/doktor/chromeTheme';
import { doktorFetch } from '@/lib/doktor/oturumFetch';

export default function VeriYonetimiSayfasi() {
  const [sekme, setSekme] = useState<'import' | 'export' | 'ogrenme'>('import');
  const [ogrenme, setOgrenme] = useState<any>(null);
  const [mapSonuc, setMapSonuc] = useState<any>(null);
  const [yukleniyor, setYukleniyor] = useState(false);

  useEffect(() => {
    doktorFetch('/api/doktor/veri-yonetimi/ogrenme').then(r => r.json()).then(setOgrenme).catch(() => {});
  }, []);

  async function excelYukle(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setYukleniyor(true);
    const fd = new FormData();
    fd.append('file', f);
    const r = await doktorFetch('/api/doktor/veri-yonetimi/excel-map', { method: 'POST', body: fd });
    setMapSonuc(await r.json());
    setYukleniyor(false);
  }

  async function exportAl(tip: string) {
    const r = await doktorFetch(`/api/doktor/veri-yonetimi/export?tip=${tip}`);
    if (tip === 'csv' || tip === 'excel') {
      const blob = await r.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `notya-hastalar.${tip === 'excel' ? 'csv' : tip}`;
      a.click();
    }
  }

  const kart: React.CSSProperties = { background: '#FFFFFF', border: `1px solid ${CHROME_RENK.border}`, borderRadius: 16, padding: 20, marginBottom: 16, boxShadow: '0 8px 18px rgba(58,44,34,0.045)' };

  return (
    <div style={{ maxWidth: 720 }}>
      <a href="/dashboard/doktor/ayarlar" style={{ fontFamily: CHROME_FONT.serif, fontStyle: 'italic', fontSize: 15, color: '#6d6055', textDecoration: 'none' }}>‹ Ayarlar</a>
      <h1 style={{ fontFamily: CHROME_FONT.serif, fontWeight: 500, fontSize: 30, margin: '4px 0 6px', color: '#2e251d' }}>Veri Yönetimi</h1>
      <p style={{ fontSize: 14, color: CHROME_RENK.muted, marginBottom: 20 }}>
        Ayşe öğrenir, siz onaylarsınız. Excel auto-mapping ve Smart OCR (mevcut el-notu altyapısı).
      </p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {(['import', 'export', 'ogrenme'] as const).map((s) => (
          <button key={s} onClick={() => setSekme(s)} style={{ padding: '8px 16px', borderRadius: 999, border: '1px solid ' + CHROME_RENK.border, background: sekme === s ? CHROME_RENK.pine : 'transparent', color: sekme === s ? '#FAF8F4' : CHROME_RENK.ink, fontWeight: 600, cursor: 'pointer' }}>
            {s === 'import' ? 'İçe Aktar' : s === 'export' ? 'Dışa Aktar' : 'Öğrenme'}
          </button>
        ))}
      </div>

      {sekme === 'import' && (
        <>
          <div style={kart}>
            <h2 style={{ fontSize: 18, margin: '0 0 8px' }}>Excel / CSV Auto-Mapping</h2>
            <input type="file" accept=".csv,.xlsx,.xls,.txt" onChange={excelYukle} disabled={yukleniyor} />
            {yukleniyor && <p>Ayşe eşleştiriyor…</p>}
            {mapSonuc?.mapping && (
              <div style={{ marginTop: 12, fontSize: 13 }}>
                <strong>Eşleştirme:</strong>
                <ul>{Object.entries(mapSonuc.mapping).map(([h, v]: any) => <li key={h}>{h} → {v.alan} ({Math.round(v.guven * 100)}%)</li>)}</ul>
              </div>
            )}
          </div>
          <div style={kart}>
            <h2 style={{ fontSize: 18, margin: '0 0 8px' }}>Smart OCR (Kağıt / El Yazısı)</h2>
            <p style={{ fontSize: 13, color: CHROME_RENK.muted }}>Mevcut el-notu OCR pipeline’ını kullanır. İlk klasörler öğrenir, sonrakiler hızlıdır.</p>
            <a href="/dashboard/doktor/ayarlar/el-notu" style={{ fontSize: 13 }}>El notu ayarlarına git →</a>
          </div>
        </>
      )}

      {sekme === 'export' && (
        <div style={kart}>
          <h2 style={{ fontSize: 18, margin: '0 0 8px' }}>Dışa Aktar</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button onClick={() => exportAl('csv')} style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid ' + CHROME_RENK.border, background: '#fff', cursor: 'pointer', textAlign: 'left' }}>Hasta Listesi (CSV/Excel)</button>
            <button onClick={() => exportAl('json')} style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid ' + CHROME_RENK.border, background: '#fff', cursor: 'pointer', textAlign: 'left' }}>JSON</button>
            <a href="/dashboard/doktor/ayarlar/disa-aktar" style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid ' + CHROME_RENK.border, textDecoration: 'none', color: 'inherit' }}>Tek Hasta Export</a>
          </div>
        </div>
      )}

      {sekme === 'ogrenme' && (
        <div style={kart}>
          <h2 style={{ fontSize: 18, margin: '0 0 8px' }}>Ayşe Öğrenme Durumu</h2>
          <pre style={{ fontSize: 12, background: '#f7f5f2', padding: 12, borderRadius: 8 }}>{JSON.stringify(ogrenme, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
