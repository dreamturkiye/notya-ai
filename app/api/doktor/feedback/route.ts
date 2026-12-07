import { NextRequest, NextResponse } from 'next/server'
import { pratikOturum } from '@/lib/doktor/pratikOturum'
import { betaBransSecimiAcikMi } from '@/lib/auth/superuserBranslar'
import { feedbackSinifla } from '@/lib/mali/feedback/siniflandir'
import { feedbackYaz } from '@/lib/doktor/feedback/yaz'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

/**
 * DOKTOR-BETA-FEEDBACK-01 — beta test hekiminin AÇIK geri bildirimi (A / Ayşe panelindeki "Geri bildirim").
 *
 * Tetikleyici AÇIKTIR: hekim bilinçli olarak "Geri bildirim" eylemine dokunup uygulama HAKKINDA bir not
 * yazar (cihaz klavyesiyle dikte edebilir — yeni ses kodu YOK). Ayşe klinik sohbeti ASLA pasif taranmaz;
 * yalnızca bu rotaya POST edilen açık metin kaydedilir. Not sınıflandırılıp (mali feedbackSinifla yeniden
 * kullanılır) tür/kritiklik belirlenir ve her zaman (açık olduğundan) kaydedilir + AYNI Telegram botuyla
 * Kaan'a "DOKTOR" ön ekiyle iletilir.
 *
 * PHI/KVKK: gövdeden YALNIZ hekimin kendi metni (ozet), ekran/rota ve branş kodu alınır — hasta verisi
 * ASLA. doktor_id oturumdaki kullanıcıdan türetilir (istemci veremez). baglam detayTemizle ile sanitize
 * edilir. Beta kapısı: NEXT_PUBLIC_BETA_BRANS_SECIM (betaBransSecimiAcikMi) — beta test hekimleri.
 * TÜRKİYE (main) önce; ülke build'lerine henüz taşınmaz.
 */
export async function POST(req: NextRequest) {
  const oturum = await pratikOturum(req)
  if ('hata' in oturum) return oturum.hata
  const { supabase, user } = oturum

  // Beta kapısı — açık değilse affordance gösterilmez; yine de sunucuda doğrula.
  if (!betaBransSecimiAcikMi()) {
    return NextResponse.json({ error: 'Geri bildirim şu anda yalnız beta test hekimlerine açık.' }, { status: 403 })
  }

  const body = await req.json().catch(() => ({})) as { ozet?: unknown; ekran?: unknown; brans?: unknown }
  const ozet = typeof body.ozet === 'string' ? body.ozet.trim() : ''
  if (!ozet || ozet.length < 3) {
    return NextResponse.json({ error: 'Lütfen kısa bir geri bildirim yazın.' }, { status: 400 })
  }

  // Açık geri bildirim HER ZAMAN kaydedilir; sınıflandırma yalnız tür + kritiklik (KRİTİK ön eki) içindir.
  const sinif = feedbackSinifla(ozet)
  const ekran = typeof body.ekran === 'string' && body.ekran.trim() ? body.ekran : 'ayse-paneli'
  const brans = typeof body.brans === 'string' && body.brans.trim() ? body.brans : null

  const sonuc = await feedbackYaz(supabase, {
    doktorId: user.id,
    ekran,
    kaynak: 'ayse_paneli',
    brans,
    tur: sinif.feedback ? sinif.tur : 'diger',
    kritik: sinif.kritik,
    ozet, // hekimin KENDİ sözleri — sistem hasta kaydı eklemez
    baglam: { yuzey: 'ayse_paneli' },
  })

  if (!sonuc.ok) {
    return NextResponse.json({ error: 'Geri bildirim kaydedilemedi, lütfen tekrar deneyin.' }, { status: 500 })
  }
  // gonderildi=false olsa bile satır kuyrukta — hekime başarı gösterilir (cron drenajı şeffaf).
  return NextResponse.json({ success: true })
}
