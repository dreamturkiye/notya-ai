'use client';

/**
 * NOTYA-ASISTAN-GERI-01 (Kaan, 2026-12-08) — konuşma içi otomatik geri bildirim onayı (UI).
 *
 * Bir uygulama geri bildirimi yakalandığında asistan panelinde gösterilen küçük, kendiliğinden kapanan
 * onay satırı. Metin TEK ve birebir Kaan'ın istediğidir ("Not aldım. Teşekkür ederim."). Bu onay KİLİTLİ
 * ses/yazı motorundan BAĞIMSIZDIR — asistanın kendi cevabına dokunmaz, konuşma durumuna mesaj EKLEMEZ;
 * yalnız ayrı bir UI bildirimidir. Sesli yakalamada konuşulmaz (ses davranışı değişmesin), yalnız gösterilir.
 */

import { useEffect } from 'react';
import { GERI_BILDIRIM_ACK } from '@/lib/asistan/geriBildirim/sabit';

export default function GeriBildirimOnay({
  acik,
  onKapat,
  arka = '#0F9B8E',
  yazi = '#ffffff',
}: {
  acik: boolean;
  onKapat: () => void;
  arka?: string;
  yazi?: string;
}) {
  useEffect(() => {
    if (!acik) return;
    const t = setTimeout(onKapat, 5000);
    return () => clearTimeout(t);
  }, [acik, onKapat]);

  if (!acik) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        boxSizing: 'border-box',
        maxWidth: 'calc(100vw - 24px)',
        background: arka,
        color: yazi,
        borderRadius: 12,
        padding: '8px 14px',
        fontSize: 13,
        fontWeight: 700,
        lineHeight: 1.45,
        boxShadow: '0 8px 24px rgba(58,44,34,0.22)',
      }}
    >
      {GERI_BILDIRIM_ACK}
    </div>
  );
}
