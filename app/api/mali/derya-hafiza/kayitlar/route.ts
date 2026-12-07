/**
 * MALI-AYARLAR-PARITE-01 — Derya'nın öğrendiklerinin yönetimi (Ayarlar › Derya öğrenme & hafıza).
 *
 * Doktor tarafının "Ayşe'nin hafızası" ucunun (app/api/doktor/hafiza) mali karşılığı. Derya'nın beyni
 * = Ayşe'nin beyni olduğu için (lib/mali/derya/beyin.ts) burada da PAYLAŞILAN hafıza motoru kullanılır
 * (lib/doktor/hafiza), yalnız kapsam müşavirin kendi kullanıcı kimliğidir (doktor_hafiza/doktor_iliski
 * satırları `doctor_id = müşavir user id`). Ek olarak mali'nin gerçek öğrenme deposu olan
 * `mali_hesap_kodu_ogrenme` (firma → hesap kodu) özetlenir ve sıfırlanabilir.
 *
 * GET  → { kayitlar, asama, asamaEtiket, meslektasMi, seans, hesapOgrenmeSayisi, ogrenmeAcik }
 * POST → { unut } | { sifirla: 'hafiza' | 'hesap' } | { ogrenme_acik: boolean }
 *
 * Ses/sesli yüzeyle İLGİSİ YOK (SES-OMURGA-V2 kilidi): bu yalnız yazılı hafıza/öğrenme katmanıdır.
 * Türkiye only.
 */
import { NextRequest, NextResponse } from 'next/server'
import { servisSupabase, maliMusavir } from '@/lib/mali/musteri-dosyasi/sunucu'
import { hafizaYukleTum, hafizaUnut, asamaBul, anahtarSlug } from '@/lib/doktor/hafiza'
import { kuralKapat } from '@/lib/doktor/ogrenme/kuralKaydet'

export const dynamic = 'force-dynamic'

const ASAMA_ETIKET: Record<string, string> = { tanisma: 'Tanışma', alisma: 'Alışma', meslektas: 'Meslektaş', ortak: 'Ortak' }

async function ogrenmeAcikMi(sb: ReturnType<typeof servisSupabase>, musavirId: string): Promise<boolean> {
  const { data } = await sb.from('mali_musavir_ayarlari').select('asistan').eq('musavir_id', musavirId).maybeSingle()
  const asistan = (data?.asistan as Record<string, unknown>) ?? {}
  // Varsayılan AÇIK: yalnız müşavir açıkça kapattıysa false.
  return asistan.ogrenme_acik !== false
}

export async function GET(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })

  const guvenli = async <T>(p: () => Promise<T>, yedek: T): Promise<T> => { try { return await p() } catch { return yedek } }

  try {
    const [kayitlar, seans, hesapOgrenmeSayisi, ogrenmeAcik] = await Promise.all([
      guvenli(() => hafizaYukleTum(sb, musavirId), [] as Awaited<ReturnType<typeof hafizaYukleTum>>),
      guvenli(async () => {
        const { data } = await sb.from('doktor_iliski').select('seans_sayisi').eq('doctor_id', musavirId).maybeSingle()
        return (data?.seans_sayisi as number) ?? 0
      }, 0),
      guvenli(async () => {
        const { count } = await sb.from('mali_hesap_kodu_ogrenme').select('id', { count: 'exact', head: true }).eq('musavir_id', musavirId)
        return typeof count === 'number' ? count : 0
      }, 0),
      guvenli(() => ogrenmeAcikMi(sb, musavirId), true),
    ])
    const asama = asamaBul(seans)
    return NextResponse.json({
      kayitlar,
      seans,
      asama,
      asamaEtiket: ASAMA_ETIKET[asama] ?? asama,
      meslektasMi: asama === 'meslektas' || asama === 'ortak',
      hesapOgrenmeSayisi,
      ogrenmeAcik,
    })
  } catch {
    return NextResponse.json({ kayitlar: [], seans: 0, asama: 'tanisma', asamaEtiket: 'Tanışma', meslektasMi: false, hesapOgrenmeSayisi: 0, ogrenmeAcik: true })
  }
}

export async function POST(req: NextRequest) {
  const sb = servisSupabase()
  const musavirId = await maliMusavir(req, sb)
  if (!musavirId) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })

  const body = await req.json().catch(() => ({})) as { unut?: string; kapat?: string; sifirla?: string; ogrenme_acik?: boolean }

  try {
    // Öğrenmeyi aç/kapat — asistan bölümüne yazılır (gerçek: mali hesap-kodu öğrenmesi bunu okur).
    if (typeof body.ogrenme_acik === 'boolean') {
      const { data: mevcut } = await sb.from('mali_musavir_ayarlari').select('*').eq('musavir_id', musavirId).maybeSingle()
      const asistan = { ...((mevcut?.asistan as Record<string, unknown>) ?? {}), ogrenme_acik: body.ogrenme_acik }
      const { error } = await sb.from('mali_musavir_ayarlari').upsert({
        musavir_id: musavirId,
        profil: mevcut?.profil ?? {},
        asistan,
        bildirim: mevcut?.bildirim ?? {},
        kvkk: mevcut?.kvkk ?? {},
        updated_at: new Date().toISOString(),
      }, { onConflict: 'musavir_id' })
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json({ ok: true, ogrenmeAcik: body.ogrenme_acik })
    }

    // Tek bir kuralı unut (kapat + unut) — paylaşılan hafıza motoru, müşavir kapsamında.
    if (body.unut || body.kapat) {
      const slug = anahtarSlug(body.unut || body.kapat || '')
      await kuralKapat(sb, musavirId, slug)
      await hafizaUnut(sb, musavirId, body.unut || body.kapat || '')
      return NextResponse.json({ ok: true, unutuldu: body.unut || body.kapat })
    }

    // Toplu sıfırlama.
    if (body.sifirla === 'hafiza') {
      await sb.from('doktor_hafiza').update({ durum: 'kapali', aktif: false, kesin: false, updated_at: new Date().toISOString() }).eq('doctor_id', musavirId)
      return NextResponse.json({ ok: true, sifirlandi: 'hafiza' })
    }
    if (body.sifirla === 'hesap') {
      await sb.from('mali_hesap_kodu_ogrenme').delete().eq('musavir_id', musavirId)
      return NextResponse.json({ ok: true, sifirlandi: 'hesap' })
    }

    return NextResponse.json({ error: 'Geçersiz istek.' }, { status: 400 })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'İşlem yapılamadı.' }, { status: 500 })
  }
}
