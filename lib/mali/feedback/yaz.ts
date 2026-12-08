/**
 * MALI-BETA-FEEDBACK-01 — server writer + kuyruk flush. next/server importu yok (route'lar ve Derya
 * eylem katmanı birlikte kullanabilsin; gorev/yaz.ts deseni).
 *
 * Her şey musavir_id ile kapsanır. Yazım + Telegram gönderimi NON-BLOCKING kullanılmalıdır (çağıran
 * void + catch) — müşavirin sohbeti Telegram yüzünden asla patlamaz.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { feedbackSatiriKur } from './yakala'
import { telegramGonder } from './telegram'
import { MAKS_GONDERIM_DENEMESI, type FeedbackGirdisi, type MaliBetaFeedback } from './tipler'

/** Pasif sinyal dedup penceresi (gün). Aynı anahtar bu pencerede tekrar yazılmaz. */
const DEDUP_GUN = 7
const GUN_MS = 86_400_000

/**
 * NOTYA-FEEDBACK-TELEGRAM-GORUNUM-01: beta testçisinin (müşavir) KENDİ mesleki adı (users.full_name). Mükellef
 * verisi DEĞİL — operatör mesajında gösterilir. Hata/yokluk → null. Hiç throw etmez.
 */
async function testciAdi(sb: SupabaseClient, musavirId: string): Promise<string | null> {
  try {
    const { data } = await sb.from('users').select('full_name, first_name, last_name').eq('id', musavirId).maybeSingle()
    if (!data) return null
    const r = data as { full_name?: string | null; first_name?: string | null; last_name?: string | null }
    const tam = (r.full_name ?? '').trim()
    if (tam) return tam
    const ad = `${(r.first_name ?? '').trim()} ${(r.last_name ?? '').trim()}`.trim()
    return ad || null
  } catch {
    return null
  }
}

export interface FeedbackYazSonuc {
  ok: boolean
  atlandi?: boolean // dedup ya da env eksik
  id?: string
  gonderildi?: boolean
  hata?: string
}

/**
 * Bir feedback satırını yazar ve Telegram'a göndermeyi dener. Pasif sinyal + dedupAnahtar varsa son
 * DEDUP_GUN içinde aynı anahtar varsa HİÇBİR ŞEY yazmaz (spam engeli). Telegram başarısız/atlanırsa
 * satır kuyrukta kalır (gonderildi=false) ve flush cron'u tekrar dener.
 */
export async function feedbackYaz(sb: SupabaseClient, girdi: FeedbackGirdisi): Promise<FeedbackYazSonuc> {
  try {
    const satir = feedbackSatiriKur(girdi)

    if (satir.dedup_anahtar) {
      const esik = new Date(Date.now() - DEDUP_GUN * GUN_MS).toISOString()
      const { data: mevcut } = await sb.from('mali_beta_feedback').select('id')
        .eq('musavir_id', satir.musavir_id).eq('dedup_anahtar', satir.dedup_anahtar)
        .gte('created_at', esik).limit(1).maybeSingle()
      if (mevcut) return { ok: true, atlandi: true } // yakın zamanda zaten yazıldı
    }

    const { data, error } = await sb.from('mali_beta_feedback').insert(satir).select('id, created_at').single()
    if (error || !data) return { ok: false, hata: error?.message ?? 'kayıt yazılamadı' }
    const id = String((data as { id: string }).id)
    const createdAt = (data as { created_at?: string | null }).created_at ?? null

    // Telegram gönderimi (satır yazıldıktan sonra; başarısızsa kuyrukta kalır). Testçi adı service-role ile.
    const ad = await testciAdi(sb, satir.musavir_id)
    const t = await telegramGonder(satir, { ad, createdAt })
    if (t.ok) {
      await sb.from('mali_beta_feedback').update({ gonderildi: true }).eq('id', id)
      return { ok: true, id, gonderildi: true }
    }
    // Atlandı (env eksik) ya da hata → denemeyi artır, hatayı sakla, kuyrukta bırak.
    await sb.from('mali_beta_feedback').update({
      gonderim_denemesi: 1,
      son_hata: (t.hata ?? 'gönderilemedi').slice(0, 500),
    }).eq('id', id)
    return { ok: true, id, gonderildi: false, atlandi: t.atlandi }
  } catch (e) {
    return { ok: false, hata: e instanceof Error ? e.message : 'bilinmeyen hata' }
  }
}

/** Fire-and-forget sarmalayıcı: çağıran turu asla bloklamaz / patlatmaz. */
export function feedbackYazArkaPlan(sb: SupabaseClient, girdi: FeedbackGirdisi): void {
  void feedbackYaz(sb, girdi).catch(() => { /* en iyi gayret — sohbeti asla etkileme */ })
}

export interface KuyrukSonuc { aday: number; gonderildi: number; basarisiz: number; atlandi: boolean }

/**
 * Kuyruk flush: gonderildi=false ve gonderim_denemesi < MAKS olan satırları tekrar gönderir. Env eksikse
 * (atlandi) gönderimi denemez — denemeyi boşa harcamaz. Cron (mali-feedback-flush) çağırır.
 */
export async function feedbackKuyrukGonder(sb: SupabaseClient, limit = 50): Promise<KuyrukSonuc> {
  const sonuc: KuyrukSonuc = { aday: 0, gonderildi: 0, basarisiz: 0, atlandi: false }
  // Env eksikse boşuna denemeyelim (her satırın denemesini şişirmemek için).
  if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_FEEDBACK_CHAT_ID) {
    sonuc.atlandi = true
    return sonuc
  }

  const { data } = await sb.from('mali_beta_feedback')
    .select('id, musavir_id, musteri_id, ekran, kaynak, tur, kritik, ozet, baglam_json, gonderim_denemesi, created_at')
    .eq('gonderildi', false).lt('gonderim_denemesi', MAKS_GONDERIM_DENEMESI)
    .order('created_at', { ascending: true }).limit(limit)

  const satirlar = (data || []) as Array<Pick<MaliBetaFeedback,
    'id' | 'musavir_id' | 'musteri_id' | 'ekran' | 'kaynak' | 'tur' | 'kritik' | 'ozet' | 'baglam_json' | 'gonderim_denemesi' | 'created_at'>>
  sonuc.aday = satirlar.length

  for (const f of satirlar) {
    const t = await telegramGonder(f, { ad: await testciAdi(sb, f.musavir_id), createdAt: f.created_at })
    if (t.ok) {
      await sb.from('mali_beta_feedback').update({ gonderildi: true, son_hata: null }).eq('id', f.id)
      sonuc.gonderildi++
    } else {
      await sb.from('mali_beta_feedback').update({
        gonderim_denemesi: (f.gonderim_denemesi ?? 0) + 1,
        son_hata: (t.hata ?? 'gönderilemedi').slice(0, 500),
      }).eq('id', f.id)
      sonuc.basarisiz++
    }
  }
  return sonuc
}
