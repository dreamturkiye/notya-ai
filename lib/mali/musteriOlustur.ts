/**
 * MALI-DERYA-EYLEM-01 — single write path for creating a müşteri (mükellef) + its beyan takvimi.
 *
 * Extracted from the inline logic in /api/mali/musteri-intake so that BOTH the intake route and
 * Derya's `musteri_olustur` action write a müşteri the exact same way (AYSE-EYLEM-MIMARISI §2:
 * "no second write path"). Türkiye only. Every query is scoped by `musavirId` — a müşteri belongs
 * to the müşavir that creates it, and nothing here reads or writes another müşavir's rows.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { olusturEsnafProfil } from '@/lib/mali/esnafEngine'

export interface MusteriGirdi {
  sirket_adi: string
  vergi_no?: string | null
  yetkili_kisi?: string | null
  telefon?: string | null
  email?: string | null
  faaliyet_alani?: string | null
  sirket_turu?: string | null
  calisan_sayisi?: number | null
  notlar?: string | null
  buyuksehirde?: boolean
}

export interface MusteriSonuc {
  musteri: Record<string, unknown>
  beyanSayisi: number
  vergilendirmeUsulu: string
  riskler: string[]
}

export async function musteriOlustur(sb: SupabaseClient, musavirId: string, g: MusteriGirdi): Promise<MusteriSonuc> {
  const ad = String(g.sirket_adi || '').trim()
  if (!ad) throw new Error('Şirket adı gerekli.')

  const { data: musteri, error } = await sb
    .from('mali_musteriler')
    .insert({
      musavir_id: musavirId,
      sirket_adi: ad,
      vergi_no: g.vergi_no?.trim() || null,
      yetkili_kisi: g.yetkili_kisi?.trim() || null,
      telefon: g.telefon?.trim() || null,
      email: g.email?.trim() || null,
      faaliyet_alani: g.faaliyet_alani?.trim() || null,
      sirket_turu: g.sirket_turu || 'sahis',
      notlar: g.notlar?.trim() || null,
      is_active: true,
    })
    .select()
    .single()
  if (error || !musteri) throw new Error(error?.message || 'Müşteri oluşturulamadı.')

  const profil = olusturEsnafProfil(g.faaliyet_alani || ad, g.sirket_turu || 'sahis', Number(g.calisan_sayisi) || 0, g.buyuksehirde !== false)
  const yil = new Date().getFullYear()
  const takvimRows = profil.beyanlar.flatMap((b) =>
    b.aylar.map((ay) => ({
      musavir_id: musavirId,
      musteri_id: (musteri as { id: string }).id,
      beyan_turu: b.beyanTuru,
      son_gun: new Date(yil, ay - 1, b.periyot === 'aylik' ? 26 : b.periyot === '3_aylik' ? 17 : 31).toISOString().split('T')[0],
      tamamlandi: false,
      aciklama: b.aciklama,
      kanun_dayanagi: b.kanunDayanagi,
    }))
  )
  if (takvimRows.length > 0) await sb.from('mali_beyan_takvimi').insert(takvimRows)

  return {
    musteri: musteri as Record<string, unknown>,
    beyanSayisi: takvimRows.length,
    vergilendirmeUsulu: profil.vergilendirmeUsulu,
    riskler: profil.riskler,
  }
}
