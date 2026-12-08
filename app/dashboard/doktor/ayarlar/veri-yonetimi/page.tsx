'use client';
/**
 * Veri Yönetimi — Ayşe tabanlı self-learning import + export
 * Ayarlar › Veri Yönetimi
 */
import React, { useState } from 'react';
import { CHROME_FONT, CHROME_RENK } from '@/lib/doktor/chromeTheme';

export default function VeriYonetimiSayfasi() {
  const [sekme, setSekme] = useState<'import' | 'export' | 'ogrenme'>('import');

  const kart: React.CSSProperties = {
    background: '#FFFFFF',
    border: `1px solid ${CHROME_RENK.border}`,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    boxShadow: '0 8px 18px rgba(58,44,34,0.045)',
  };

  return (
    <div style={{ maxWidth: 720 }}>
      <a href="/dashboard/doktor/ayarlar" style={{ fontFamily: CHROME_FONT.serif, fontStyle: 'italic', fontSize: 15, color: '#6d6055', textDecoration: 'none' }}>‹ Ayarlar</a>
      <h1 style={{ fontFamily: CHROME_FONT.serif, fontWeight: 500, fontSize: 30, margin: '4px 0 6px', color: '#2e251d' }}>Veri Yönetimi</h1>
      <p style={{ fontSize: 14, color: CHROME_RENK.muted, marginBottom: 20 }}>
        Ayşe öğrenir, siz onaylarsınız. Excel, kağıt dosyalar ve el yazısı notlar için minimal müdahale.
      </p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {(['import', 'export', 'ogrenme'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setSekme(s)}
            style={{
              padding: '8px 16px',
              borderRadius: 999,
              border: '1px solid ' + CHROME_RENK.border,
              background: sekme === s ? CHROME_RENK.pine : 'transparent',
              color: sekme === s ? '#FAF8F4' : CHROME_RENK.ink,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {s === 'import' ? 'İçe Aktar' : s === 'export' ? 'Dışa Aktar' : 'Öğrenme Durumu'}
          </button>
        ))}
      </div>

      {sekme === 'import' && (
        <>
          <div style={kart}>
            <h2 style={{ fontSize: 18, margin: '0 0 8px' }}>Excel / CSV — Ayşe Auto-Mapping</h2>
            <p style={{ fontSize: 13, color: CHROME_RENK.muted, marginBottom: 12 }}>
              Dosyayı yükleyin. Ayşe sütunları otomatik tanır ve Notya alanlarına eşler. İlk dosyada 0-2 düzeltme, sonrakilerde neredeyse sıfır.
            </p>
            <div style={{ border: '2px dashed ' + CHROME_RENK.border, borderRadius: 12, padding: 32, textAlign: 'center', color: CHROME_RENK.muted }}>
              Excel veya CSV sürükleyin<br />
              <small>(Ayşe auto-mapping başlatılacak)</small>
            </div>
          </div>

          <div style={kart}>
            <h2 style={{ fontSize: 18, margin: '0 0 8px' }}>Kağıt / El Yazısı — Smart OCR</h2>
            <p style={{ fontSize: 13, color: CHROME_RENK.muted, marginBottom: 12 }}>
              İlk 3-5 hasta klasörü ile form yapısını ve el yazınızı öğrenir. Sonraki klasörler hızlı işlenir.
            </p>
            <div style={{ border: '2px dashed ' + CHROME_RENK.border, borderRadius: 12, padding: 32, textAlign: 'center', color: CHROME_RENK.muted }}>
              Fotoğraf, PDF veya ZIP yükleyin<br />
              <small>(Öğrenme modu + toplu işleme)</small>
            </div>
            <p style={{ fontSize: 12, marginTop: 12, color: '#2E6E4E' }}>
              Mevcut el notu öğrenme altyapısı kullanılıyor. → <a href="/dashboard/doktor/ayarlar/el-notu">El notu ayarları</a>
            </p>
          </div>
        </>
      )}

      {sekme === 'export' && (
        <div style={kart}>
          <h2 style={{ fontSize: 18, margin: '0 0 8px' }}>Dışa Aktar / Yedekle</h2>
          <p style={{ fontSize: 13, color: CHROME_RENK.muted, marginBottom: 16 }}>
            Tam klinik yedeği (Excel + belgeler ZIP), hasta listesi veya tek hasta.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid ' + CHROME_RENK.border, background: '#fff', cursor: 'pointer', textAlign: 'left' }}>
              Tam Klinik Yedeği (ZIP + Excel)
            </button>
            <button style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid ' + CHROME_RENK.border, background: '#fff', cursor: 'pointer', textAlign: 'left' }}>
              Hasta Listesi (Excel)
            </button>
            <a href="/dashboard/doktor/ayarlar/disa-aktar" style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid ' + CHROME_RENK.border, background: '#fff', textDecoration: 'none', color: 'inherit' }}>
              Tek Hasta Export (mevcut)
            </a>
          </div>
        </div>
      )}

      {sekme === 'ogrenme' && (
        <div style={kart}>
          <h2 style={{ fontSize: 18, margin: '0 0 8px' }}>Ayşe Öğrenme Durumu</h2>
          <ul style={{ fontSize: 14, lineHeight: 1.8, paddingLeft: 20 }}>
            <li>Excel sütun eşleştirme profili: Henüz öğrenilmedi</li>
            <li>Hasta bilgi formu: Öğreniliyor</li>
            <li>Muayene notu şablonu: Öğrenildi (KBB beta)</li>
            <li>El yazısı profili: %82 güven</li>
          </ul>
          <p style={{ fontSize: 12, color: CHROME_RENK.muted, marginTop: 12 }}>
            Her onaylanan düzeltme Ayşe’nin klinik profiline kaydedilir. Sonraki importlarda doğruluk artar.
          </p>
        </div>
      )}
    </div>
  );
}
