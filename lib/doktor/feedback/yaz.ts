/**
 * DOKTOR-BETA-FEEDBACK-01 — server writer + kuyruk flush. next/server importu yok (rota ve cron birlikte
 * kullanabilsin; mali feedback yaz.ts deseni).
 *
 * Her şey doktor_id ile kapsanır. Yazım + Telegram gönderimi NON-BLOCKING kullanılabilir (çağıran
 * void + catch). Açık geri bildirimde çağıran await edip kullanıcıya teşekkür gösterebilir.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { feedbackSatiriKur } from './yakala'
import { telegramGonder } from './telegram'
import { MAKS_GONDERIM_DENEMESI, type FeedbackGirdisi, type DoktorBetaFeedback } from './tipler'

/** Dedup penceresi (gün). Aynı anahtar bu pencerede tekrar yazılmaz (açık geri bildirim genelde dedupsuz). */
const DEDUP_GUN = 7
const GUN_MS = 86_400_000

/**
 * NOTYA-FEEDBACK-TELEGRAM-GORUNUM-01: beta testçisinin (hekim) KENDİ mesleki adı (users.full_name). Hasta
 * verisi DEĞİL — operatör mesajında gösterilir. Hata/yokluk → null (gönderici "#id6"e düşer). Hiç throw etmez.
 */
async function testciAdi(sb: SupabaseClient, doctorId: string): Promise<string | null> {
  try {
    const { data } = await sb.from('users').select('full_name, first_name, last_name').eq('id', doctorId).maybeSingle()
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
 * Bir feedback satırını yazar ve Telegram'a göndermeyi dener. dedupAnahtar varsa son DEDUP_GUN içinde
 * aynı anahtar varsa HİÇBİR ŞEY yazmaz. Telegram başarısız/atlanırsa satır kuyrukta kalır
 * (gonderildi=false) ve flush cron'u tekrar dener.
 */
export async function feedbackYaz(sb: SupabaseClient, girdi: FeedbackGirdisi): Promise<FeedbackYazSonuc> {
  try {
    const satir = feedbackSatiriKur(girdi)

    if (satir.dedup_anahtar) {
      const esik = new Date(Date.now() - DEDUP_GUN * GUN_MS).toISOString()
      const { data: mevcut } = await sb.from('doktor_beta_feedback').select('id')
        .eq('doktor_id', satir.doktor_id).eq('dedup_anahtar', satir.dedup_anahtar)
        .gte('created_at', esik).limit(1).maybeSingle()
      if (mevcut) return { ok: true, atlandi: true }
    }

    const { data, error } = await sb.from('doktor_beta_feedback').insert(satir).select('id, created_at').single()
    if (error || !data) return { ok: false, hata: error?.message ?? 'kayıt yazılamadı' }
    const id = String((data as { id: string }).id)
    const createdAt = (data as { created_at?: string | null }).created_at ?? null

    // NOTYA-FEEDBACK-TELEGRAM-GORUNUM-01: resolve the beta tester's own professional name (NOT patient data)
    // service-role side so the Telegram message shows it. Best-effort — a missing name falls back to "#id6".
    const ad = await testciAdi(sb, satir.doktor_id)
    const t = await telegramGonder(satir, { ad, createdAt })
    if (t.ok) {
      await sb.from('doktor_beta_feedback').update({ gonderildi: true }).eq('id', id)
      return { ok: true, id, gonderildi: true }
    }
    await sb.from('doktor_beta_feedback').update({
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
  void feedbackYaz(sb, girdi).catch(() => { /* en iyi gayret */ })
}

export interface KuyrukSonuc { aday: number; gonderildi: number; basarisiz: number; atlandi: boolean }

/**
 * Kuyruk flush: gonderildi=false ve gonderim_denemesi < MAKS olan satırları tekrar gönderir. Env eksikse
 * (atlandi) gönderimi denemez. Cron (doktor-feedback-flush) çağırır.
 */
export async function feedbackKuyrukGonder(sb: SupabaseClient, limit = 50): Promise<KuyrukSonuc> {
  const sonuc: KuyrukSonuc = { aday: 0, gonderildi: 0, basarisiz: 0, atlandi: false }
  // Doktor KENDİ botunu kullanır (mali env'e ASLA düşmez). Hedef eksikse boşuna denemeyelim.
  if (!process.env.TELEGRAM_DOKTOR_BOT_TOKEN || !process.env.TELEGRAM_DOKTOR_CHAT_ID) {
    sonuc.atlandi = true
    return sonuc
  }

  const { data } = await sb.from('doktor_beta_feedback')
    .select('id, doktor_id, ekran, kaynak, brans, tur, kritik, ozet, baglam_json, gonderim_denemesi, created_at')
    .eq('gonderildi', false).lt('gonderim_denemesi', MAKS_GONDERIM_DENEMESI)
    .order('created_at', { ascending: true }).limit(limit)

  const satirlar = (data || []) as Array<Pick<DoktorBetaFeedback,
    'id' | 'doktor_id' | 'ekran' | 'kaynak' | 'brans' | 'tur' | 'kritik' | 'ozet' | 'baglam_json' | 'gonderim_denemesi' | 'created_at'>>
  sonuc.aday = satirlar.length

  for (const f of satirlar) {
    const t = await telegramGonder(f, { ad: await testciAdi(sb, f.doktor_id), createdAt: f.created_at })
    if (t.ok) {
      await sb.from('doktor_beta_feedback').update({ gonderildi: true, son_hata: null }).eq('id', f.id)
      sonuc.gonderildi++
    } else {
      await sb.from('doktor_beta_feedback').update({
        gonderim_denemesi: (f.gonderim_denemesi ?? 0) + 1,
        son_hata: (t.hata ?? 'gönderilemedi').slice(0, 500),
      }).eq('id', f.id)
      sonuc.basarisiz++
    }
  }
  return sonuc
}
