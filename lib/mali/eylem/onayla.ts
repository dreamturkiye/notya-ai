/**
 * MALI-DERYA-EYLEM-01 — COMMIT. Derya'nın hazırladığı bir kaydın gerçek olduğu TEK yer.
 *
 * Sıra yük taşır (core/eylemler/onayla.ts ile aynı):
 *   1. öneri id VE musavir_id ile yüklenir            → başka müşavirin taslağı yok sayılır
 *   2. mükellef sahipliği yeniden doğrulanır          → müşavir/mükellef izolasyonu, derinlemesine
 *   3. 24 saat süre                                   → bayat kart dokunulamaz
 *   4. KORUMALI UPDATE taslak → onaylandi (tek ifade) → idempotentlik: çift dokunuş kaybeder
 *   5. değerlerin zod ile yeniden doğrulanması
 *   6. zorunlu alanlar, makullük, mükerrer            → onay anında yeniden koşar
 *   7. calistir()                                     → paylaşılan yazım yolu
 *   8. mali_eylem_kayitlari                           → hazırlayan Derya, onaylayan müşavir
 * 7. adım fırlarsa 4. adımın kilidi `taslak`'a geri bırakılır — başarısız yazım öneriyi tüketmez.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { maliEylemBul } from './kayit'
import { veriNormalize, tarihAlanlariGecerliMi } from '@/core/eylemler/sema'
import { maliBugun, type MaliEylemBaglami, type MaliEylemOnerisi, type MaliEylemSonucu, type MukellefOzeti } from './tipler'

export const MALI_ONERI_OMRU_MS = 24 * 3600e3

export type MaliOnaySonucu =
  | { ok: true; kayitId: string; sonuc: MaliEylemSonucu; etiket: string }
  | { ok: false; durum: number; hata: string }

export interface MaliOnayGirdisi {
  supabase: SupabaseClient
  musavirId: string
  oneriId: string
  /** Müşavirin kartta düzelttiği alanlar. Yalnız bilinen alan anahtarları dikkate alınır. */
  duzeltmeler?: Record<string, unknown>
  mesajId?: string | null
}

async function oneriYukle(sb: SupabaseClient, musavirId: string, oneriId: string): Promise<MaliEylemOnerisi | null> {
  const { data } = await sb.from('mali_eylem_onerileri').select('*').eq('id', oneriId).eq('musavir_id', musavirId).maybeSingle()
  return (data as MaliEylemOnerisi | null) ?? null
}

export function maliSuresiDolduMu(o: { created_at: string }, simdi = Date.now()): boolean {
  const t = new Date(o.created_at).getTime()
  return Number.isFinite(t) && simdi - t > MALI_ONERI_OMRU_MS
}

/** Mükellef özetini müşavir-kapsamlı olarak çöz. Yabancı/pasif müşteri → null (fail closed). */
async function mukellefCoz(sb: SupabaseClient, musavirId: string, musteriId: string | null): Promise<MukellefOzeti | null> {
  if (!musteriId) return null
  const { data } = await sb.from('mali_musteriler').select('id, sirket_adi, vergi_no, sirket_turu, is_active').eq('id', musteriId).eq('musavir_id', musavirId).maybeSingle()
  if (!data || (data as { is_active?: boolean }).is_active === false) return null
  const m = data as Record<string, unknown>
  return { id: String(m.id), ad: String(m.sirket_adi || ''), vergiNo: (m.vergi_no as string) ?? null, sirketTuru: (m.sirket_turu as string) ?? null }
}

export async function maliEylemOnayla(g: MaliOnayGirdisi): Promise<MaliOnaySonucu> {
  const { supabase: sb, musavirId } = g
  const oneri = await oneriYukle(sb, musavirId, g.oneriId)
  if (!oneri) return { ok: false, durum: 404, hata: 'Öneri bulunamadı.' }
  if (oneri.durum === 'onaylandi') return { ok: false, durum: 409, hata: 'Bu öneri zaten kaydedildi.' }
  if (oneri.durum !== 'taslak') return { ok: false, durum: 409, hata: 'Bu öneri artık geçerli değil.' }

  const eylem = maliEylemBul(oneri.eylem_anahtar)
  if (!eylem) return { ok: false, durum: 400, hata: 'Bu eylem artık tanımlı değil.' }

  // Müşavir/mükellef izolasyonu: taslak bir müşteri_id taşıyorsa, onunla bir şey yazmadan önce
  // hâlâ bu müşavirin mükellefi olduğunu kanıtla (fail closed). musteri_olustur mükellefsizdir.
  const mukellef = await mukellefCoz(sb, musavirId, oneri.musteri_id)
  if (eylem.mukellefGerekli && !mukellef) return { ok: false, durum: 404, hata: 'Mükellef bulunamadı.' }

  if (maliSuresiDolduMu(oneri)) {
    await sb.from('mali_eylem_onerileri').update({ durum: 'suresi_doldu', karar_at: new Date().toISOString() }).eq('id', oneri.id).eq('musavir_id', musavirId).eq('durum', 'taslak')
    return { ok: false, durum: 410, hata: 'Bu öneri 24 saati geçtiği için düştü. Derya’ya tekrar sorun.' }
  }

  // Müşavirin düzeltmelerini öneri üzerine birleştir (yalnız bilinen alan anahtarları).
  const birlesik: Record<string, unknown> = { ...(oneri.veri || {}) }
  for (const a of eylem.alanlar) {
    const d = g.duzeltmeler?.[a.anahtar]
    if (d !== undefined) birlesik[a.anahtar] = d
  }
  const veri = veriNormalize(eylem.alanlar, birlesik)

  const tarihHatasi = tarihAlanlariGecerliMi(eylem.alanlar, veri)
  if (tarihHatasi) return { ok: false, durum: 400, hata: tarihHatasi }

  const dogrulama = eylem.sema.safeParse(veri)
  if (!dogrulama.success) {
    const ilk = dogrulama.error.issues[0]
    const alan = eylem.alanlar.find((a) => a.anahtar === ilk?.path?.[0])
    return { ok: false, durum: 400, hata: `${alan?.etiket || 'Alan'} geçersiz.` }
  }

  const eksik = eylem.zorunlu.filter((k) => veri[k] === undefined || veri[k] === null || veri[k] === '')
  if (eksik.length) {
    const etiketler = eksik.map((k) => eylem.alanlar.find((a) => a.anahtar === k)?.etiket || k)
    return { ok: false, durum: 400, hata: `Şu alanlar boş: ${etiketler.join(', ')}. Doldurup tekrar kaydedin.` }
  }

  const ctx: MaliEylemBaglami = { supabase: sb, musavirId, mukellef, oneriId: oneri.id, bugun: maliBugun() }

  const makul = eylem.makullukKontrol?.(ctx, veri)
  if (makul) return { ok: false, durum: 400, hata: makul }

  // Idempotentlik: tek korumalı ifade taslak → onaylandi. İki eşzamanlı dokunuştan yalnız biri kazanır.
  const { data: kilit } = await sb
    .from('mali_eylem_onerileri')
    .update({ durum: 'onaylandi', veri, karar_at: new Date().toISOString() })
    .eq('id', oneri.id)
    .eq('musavir_id', musavirId)
    .eq('durum', 'taslak')
    .select('id')
  if (!kilit || kilit.length === 0) return { ok: false, durum: 409, hata: 'Bu öneri zaten işlendi.' }

  const serbestBirak = async () => {
    await sb.from('mali_eylem_onerileri').update({ durum: 'taslak', karar_at: null }).eq('id', oneri.id).eq('musavir_id', musavirId)
  }

  let sonuc: MaliEylemSonucu
  try {
    sonuc = await eylem.calistir(ctx, veri)
  } catch (e) {
    await serbestBirak()
    return { ok: false, durum: 400, hata: e instanceof Error ? e.message : 'Kaydedilemedi.' }
  }

  const { data: kayit, error: kayitHatasi } = await sb
    .from('mali_eylem_kayitlari')
    .insert({
      oneri_id: oneri.id,
      musavir_id: musavirId,
      musteri_id: mukellef?.id ?? sonuc.hedefId ?? null,
      eylem_anahtar: eylem.anahtar,
      hedef_tablo: sonuc.hedefTablo,
      hedef_id: sonuc.hedefId,
      once: sonuc.once ?? null,
      sonra: sonuc.sonra,
      kaynak: 'derya_oneri',
      mesaj_id: g.mesajId ?? null,
    })
    .select('id')
    .single()
  if (kayitHatasi) console.error('[mali-eylem] denetim satırı yazılamadı', kayitHatasi.message)

  return { ok: true, kayitId: String(kayit?.id || ''), sonuc, etiket: eylem.etiket }
}

export async function maliEylemVazgec(sb: SupabaseClient, musavirId: string, oneriId: string): Promise<boolean> {
  const { data } = await sb
    .from('mali_eylem_onerileri')
    .update({ durum: 'vazgecildi', karar_at: new Date().toISOString() })
    .eq('id', oneriId)
    .eq('musavir_id', musavirId)
    .eq('durum', 'taslak')
    .select('id')
  return Boolean(data && data.length)
}

/** T1 için 24 saat içinde yumuşak geri alma. Kayıt + öneri müşavir-kapsamlı yüklenir. */
export async function maliEylemGeriAl(sb: SupabaseClient, musavirId: string, oneriId: string): Promise<MaliOnaySonucu> {
  const oneri = await oneriYukle(sb, musavirId, oneriId)
  if (!oneri) return { ok: false, durum: 404, hata: 'Öneri bulunamadı.' }
  if (oneri.durum !== 'onaylandi') return { ok: false, durum: 409, hata: 'Bu öneri geri alınabilir durumda değil.' }
  const eylem = maliEylemBul(oneri.eylem_anahtar)
  if (!eylem?.geriAl) return { ok: false, durum: 400, hata: 'Bu eylem geri alınamaz.' }
  const { data: kayit } = await sb.from('mali_eylem_kayitlari').select('*').eq('oneri_id', oneriId).eq('musavir_id', musavirId).is('geri_alindi_at', null).maybeSingle()
  if (!kayit) return { ok: false, durum: 404, hata: 'Kayıt bulunamadı veya zaten geri alınmış.' }
  if (maliSuresiDolduMu({ created_at: String((kayit as { created_at?: string }).created_at || oneri.created_at) })) {
    return { ok: false, durum: 410, hata: 'Geri alma süresi (24 saat) doldu.' }
  }
  const k = kayit as Record<string, unknown>
  const mukellef = await mukellefCoz(sb, musavirId, oneri.musteri_id)
  const ctx: MaliEylemBaglami = { supabase: sb, musavirId, mukellef, oneriId, bugun: maliBugun() }
  try {
    await eylem.geriAl(ctx, { hedefTablo: String(k.hedef_tablo || ''), hedefId: String(k.hedef_id || ''), once: (k.once as Record<string, unknown>) ?? null, sonra: (k.sonra as Record<string, unknown>) ?? null })
  } catch (e) {
    return { ok: false, durum: 400, hata: e instanceof Error ? e.message : 'Geri alınamadı.' }
  }
  await sb.from('mali_eylem_kayitlari').update({ geri_alindi_at: new Date().toISOString() }).eq('id', String(k.id)).eq('musavir_id', musavirId)
  await sb.from('mali_eylem_onerileri').update({ durum: 'vazgecildi' }).eq('id', oneriId).eq('musavir_id', musavirId)
  return { ok: true, kayitId: String(k.id), sonuc: { hedefTablo: String(k.hedef_tablo || ''), hedefId: String(k.hedef_id || ''), sonra: {} }, etiket: eylem.etiket }
}
