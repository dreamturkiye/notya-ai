'use client';

/**
 * NOTYA-ASISTAN-GERI-01 (Kaan, 2026-12-08) — Ayşe konuşma içi otomatik geri bildirim gözlemcisi (global).
 *
 * Layout'ta bir kez mount edilir; her doktor sayfasında (/asistan dahil) asistanın ZATEN gösterdiği son
 * kullanıcı ifadesini (ses: o.messages, yazı: o.yazili.mesajlar) izler. Bir uygulama geri bildirimiyse
 * küçük bir onay satırı gösterir ("Not aldım. Teşekkür ederim.") ve SES ifadesini kilitsiz gözlem ucuna
 * (/api/doktor/feedback/gozlem) iletir; YAZI ifadesi sunucuda (/api/asistan/chat) zaten yakalandığı için
 * yalnız onaylanır (çift yazımı önler).
 *
 * Bu bir GÖZLEMdir — KİLİTLİ ses/yazı motoruna (ses-kilit) DOKUNMAZ: yalnız context'in zaten yayınladığı
 * durumu okur, asistanın cevabını değiştirmez, konuşma durumuna mesaj eklemez. PHI/KVKK: yalnız hekimin
 * asistana söylediği ifadeye bakılır (muayene/hasta konuşması değil); hasta verisi gönderilmez.
 */

import { useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import GeriBildirimOnay from '@/components/asistan/GeriBildirimOnay';
import { useAsistanOturum } from '@/components/asistan/AsistanOturumContext';
import { hekimProfilOturumOku } from '@/lib/doktor/hekimProfilIstemci';
import { doktorFetch } from '@/lib/doktor/oturumFetch';
import { useGeriBildirimGozlem } from '@/lib/asistan/geriBildirim/istemciHook';
import { geriBildirimSesIlet } from '@/lib/asistan/geriBildirim/istemci';

export default function AyseGeriBildirimGozlemci() {
  const o = useAsistanOturum();
  const pathname = usePathname();
  const [onay, setOnay] = useState(false);
  const ekran = pathname || 'ayse-asistan';
  const brans = hekimProfilOturumOku()?.specialty ?? null;

  // SES ifadesi — geri bildirimse onay + kilitsiz gözlem ucuna ilet (yazım + Telegram orada, sunucuda).
  const sesGozle = useGeriBildirimGozlem((metin) => {
    setOnay(true);
    void geriBildirimSesIlet(doktorFetch, '/api/doktor/feedback/gozlem', { metin, ekran, brans });
  }, 'ayse-ses');
  const sonSes = useMemo(() => {
    for (let i = o.messages.length - 1; i >= 0; i--) if (o.messages[i].role === 'user') return o.messages[i];
    return null;
  }, [o.messages]);
  useEffect(() => {
    if (sonSes) sesGozle(`ses:${sonSes.sira}`, sonSes.text);
  }, [sonSes, sesGozle]);

  // YAZI ifadesi — sunucu (/api/asistan/chat) yakalar; burada YALNIZ onay gösterilir (POST yok).
  const yaziGozle = useGeriBildirimGozlem(() => setOnay(true), 'ayse-yazi');
  const sonYazi = useMemo(() => {
    const d = o.yazili.mesajlar.filter((m) => m.rol === 'doktor');
    return d.length ? d[d.length - 1] : null;
  }, [o.yazili.mesajlar]);
  useEffect(() => {
    if (sonYazi) yaziGozle(`yazi:${sonYazi.sira}`, sonYazi.icerik);
  }, [sonYazi, yaziGozle]);

  if (!onay) return null;
  return (
    <div
      className="notya-asistan-geri-onay"
      style={{
        position: 'fixed',
        insetBlockEnd: 'calc(84px + env(safe-area-inset-bottom, 0px))',
        insetInlineEnd: 12,
        zIndex: 46,
        display: 'flex',
        justifyContent: 'flex-end',
        pointerEvents: 'none',
        maxWidth: 'calc(100vw - 24px)',
      }}
    >
      <style>{`@media print { .notya-asistan-geri-onay { display: none !important; } }`}</style>
      <GeriBildirimOnay acik={onay} onKapat={() => setOnay(false)} />
    </div>
  );
}
