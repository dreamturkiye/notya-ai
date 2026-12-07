/**
 * MALI-BETA-FEEDBACK-01 — pasif sinyaller (ucuzca tespit edilenler).
 *
 * Müşavir açıkça yazmasa bile, ürünün nerede sürttüğünü gösteren davranışlar: en net ve en ucuz olanı
 * SIK DÜZELTİLEN HESAP KODU'dur (müşavir aynı firma için Derya'nın/önceki onayın hesap kodunu değiştirir).
 * Bu bir 'pasif_sinyal' feedback'i olarak yazılır (dedup'lu, non-blocking).
 *
 * KVKK: firma/mükellef ADI buraya ASLA düz yazılmaz. Dedup anahtarı ve bağlam yalnız iç id / hash /
 * kod / sayı taşır; ozet sistem-üretimi, nötr bir Türkçe cümledir (mükellef adı içermez).
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { sha256 } from '@/lib/mali/musteri-dosyasi/denetimKaydi'
import { feedbackYaz } from './yaz'
import type { FeedbackGirdisi } from './tipler'

/** Hesap kodu bir tutar/vergi değil; yine de güvenli, kısa bir koddur. Aşırı uzun girdiyi kırp. */
function kodKisalt(k: unknown): string {
  return String(k ?? '').trim().slice(0, 40)
}

export interface HesapKoduDuzeltmeGirdisi {
  musavirId: string
  musteriId?: string | null
  /** Firma adı (mükellef adı olabilir — ASLA düz saklanmaz, yalnız dedup için hash'lenir). */
  firmaAdi?: string | null
  yeniKod: string
  ekran?: string | null
}

/**
 * Müşavir bir firma için hesap kodu onaylarken, aynı firma için YAKIN zamanda FARKLI bir kod onaylanmışsa
 * bu bir "sık düzeltme" sinyalidir. mali_hesap_kodu_ogrenme geçmişinden (migration 227) bakar; non-blocking,
 * dedup'lu. Tablo yoksa sessizce hiçbir şey yapmaz (en iyi gayret).
 */
export async function hesapKoduDuzeltmeYakala(sb: SupabaseClient, g: HesapKoduDuzeltmeGirdisi): Promise<void> {
  try {
    const yeni = kodKisalt(g.yeniKod)
    if (!yeni) return
    const firma = (g.firmaAdi ?? '').trim()
    // Geçmişi firma ya da müşteri ile daralt (yalnız bu müşavirin kayıtları).
    let q = sb.from('mali_hesap_kodu_ogrenme').select('hesap_kodu, onay_tarihi, firma_adi, musteri_id')
      .eq('musavir_id', g.musavirId).order('onay_tarihi', { ascending: false }).limit(20)
    if (g.musteriId) q = q.eq('musteri_id', g.musteriId)
    else if (firma) q = q.eq('firma_adi', firma)
    const { data } = await q
    const gecmis = (data || []) as Array<{ hesap_kodu: string }>
    if (!gecmis.length) return

    // Aynı firma/müşteri için farklı bir önceki kod var mı? (düzeltme)
    const oncekiFarkli = gecmis.find((r) => kodKisalt(r.hesap_kodu) && kodKisalt(r.hesap_kodu) !== yeni)
    if (!oncekiFarkli) return

    // Dedup: müşteri id varsa onunla; yoksa firma adının hash'iyle (adı düz saklamadan).
    const dedupAnahtar = g.musteriId
      ? `hesap_kodu_duzeltme:m:${g.musteriId}`
      : `hesap_kodu_duzeltme:f:${sha256(firma || 'anon').slice(0, 24)}`

    const girdi: FeedbackGirdisi = {
      musavirId: g.musavirId,
      musteriId: g.musteriId ?? null,
      ekran: g.ekran ?? 'hesap-kodu',
      kaynak: 'pasif_hesap_kodu',
      tur: 'pasif_sinyal',
      kritik: false,
      // Sistem-üretimi, nötr (mükellef adı YOK). Hesap kodları PII değildir, güvenle gösterilebilir.
      ozet: `Aynı mükellef için hesap kodu düzeltildi (önceki ${kodKisalt(oncekiFarkli.hesap_kodu)} → yeni ${yeni}).`,
      baglam: { sinyal: 'hesap_kodu_duzeltme', onceki_kod: kodKisalt(oncekiFarkli.hesap_kodu), yeni_kod: yeni },
      dedupAnahtar,
    }
    // Onay yolu bir sohbet değil; satırın kesin düşmesi için beklenir (dedup zaten spam'i engeller).
    await feedbackYaz(sb, girdi)
  } catch { /* tablo yok / geçici hata → sessizce geç (en iyi gayret, non-blocking) */ }
}
