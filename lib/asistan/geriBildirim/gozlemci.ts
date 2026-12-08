/**
 * NOTYA-ASISTAN-GERI-01 (Kaan, 2026-12-08) — konuşma içi otomatik geri bildirim: BİRLEŞİK sunucu gözlemcisi.
 *
 * TEK sınıflandırıcı (lib/mali/feedback/siniflandir.feedbackSinifla — ucuz, deterministik, LLM YOK) hem
 * Ayşe (doktor) hem Derya (mali) için, hem SES hem YAZI kullanıcı ifadelerinde çalışır. Bir ifade uygulama
 * geri bildirimi (hata / "şu bölüm daha detaylı olmalı" / özellik isteği / uygulama kafa karışıklığı) ise
 * ürünün KENDİ tablosuna yazılır (doktor→doktor_beta_feedback, mali→mali_beta_feedback) ve ürünün KENDİ
 * Telegram botuna iletilir (izole; cross-ürün fallback YOK). Tıbbi/mali/uygulama-KULLANIM isteği ise
 * HİÇBİR ŞEY yapılmaz — asistanın gerçek cevabı asla değişmez, gecikmez.
 *
 * PURE OBSERVER — asistan cevap yolunu (ses/yazı) hiç değiştirmez. Yazım + Telegram her zaman NON-BLOCKING
 * (ürünlerin feedbackYazArkaPlan'ı: void + catch). Sınıflandırma senkron döner (çağıran isterse onay
 * gösterir); yazım arka planda.
 *
 * PHI / KVKK sınırı (kritik): yalnız kullanıcının asistana SÖYLEDİĞİ ifade sınıflandırılır — asistanın
 * ZATEN aldığı metin; yeni bir dinleme EKLENMEZ ve muayene/müvekkil konuşması yakalanmaz. `ozet` kullanıcının
 * KENDİ sözleridir (olduğu gibi, yalnız kırpılır); `baglam` ve `ekran` ürünün sanitizer'ından
 * (detayTemizle / ekranMaskele) geçer; hasta/mükellef adı, kimlik, tutar veya klinik içerik ASLA yazılmaz.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { feedbackSinifla } from '@/lib/mali/feedback/siniflandir'
import { feedbackYaz as doktorYaz } from '@/lib/doktor/feedback/yaz'
import { feedbackYaz as maliYaz } from '@/lib/mali/feedback/yaz'
import type { FeedbackTur } from '@/lib/mali/feedback/tipler'

export type GeriBildirimUrun = 'doktor' | 'mali'

export interface GozlemGirdisi {
  urun: GeriBildirimUrun
  supabase: SupabaseClient
  /** Kullanıcının asistana söylediği ifade (ses transkripti ya da yazılı mesaj). */
  metin: string
  /** Hangi ekran/rota. Doktor tarafında uuid'ler yakala.ekranMaskele ile maskelenir. */
  ekran?: string | null
  /** Giriş kanalı etiketi (ör. ayse_ses, ayse_yazi, derya_ses, derya_chat). */
  kaynak?: string | null
  /** baglam_json.yuzey — yalnız enum/etiket (ör. 'ses' | 'yazi' | 'sohbet'). */
  yuzey?: string
  // doktor (Ayşe)
  doktorId?: string
  /** Hekimin branş slug'ı — kimlik değil, bağlam. */
  brans?: string | null
  // mali (Derya)
  musavirId?: string
  musteriId?: string | null
}

export interface GozlemSonucu {
  /** İfade bir uygulama geri bildirimi miydi? (onay yalnız bu true iken gösterilir) */
  feedback: boolean
  tur: FeedbackTur
  kritik: boolean
  /**
   * NOTYA-ASISTAN-GERI-01 (Kaan, 2026-12-08): the background write + INLINE Telegram send promise (pre-caught,
   * never rejects). feedback=false → undefined. Fire-and-forget callers (chat / mali-chat routes that then await
   * a long assistant turn) may ignore it; the thin voice gözlem routes `await` it (or waitUntil it) so the
   * Telegram send finishes before the serverless function freezes — without it the send was cut off and only
   * the hourly flush cron delivered voice feedback.
   */
  yazim?: Promise<unknown>
}

/**
 * Bir kullanıcı ifadesini gözler. Sınıflandırmayı SENKRON döndürür; geri bildirimse ürünün yazıcısını
 * ARKA PLANDA (non-blocking) tetikler. Asistan cevabını asla bloklamaz/değiştirmez. Girdi eksikse
 * (metin yok / ürün kimliği yok) sessizce { feedback:false } döner.
 */
/**
 * NOTYA-ASISTAN-GERI-02 (Kaan, 2026-12-08): stable content-based dedup key so a branch switch (which calls
 * window.location.reload()) does NOT re-send the last captured feedback. feedbackYaz dedupes on
 * (doktor_id / musavir_id, dedup_anahtar) within 7 gun; keying on the utterance text makes a reload idempotent.
 */
function obsAnahtar(metin: string): string {
  const norm = metin.toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 400)
  let h = 5381
  for (let i = 0; i < norm.length; i++) h = ((h << 5) + h + norm.charCodeAt(i)) >>> 0
  return `obs:${h.toString(36)}`
}

export function geriBildirimGozle(g: GozlemGirdisi): GozlemSonucu {
  const bos: GozlemSonucu = { feedback: false, tur: 'diger', kritik: false }
  const metin = typeof g.metin === 'string' ? g.metin.trim() : ''
  if (!metin) return bos

  const sinif = feedbackSinifla(metin)
  if (!sinif.feedback) return { feedback: false, tur: sinif.tur, kritik: sinif.kritik }

  const yuzey = g.yuzey || 'sohbet'
  let yazim: Promise<unknown> | undefined
  if (g.urun === 'doktor') {
    if (!g.doktorId) return bos
    // feedbackYaz writes the row AND attempts the Telegram send INLINE; the promise is pre-caught so an
    // un-awaited caller never triggers an unhandled rejection (keeps the old fire-and-forget behaviour).
    yazim = doktorYaz(g.supabase, {
      doktorId: g.doktorId,
      ekran: g.ekran ?? null,
      kaynak: g.kaynak ?? 'ayse_asistan',
      brans: g.brans ?? null,
      tur: sinif.tur,
      kritik: sinif.kritik,
      ozet: metin, // hekimin KENDİ sözleri — sistem hasta kaydı EKLEMEZ (PHI/KVKK)
      dedupAnahtar: obsAnahtar(metin),
      baglam: { yuzey },
    }).catch(() => undefined)
  } else {
    if (!g.musavirId) return bos
    yazim = maliYaz(g.supabase, {
      musavirId: g.musavirId,
      musteriId: g.musteriId ?? null,
      ekran: g.ekran ?? null,
      kaynak: g.kaynak ?? 'derya_asistan',
      tur: sinif.tur,
      kritik: sinif.kritik,
      ozet: metin, // müşavirin KENDİ sözleri — sistem mükellef kaydı EKLEMEZ (KVKK)
      dedupAnahtar: obsAnahtar(metin),
      baglam: { yuzey },
    }).catch(() => undefined)
  }
  return { feedback: true, tur: sinif.tur, kritik: sinif.kritik, yazim }
}
