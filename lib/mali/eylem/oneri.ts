/**
 * MALI-DERYA-EYLEM-01 — model eylemi → `mali_eylem_onerileri` satırı (bir taslak, asla bir kayıt).
 *
 * Yapısal güvenlik özelliği (core/eylemler/oneri.ts ile aynı): açık bir `tahmin` değeri ASLA değer
 * olarak saklanmaz — alan boşaltılır ve `eksik_alanlar`'a yazılır, kart onu sarı-boş gösterir,
 * müşavir elle doldurur. Kaynak eksikse değer tutulur, `belirsiz` işaretlenir, kartta uyarılır.
 *
 * musteri_id SUNUCUDA çözülür (ctx.mukellef) ve buraya geçirilir; model çıktısından bir müşteri
 * kimliği okunmaz. Hiçbir şey yazılmaz — müşavir kartta onaylayacak.
 */
import { randomUUID } from 'node:crypto'
import { maliEylemBul } from './kayit'
import { maliEylemUygunMu, type MaliAracSuzgeci } from './araclar'
import { veriNormalize, tarihAlanlariGecerliMi } from '@/core/eylemler/sema'
import { kartAlanlari, type MaliAlanKaynak, type MaliEylemBaglami, type MaliHazirOneri, type MaliKaynak, type MaliYuzey } from './tipler'

const GECERLI_KAYNAK = new Set<MaliKaynak>(['musavir_soyledi', 'dosyadan', 'tahmin'])

/** Model `alan_kaynaklari` nesnesini çöz; doktor sözcüğü (`doktor_soyledi`) gelirse müşavire eşle. */
export function maliKaynaklariCoz(ham: unknown): Record<string, MaliAlanKaynak> {
  const out: Record<string, MaliAlanKaynak> = {}
  if (!ham || typeof ham !== 'object' || Array.isArray(ham)) return out
  for (const [alan, deger] of Object.entries(ham as Record<string, unknown>)) {
    if (!deger || typeof deger !== 'object') continue
    const d = deger as Record<string, unknown>
    let k = String(d.kaynak || '')
    if (k === 'doktor_soyledi') k = 'musavir_soyledi'
    if (!GECERLI_KAYNAK.has(k as MaliKaynak)) continue
    out[alan] = { kaynak: k as MaliKaynak, alinti: typeof d.alinti === 'string' ? d.alinti.slice(0, 400) : null }
  }
  return out
}

/** Yalnız açık `tahmin` değerlerini düşür. Kaynak eksikse değeri tut + `belirsiz` işaretle. */
export function maliTahminleriAyikla(
  veri: Record<string, unknown>,
  kaynaklar: Record<string, MaliAlanKaynak>
): { veri: Record<string, unknown>; dusen: string[]; belirsiz: string[] } {
  const temiz: Record<string, unknown> = {}
  const dusen: string[] = []
  const belirsiz: string[] = []
  for (const [alan, deger] of Object.entries(veri)) {
    const k = kaynaklar[alan]?.kaynak
    if (k === 'musavir_soyledi' || k === 'dosyadan') temiz[alan] = deger
    else if (k === 'tahmin') dusen.push(alan)
    else {
      temiz[alan] = deger
      belirsiz.push(alan)
      kaynaklar[alan] = { kaynak: 'belirsiz', alinti: kaynaklar[alan]?.alinti ?? null }
    }
  }
  return { veri: temiz, dusen, belirsiz }
}

export interface MaliOneriGirdisi {
  ctx: MaliEylemBaglami
  /** Model araç adı. Bilinmeyen / T3 / bu konuşmada uygun değil → null, sessizce. */
  anahtar: string
  /** Modelin ham girdisi (payload + alan_kaynaklari). */
  girdi: Record<string, unknown>
  yuzey: MaliYuzey
  grupId?: string | null
  mesajId?: string | null
  suzgec: MaliAracSuzgeci
}

export async function maliOneriHazirla(g: MaliOneriGirdisi): Promise<MaliHazirOneri | null> {
  const eylem = maliEylemBul(g.anahtar)
  if (!eylem) return null
  if (!maliEylemUygunMu(eylem, g.suzgec)) return null

  const kaynaklar = maliKaynaklariCoz(g.girdi.alan_kaynaklari)
  const modelAlanlari = new Set(eylem.alanlar.map((a) => a.anahtar))
  const ham: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(g.girdi)) if (modelAlanlari.has(k)) ham[k] = v

  const { veri: kaynakli, dusen } = maliTahminleriAyikla(ham, kaynaklar)
  const veri = veriNormalize(eylem.alanlar, kaynakli)

  // Bozuk gelen bir tarih bir tahminden değerli değildir.
  const tarihHatasi = tarihAlanlariGecerliMi(eylem.alanlar, veri)
  if (tarihHatasi) {
    for (const a of eylem.alanlar) if (a.tip === 'tarih') { delete veri[a.anahtar]; if (!dusen.includes(a.anahtar)) dusen.push(a.anahtar) }
  }

  const eksik = [
    ...eylem.zorunlu.filter((a) => veri[a] === undefined || veri[a] === null || veri[a] === ''),
    ...dusen.filter((a) => eylem.zorunlu.includes(a) === false && modelAlanlari.has(a)),
  ]

  const uyarilar: string[] = []
  const makul = eylem.makullukKontrol?.(g.ctx, veri)
  if (makul) uyarilar.push(makul)
  for (const a of Object.keys(kaynaklar)) {
    if (kaynaklar[a].kaynak === 'belirsiz' && modelAlanlari.has(a)) {
      const etiket = eylem.alanlar.find((x) => x.anahtar === a)?.etiket || a
      uyarilar.push(`${etiket}: kaynak belirtilmedi — kontrol edin.`)
    }
  }
  try {
    const mukerrer = await eylem.mukerrerKontrol?.(g.ctx, veri)
    if (mukerrer) uyarilar.push(mukerrer)
  } catch { /* mükerrer kontrolü başarısız → öneriyi yutma; onay anında yeniden koşar */ }

  const { data, error } = await g.ctx.supabase
    .from('mali_eylem_onerileri')
    .insert({
      musavir_id: g.ctx.musavirId,
      musteri_id: g.ctx.mukellef?.id ?? null,
      eylem_anahtar: eylem.anahtar,
      veri,
      alan_kaynaklari: kaynaklar,
      eksik_alanlar: [...new Set(eksik)],
      kademe: eylem.kademe,
      durum: 'taslak',
      grup_id: g.grupId || null,
      yuzey: g.yuzey,
      uyarilar,
      mesaj_id: g.mesajId || null,
    })
    .select('id, created_at')
    .single()
  if (error || !data) return null

  const kart = kartAlanlari(eylem)
  return {
    id: String(data.id),
    eylem_anahtar: eylem.anahtar,
    etiket: eylem.etiket,
    kademe: eylem.kademe,
    veri,
    alan_kaynaklari: kaynaklar,
    eksik_alanlar: [...new Set(eksik)],
    uyarilar,
    grup_id: g.grupId || null,
    alanlar: kart.alanlar,
    zorunlu: kart.zorunlu,
    created_at: data.created_at ? String(data.created_at) : undefined,
  }
}
