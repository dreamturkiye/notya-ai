'use client';

/**
 * DOKTOR-BETA-FEEDBACK-01 (Kaan, 2026-12-07) — A / Ayşe panelindeki AÇIK "Geri bildirim" bestesi.
 *
 * Beta test hekimi uygulama HAKKINDA kısa bir not yazar (cihaz klavyesiyle dikte edebilir — YENİ SES
 * KODU YOK; bu yalnız düz bir metin alanı) ve Gönder'e basar. Not /api/doktor/feedback'e POST edilir;
 * sunucu doktor_id'yi oturumdan türetir, notu sınıflandırır, doktor_beta_feedback'e yazar ve AYNI
 * Telegram botuyla Kaan'a "DOKTOR" ön ekiyle iletir.
 *
 * PHI/KVKK SINIRI (bilinçli tasarım): burada YALNIZ hekimin kendi yazdığı metin, açık olduğu ekranın
 * rotası ve branş kodu gönderilir. Hasta verisi (ad, TC kimlik, klinik içerik, SOAP) ASLA toplanmaz;
 * Ayşe ile yürüyen klinik sohbet ASLA okunmaz/gönderilmez. Tetikleyici açıktır (bu buton), pasif tarama
 * DEĞİL. Beta kapısı çağırandadır (betaBransSecimiAcikMi) — bu beste yalnız beta hekimlere gösterilir.
 */

import { useState } from 'react';
import { doktorFetch } from '@/lib/doktor/oturumFetch';
import { CHROME_RENK } from '@/lib/doktor/chromeTheme';

type Durum = 'yaz' | 'gonderiliyor' | 'gonderildi' | 'hata';

export default function AyseGeriBildirim({ ekran, brans, onKapat }: { ekran: string; brans: string | null; onKapat: () => void }) {
  const [metin, setMetin] = useState('');
  const [durum, setDurum] = useState<Durum>('yaz');
  const [hata, setHata] = useState('');

  async function gonder() {
    const ozet = metin.trim();
    if (ozet.length < 3) { setHata('Lütfen kısa bir geri bildirim yazın.'); return; }
    setDurum('gonderiliyor'); setHata('');
    try {
      // PHI: yalnız hekimin metni + ekran rotası + branş kodu — hasta verisi gönderilmez.
      const r = await doktorFetch('/api/doktor/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ozet, ekran, brans }),
      });
      if (r.ok) { setDurum('gonderildi'); setMetin(''); }
      else {
        const j = await r.json().catch(() => ({}));
        setHata((j as { error?: string })?.error || 'Gönderilemedi, lütfen tekrar deneyin.');
        setDurum('hata');
      }
    } catch {
      setHata('Bağlantı hatası, lütfen tekrar deneyin.');
      setDurum('hata');
    }
  }

  if (durum === 'gonderildi') {
    return (
      <div style={{ padding: '10px 12px', fontSize: 13, color: CHROME_RENK.ink, lineHeight: 1.5 }}>
        <div style={{ fontWeight: 700, marginBottom: 4 }}>Teşekkürler!</div>
        <div style={{ color: CHROME_RENK.muted }}>Geri bildiriminiz ekibe iletildi.</div>
        <button type="button" onClick={onKapat}
          style={{ marginBlockStart: 10, minHeight: 44, width: '100%', borderRadius: 10, background: CHROME_RENK.pine, border: 'none', color: '#faf6ee', fontSize: 13.5, fontWeight: 700, cursor: 'pointer' }}>
          Kapat
        </button>
      </div>
    );
  }

  const gonderiliyor = durum === 'gonderiliyor';
  return (
    <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ fontSize: 12.5, color: CHROME_RENK.muted, lineHeight: 1.5 }}>
        Uygulama hakkında kısa bir geri bildirim yazın. Yalnız yazdığınız iletilir — hasta bilgisi gönderilmez.
      </div>
      <textarea
        value={metin}
        onChange={(e) => setMetin(e.target.value)}
        placeholder="Ör. randevu ekranında kaydet butonu çalışmıyor…"
        aria-label="Geri bildiriminiz"
        maxLength={2000}
        rows={4}
        disabled={gonderiliyor}
        style={{ width: '100%', boxSizing: 'border-box', resize: 'vertical', minHeight: 88, background: '#FFFFFF', border: `1px solid ${CHROME_RENK.border}`, color: CHROME_RENK.ink, borderRadius: 10, padding: '8px 10px', fontSize: 16, fontFamily: 'inherit', lineHeight: 1.45 }}
      />
      {hata && (
        <div role="alert" style={{ fontSize: 12.5, color: CHROME_RENK.warn, lineHeight: 1.4 }}>{hata}</div>
      )}
      <div style={{ display: 'flex', gap: 6 }}>
        <button type="button" onClick={onKapat} disabled={gonderiliyor}
          style={{ flex: 1, minHeight: 44, borderRadius: 10, background: 'transparent', border: `1px solid ${CHROME_RENK.border}`, color: CHROME_RENK.muted, fontSize: 13.5, fontWeight: 700, cursor: 'pointer' }}>
          Vazgeç
        </button>
        <button type="button" onClick={() => void gonder()} disabled={gonderiliyor || metin.trim().length < 3}
          style={{ flex: 1, minHeight: 44, borderRadius: 10, background: CHROME_RENK.pine, border: 'none', color: '#faf6ee', fontSize: 13.5, fontWeight: 700, cursor: 'pointer', opacity: gonderiliyor || metin.trim().length < 3 ? 0.5 : 1 }}>
          {gonderiliyor ? 'Gönderiliyor…' : 'Gönder'}
        </button>
      </div>
    </div>
  );
}
