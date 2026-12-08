'use client';
/**
 * Veri Yönetimi — çalışan end-to-end import/export
 */
import React, { useState, useEffect } from 'react';
import { CHROME_FONT, CHROME_RENK } from '@/lib/doktor/chromeTheme';
import { doktorFetch } from '@/lib/doktor/oturumFetch';

export default function VeriYonetimiSayfasi() {
  const [sekme, setSekme] = useState<'import' | 'export' | 'ogrenme'>('import');
  const [ogrenme, setOgrenme] = useState<any>(null);
  const [mapSonuc, setMapSonuc] = useState<any>(null);
  const [hamRows, setHamRows] = useState<Record<string, string>[]>([]);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [sonuc, setSonuc] = useState('');

  useEffect(() => {
    doktorFetch('/api/doktor/veri-yonetimi/ogrenme').then(r => r.json()).then(setOgrenme).catch(() => setOgrenme({ not: 'Profil tablosu henüz yok veya boş' }));
  }, []);

  async function excelYukle(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setYukleniyor(true); setMapSonuc(null); setSonuc('');
    const fd = new FormData(); fd.append('file', f);
    const r = await doktorFetch('/api/doktor/veri-yonetimi/excel-map', { method: 'POST', body: fd });
    const j = await r.json();
    setMapSonuc(j);
    // Reconstruct simple rows for import (from preview + headers)
    if (j.headers && j.preview) {
      const rows = j.preview.map((p: string[]) => {
        const o: Record<string, string> = {};
        j.headers.forEach((h: string, i: number) => { o[h] = p[i] || ''; });
        return o;
      });
      setHamRows(rows);
    }
    setYukleniyor(false);
  }

  async function importOnayla() {
    if (!mapSonuc?.mapping || !hamRows.length) return;
    setYukleniyor(true);
    const r = await doktorFetch('/api/doktor/veri-yonetimi/excel-import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows: hamRows, mapping: mapSonuc.mapping }),
    });
    const j = await r.json();
    setSonuc(`${j.olusturulan || 0} hasta oluşturuldu, ${j.atlanan || 0} atlandı.`);
    setYukleniyor(false);
    setMapSonuc(null);
  }

  async function exportAl(tip: string) {
    const r = await doktorFetch(`/api/doktor/veri-yonetimi/export?tip=${tip}`);
    if (!r.ok) { setSonuc('Export başarısız'); return; }
    const blob = await r.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `notya-hastalar.${tip === 'json' ? 'json' : 'csv'}`;
    a.click();
    setSonuc('Dosya indirildi.');
  }

  const kart: React.CSSProperties = { background: '#FFFFFF', border: `1px solid ${CHROME_RENK.border}`, borderRadius: 16, padding: 20, marginBottom: 16, boxShadow: '0 8px 18px rgba(58,44,34,0.045)' };

  return (
    <div style={{ maxWidth: 720 }}>
      <a href="/dashboard/doktor/ayarlar" style={{ fontFamily: CHROME_FONT.serif, fontStyle: 'italic', fontSize: 15, color: '#6d6055', textDecoration: 'none' }}>‹ Ayarlar</a>
      <h1 style={{ fontFamily: CHROME_FONT.serif, fontWeight: 500, fontSize: 30, margin: '4px 0 6px', color: '#2e251d' }}>Veri Yönetimi</h1>
      <p style={{ fontSize: 14, color: CHROME_RENK.muted, marginBottom: 20 }}>
        Ayşe öğrenir, siz onaylarsınız. Excel auto-mapping + onay ile hasta oluşturma.
      </p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {(['import', 'export', 'ogrenme'] as const).map((s) => (
          <button key={s} onClick={() => setSekme(s)} style={{ padding: '8px 16px', borderRadius: 999, border: '1px solid ' + CHROME_RENK.border, background: sekme === s ? CHROME_RENK.pine : 'transparent', color: sekme === s ? '#FAF8F4' : CHROME_RENK.ink, fontWeight: 600, cursor: 'pointer' }}>
            {s === 'import' ? 'İçe Aktar' : s === 'export' ? 'Dışa Aktar' : 'Öğrenme'}
          </button>
        ))}
      </div>

      {sonuc && <p style={{ color: '#2E6E4E', marginBottom: 12 }}>{sonuc}</p>}

      {sekme === 'import' && (
        <div style={kart}>
          <h2 style={{ fontSize: 18, margin: '0 0 8px' }}>Excel / CSV Auto-Mapping</h2>
          <input type="file" accept=".csv,.txt,.xlsx,.xls" onChange={excelYukle} disabled={yukleniyor} />
          {yukleniyor && <p style={{ marginTop: 8 }}>Ayşe işliyor…</p>}
          {mapSonuc?.mapping && (
            <div style={{ marginTop: 16 }}>
              <strong>Eşleştirme önerisi:</strong>
              <ul style={{ fontSize: 13, margin: '8px 0' }}>
                {Object.entries(mapSonuc.mapping).map(([h, v]: any) => (
                  <li key={h}>{h} → <b>{v.alan}</b> ({Math.round((v.guven || 0) * 100)}%)</li>
                ))}
              </ul>
              <button onClick={importOnayla} disabled={yukleniyor} style={{ marginTop: 8, padding: '8px 16px', background: CHROME_RENK.pine, color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
                Onayla ve İçe Aktar ({hamRows.length} satır)
              </button>
            </div>
          )}
          <p style={{ fontSize: 12, color: CHROME_RENK.muted, marginTop: 16 }}>
            Smart OCR için mevcut el-notu altyapısını kullanın: <a href="/dashboard/doktor/ayarlar/el-notu">El notu ayarları</a>
          </p>
        </div>
      )}

      {sekme === 'export' && (
        <div style={kart}>
          <h2 style={{ fontSize: 18, margin: '0 0 8px' }}>Dışa Aktar</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button onClick={() => exportAl('csv')} style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid ' + CHROME_RENK.border, background: '#fff', cursor: 'pointer', textAlign: 'left' }}>Hasta Listesi (CSV)</button>
            <button onClick={() => exportAl('json')} style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid ' + CHROME_RENK.border, background: '#fff', cursor: 'pointer', textAlign: 'left' }}>JSON</button>
            <a href="/dashboard/doktor/ayarlar/disa-aktar" style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid ' + CHROME_RENK.border, textDecoration: 'none', color: 'inherit' }}>Tek Hasta Export (mevcut)</a>
          </div>
        </div>
      )}

      {sekme === 'ogrenme' && (
        <div style={kart}>
          <h2 style={{ fontSize: 18, margin: '0 0 8px' }}>Ayşe Öğrenme Durumu</h2>
          <pre style={{ fontSize: 12, background: '#f7f5f2', padding: 12, borderRadius: 8, overflow: 'auto' }}>{JSON.stringify(ogrenme, null, 2)}</pre>
          <p style={{ fontSize: 12, color: CHROME_RENK.muted, marginTop: 8 }}>
            Her onaylanan import eşleştirmesi kaydedilir. Sonraki Excel’lerde otomatik kullanılır.
          </p>
        </div>
      )}
    </div>
  );
}
