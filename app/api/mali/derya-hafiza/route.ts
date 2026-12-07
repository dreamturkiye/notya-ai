import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { hafizaYukle } from '@/lib/doktor/hafiza'
import { asamaBul, deryaKarsilama } from '@/lib/mali/derya/beyin'

const getSB = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } })

/**
 * Derya's colleague-memory state for the signed-in müşavir — the shared Ayşe hafıza engine, read for
 * the mali console "sizi tanıyorum" panel. Best-effort: returns an empty/early state if memory is
 * unreachable. Strict isolation: keyed on the müşavir's own user id.
 */
export async function GET(req: NextRequest) {
  try {
    const auth = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!auth) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
    const sb = getSB()
    const { data: { user }, error: ae } = await sb.auth.getUser(auth)
    if (ae || !user) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })

    try {
      const h = await hafizaYukle(sb, user.id)
      const seans = h.iliski.seans_sayisi ?? 0
      const asama = h.asama ?? asamaBul(seans)
      const karsilama = deryaKarsilama(h.iliski)
      const asamaEtiket: Record<string, string> = { tanisma: 'Tanışma', alisma: 'Alışma', meslektas: 'Meslektaş', ortak: 'Ortak' }
      return NextResponse.json({
        success: true,
        seans,
        asama,
        asamaEtiket: asamaEtiket[asama] ?? asama,
        meslektasMi: asama === 'meslektas' || asama === 'ortak',
        bildiklerim: h.kesinKayitlar.map((k) => ({ kategori: k.kategori, anahtar: k.anahtar, deger: k.deger })),
        izlediklerim: h.belirsizKayitlar.map((k) => ({ kategori: k.kategori, anahtar: k.anahtar, deger: k.deger })),
        stilProfili: h.stilProfili || null,
        onSoz: karsilama.onSoz,
      })
    } catch {
      return NextResponse.json({ success: true, seans: 0, asama: 'tanisma', asamaEtiket: 'Tanışma', meslektasMi: false, bildiklerim: [], izlediklerim: [], stilProfili: null, onSoz: '' })
    }
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Hata' }, { status: 500 })
  }
}
