/**
 * MALI-GOREV-01 — görev write-core + sekreter otomasyonu. Deliberately free of next/server imports so
 * it can be reused BOTH by the ekip-aware server layer (sunucu.ts) AND by Derya's eylem layer
 * (lib/mali/eylem/eylemler.ts) without pulling the HTTP stack into the pure eylem registry/test chain.
 *
 * Isolation is still enforced: every row is scoped by musavir_id. Scope/ownership checks for a STAFF
 * caller live in sunucu.ts (which calls gorevSatiriEkle after checking); gorevSatiriEkle itself is the
 * single low-level insert path (idempotent on otomatik_anahtar) + the shared audit sanitizer.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { denetimKaydiOlustur } from '@/lib/mali/musteri-dosyasi/denetimKaydi'
import { eksikBelgeBul, isletmeTipiCoz, type BelgeTuru } from '@/lib/mali/muhasebe/eksikBelge'
import { ACIK_DURUMLAR, gorevTuruMu, gorevVarsayilanOncelik, type GorevGirdisi, type MaliGorev } from './tipler'
import { otomatikGorevler, type BeyanRiskSinyali, type EksikBelgeSinyali, VARSAYILAN_RISK_GUN } from './otomasyon'

const GUN = 86_400_000

export function bugunTR(simdi: Date = new Date()): string {
  return simdi.toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' })
}

export interface GorevYazSonuc { ok: boolean; durum?: number; hata?: string; gorev?: MaliGorev | null }

/**
 * THE low-level görev insert. Validates type/title; idempotent for auto görevler (an open row with the
 * same otomatik_anahtar is a no-op); audits. Does NOT do staff scope/ownership checks — the caller
 * (sunucu.gorevOlustur for staff, otomasyon/eylem for the müşavir) is responsible for those.
 */
export async function gorevSatiriEkle(sb: SupabaseClient, musavirId: string, girdi: GorevGirdisi): Promise<GorevYazSonuc> {
  if (!gorevTuruMu(girdi.tur)) return { ok: false, durum: 400, hata: 'Geçersiz görev türü.' }
  if (!String(girdi.baslik || '').trim()) return { ok: false, durum: 400, hata: 'Görev başlığı gerekli.' }

  if (girdi.otomatik_anahtar) {
    const { data: mevcut } = await sb.from('mali_gorevler').select('id')
      .eq('musavir_id', musavirId).eq('otomatik_anahtar', girdi.otomatik_anahtar)
      .in('durum', ACIK_DURUMLAR as unknown as string[]).maybeSingle()
    if (mevcut) return { ok: true, gorev: null } // already open — idempotent no-op
  }

  const satir = {
    musavir_id: musavirId,
    musteri_id: girdi.musteri_id ?? null,
    tur: girdi.tur,
    baslik: String(girdi.baslik).trim(),
    aciklama: girdi.aciklama ?? null,
    atanan_personel_id: girdi.atanan_personel_id ?? null,
    kaynak: girdi.kaynak ?? 'manual',
    oncelik: typeof girdi.oncelik === 'number' ? girdi.oncelik : gorevVarsayilanOncelik(girdi.tur),
    durum: 'bekliyor',
    son_tarih: girdi.son_tarih ?? null,
    taslak_mesaj: girdi.taslak_mesaj ?? null,
    otomatik_anahtar: girdi.otomatik_anahtar ?? null,
    updated_at: new Date().toISOString(),
  }
  const { data, error } = await sb.from('mali_gorevler').insert(satir).select().single()
  if (error) return { ok: false, durum: 500, hata: error.message }

  await sb.from('mali_islem_log').insert(denetimKaydiOlustur({
    musavir_id: musavirId, musteri_id: satir.musteri_id,
    eylem: 'gorev_olustur', detay: { tur: satir.tur, kaynak: satir.kaynak, atandi: Boolean(satir.atanan_personel_id) },
  }))
  return { ok: true, gorev: data as MaliGorev }
}

export interface OtomasyonSonuc { olusturulan: number; aday: number }

/**
 * Sekreter görev otomasyonu — gather the office's existing facts and create görevler for them,
 * idempotently. Eksik belge → belge_topla görev (Derya's reminder as taslak_mesaj); yaklaşan beyan son
 * günü (<= riskGunEsigi) → ara görev. Reuses eksikBelgeBul + mali_beyan_takvimi (the SAME facts the
 * hatırlatma cron and the Fısıltı layer use). Assigns to the office sekreter when one is active; else to
 * the müşavir. Scoped entirely by musavir_id.
 */
export async function sekreterGorevleriOlustur(
  sb: SupabaseClient,
  musavirId: string,
  opts: { riskGunEsigi?: number; kapsam?: 'hepsi' | 'eksik' | 'beyan' } = {},
): Promise<OtomasyonSonuc> {
  const esik = opts.riskGunEsigi ?? VARSAYILAN_RISK_GUN
  const kapsam = opts.kapsam ?? 'hepsi'
  const bugun = bugunTR()
  const donem = bugun.slice(0, 7)

  let atananPersonelId: string | null = null
  try {
    const { data: sek } = await sb.from('mali_personel').select('id')
      .eq('musavir_id', musavirId).eq('rol', 'sekreter').eq('aktif', true)
      .order('davet_kabul_edildi_at', { ascending: true }).limit(1).maybeSingle()
    atananPersonelId = sek ? String((sek as { id: string }).id) : null
  } catch { atananPersonelId = null }

  const { data: musteriler } = await sb.from('mali_musteriler')
    .select('id, sirket_adi, yetkili_kisi, faaliyet_alani').eq('musavir_id', musavirId).eq('is_active', true)
  const adOf = new Map<string, string>()
  const faaliyetOf = new Map<string, string>()
  for (const m of musteriler || []) {
    adOf.set(String(m.id), String(m.sirket_adi || m.yetkili_kisi || ''))
    faaliyetOf.set(String(m.id), String(m.faaliyet_alani || ''))
  }

  const eksikBelge: EksikBelgeSinyali[] = []
  if (kapsam !== 'beyan') {
    for (const [musteriId, faaliyet] of faaliyetOf) {
      const { data: belgeler } = await sb.from('mali_belgeler').select('belge_turu')
        .eq('musavir_id', musavirId).eq('musteri_id', musteriId).eq('donem', donem)
      const gelen = [...new Set((belgeler || []).map((x) => String(x.belge_turu)))] as BelgeTuru[]
      const ad = adOf.get(musteriId) || ''
      const rapor = eksikBelgeBul(isletmeTipiCoz(faaliyet), gelen, ad)
      if (rapor.eksikler.length) {
        eksikBelge.push({ musteriId, musteriAd: ad, donem, eksikAdlari: rapor.eksikler.map((e) => e.ad), hatirlatma: rapor.hatirlatma })
      }
    }
  }

  const beyanRisk: BeyanRiskSinyali[] = []
  if (kapsam !== 'eksik') {
  const ileri = new Date(Date.now() + esik * GUN).toISOString().slice(0, 10)
  const { data: beyanlar } = await sb.from('mali_beyan_takvimi')
    .select('id, musteri_id, beyan_turu, son_gun').eq('musavir_id', musavirId).eq('tamamlandi', false)
    .lte('son_gun', ileri).order('son_gun', { ascending: true }).limit(400)
  for (const b of beyanlar || []) {
    const son = String(b.son_gun).slice(0, 10)
    const gunKaldi = Math.ceil((Date.parse(son) - Date.parse(bugun)) / GUN)
    beyanRisk.push({ beyanId: String(b.id), musteriId: String(b.musteri_id), musteriAd: adOf.get(String(b.musteri_id)) || '', beyanTuru: String(b.beyan_turu), sonGun: son, gunKaldi })
  }
  }

  const adaylar = otomatikGorevler({ eksikBelge, beyanRisk }, { atananPersonelId, riskGunEsigi: esik })
  let olusturulan = 0
  for (const aday of adaylar) {
    const r = await gorevSatiriEkle(sb, musavirId, aday)
    if (r.ok && r.gorev) olusturulan++
  }
  return { olusturulan, aday: adaylar.length }
}
