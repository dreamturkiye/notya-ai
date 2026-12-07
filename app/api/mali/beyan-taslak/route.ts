import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { kdvBeyanTaslagiUret, muhtasarTaslagiUret, type BeyanKaynakIslem } from '@/lib/mali/muhasebe/beyanTaslak'

const getSB = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } })

/**
 * Build KDV + Muhtasar beyanname DRAFTS from a mükellef's period transactions (scoped to the
 * müşavir). Reviewed + GİB-format-checked here; submission/push to GİB is the external last-mile
 * (MALI-ENTEGRATOR-01, "bağlantı bekliyor"). Reads only.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!auth) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
    const sb = getSB()
    const { data: { user }, error: ae } = await sb.auth.getUser(auth)
    if (ae || !user) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })

    const { donem, musteriId, vergiNo } = await req.json()
    if (!donem) return NextResponse.json({ error: 'donem gerekli' }, { status: 400 })
    if (!musteriId) return NextResponse.json({ error: 'musteriId gerekli' }, { status: 400 })

    // Resolve the mükellef (and its VKN) under the müşavir's scope.
    const { data: musteri } = await sb.from('mali_musteriler').select('id,sirket_adi,vergi_no').eq('id', musteriId).eq('musavir_id', user.id).maybeSingle()
    if (!musteri) return NextResponse.json({ error: 'Mükellef bulunamadı' }, { status: 404 })
    const vkn = vergiNo || (musteri as { vergi_no?: string }).vergi_no || ''

    const { data: txns } = await sb.from('normalized_transactions')
      .select('belge_turu,islem_turu,tutar,kdv_tutari,kdv_orani,kdv_haric')
      .eq('musavir_id', user.id).eq('donem', donem).eq('musteri_id', musteriId)

    const islemler: BeyanKaynakIslem[] = (txns ?? []).map((t) => {
      const gelir = t.belge_turu === 'z_raporu' || t.islem_turu === 'gelir'
      const kdvHaric = Number(t.kdv_haric ?? (Number(t.tutar) - Number(t.kdv_tutari || 0))) || 0
      return {
        yon: (gelir ? 'gelir' : 'gider') as 'gelir' | 'gider',
        kdvHaric,
        kdvTutari: Number(t.kdv_tutari) || 0,
        kdvOrani: Number(t.kdv_orani) || 0,
      }
    }).filter((i) => i.kdvHaric > 0 || i.kdvTutari > 0)

    const kdv = kdvBeyanTaslagiUret(vkn, donem, islemler)
    const muhtasar = muhtasarTaslagiUret(vkn, donem, islemler)

    return NextResponse.json({
      success: true,
      donem,
      mukellef: (musteri as { sirket_adi?: string }).sirket_adi,
      vergiNoVar: !!vkn,
      islemSayisi: islemler.length,
      kdv,
      muhtasar,
      not: 'Taslaktır. GİB gönderimi müşavir onayıyla ve entegratör bağlantısı kurulduğunda yapılır (MALI-ENTEGRATOR-01).',
    })
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Hata' }, { status: 500 })
  }
}
