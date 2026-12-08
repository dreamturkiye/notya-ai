import { NextRequest, NextResponse } from 'next/server'
import { pratikOturum } from '@/lib/doktor/pratikOturum'
import { geriBildirimGozle } from '@/lib/asistan/geriBildirim/gozlemci'

export const dynamic = 'force-dynamic'
export const maxDuration = 15

/**
 * NOTYA-ASISTAN-GERI-01 (Kaan, 2026-12-08) — Ayşe SES ifadesi için kilitsiz otomatik geri bildirim gözlem ucu.
 *
 * Ayşe'nin ses yolu (ElevenLabs ağzı) kullanıcı transkriptini KİLİTLİ sunucu ucunda alır; onu değiştirmeden
 * yakalamak için istemci (kilitsiz AsistanYuzenPanel), asistanın ZATEN gösterdiği kullanıcı baloncuğunu okuyup
 * geri bildirimse bu uca iletir. Yazılı Ayşe (/api/asistan/chat) gözlemi SUNUCUDA yaptığı için istemci yalnız
 * SES ifadelerini buraya POST eder (çift yazımı önler). Sınıflandırma + yazım + Telegram ortak gözlemcide.
 *
 * Bu rota asistanın ses/yazı davranışını DEĞİŞTİRMEZ — yalnız additif bir gözlemdir; hiçbir ses-kilit dosyası
 * çağırmaz. PHI/KVKK: gövdeden YALNIZ hekimin kendi metni (ozet), ekran/rota ve branş kodu alınır — hasta
 * verisi ASLA. doktor_id oturumdaki kullanıcıdan türetilir (istemci veremez); baglam detayTemizle ile sanitize
 * edilir. Yakalama her zaman non-blocking; cevap hızlıca { feedback } döner.
 */
export async function POST(req: NextRequest) {
  const oturum = await pratikOturum(req)
  if ('hata' in oturum) return oturum.hata
  const { supabase, user } = oturum

  const body = (await req.json().catch(() => ({}))) as { metin?: unknown; ekran?: unknown; brans?: unknown }
  const metin = typeof body.metin === 'string' ? body.metin.trim() : ''
  if (!metin || metin.length < 3) return NextResponse.json({ feedback: false })

  const sonuc = geriBildirimGozle({
    urun: 'doktor',
    supabase,
    metin,
    doktorId: user.id,
    ekran: typeof body.ekran === 'string' && body.ekran.trim() ? body.ekran : 'ayse-asistan',
    kaynak: 'ayse_ses',
    brans: typeof body.brans === 'string' && body.brans.trim() ? body.brans : null,
    yuzey: 'ses',
  })
  // NOTYA-ASISTAN-GERI-01 (Kaan, 2026-12-08): voice feedback must reach Telegram INLINE, like text — not only
  // via the hourly flush. feedbackYaz already attempts the send; await it here so the serverless function does
  // not freeze before the send completes (that freeze is why voice rows sat at gönderim_denemesi=0). Best-effort:
  // the pre-caught promise never rejects, and the queue + flush cron stay the retry backstop if the send failed.
  if (sonuc.yazim) await sonuc.yazim
  return NextResponse.json({ feedback: sonuc.feedback })
}
