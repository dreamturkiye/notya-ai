import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { zRaporuGirdiHazirla, zRaporuDogrula, zRaporuFisTaslagi } from '@/lib/mali/muhasebe/zRaporu'
import { giderGirdiHazirla, giderFisTaslagi } from '@/lib/mali/muhasebe/giderFisi'
import type { OgrenmeKaydi } from '@/lib/mali/muhasebe/hesapKoduOgrenme'
import { formatTRY } from '@/lib/accounting/ledger/money'

const getSB = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } })

/**
 * Generate a draft voucher (fiş/yevmiye taslağı) for ONE already-read document (Z raporu or gider),
 * reusing the trio engines. It drafts and persists — it never posts (posting is gated, MALI-ORKA-01).
 * Strict müşavir/mükellef isolation: the belge is read filtered by musavir_id; the learned history
 * is read filtered by the same müşavir.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!auth) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
    const sb = getSB()
    const { data: { user }, error: ae } = await sb.auth.getUser(auth)
    if (ae || !user) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })

    const { belgeId } = await req.json()
    if (!belgeId) return NextResponse.json({ error: 'belgeId gerekli' }, { status: 400 })

    const { data: belge } = await sb.from('mali_belgeler').select('*').eq('id', belgeId).eq('musavir_id', user.id).maybeSingle()
    if (!belge) return NextResponse.json({ error: 'Belge bulunamadı' }, { status: 404 })

    const analiz = (belge.analiz_json ?? {}) as Record<string, unknown>
    const turu = String(belge.belge_turu || belge.auto_detected_turu || 'diger_belge')
    const guvenSkor = Number(belge.guven_skor) || 0

    let payload: Record<string, unknown>

    if (turu === 'z_raporu') {
      const girdi = zRaporuGirdiHazirla(analiz)
      const dogrulama = zRaporuDogrula(girdi)
      let fis = null
      let fisHata: string | null = null
      if (dogrulama.gecerli) {
        try { fis = fisGoster(zRaporuFisTaslagi(girdi)) } catch (e) { fisHata = e instanceof Error ? e.message : String(e) }
      }
      payload = { tur: 'z_raporu', dogrulama, fis, fisHata, otomatikOnaylanabilir: dogrulama.gecerli && guvenSkor >= 85 }
    } else {
      // gider / fatura / fiş → purchase voucher with the office's learned account.
      const girdi = giderGirdiHazirla(analiz)
      if (!girdi) return NextResponse.json({ error: 'Matrah/KDV okunamadı — taslak üretilemiyor' }, { status: 422 })

      let gecmis: OgrenmeKaydi[] = []
      const { data: ogr } = await sb.from('mali_hesap_kodu_ogrenme').select('firma_adi,hesap_kodu,onay_tarihi').eq('musavir_id', user.id)
      if (Array.isArray(ogr)) gecmis = ogr.map((r) => ({ firmaAdi: r.firma_adi, hesapKodu: r.hesap_kodu, onayTarihi: r.onay_tarihi }))

      const kayitliPlakalar = Array.isArray(analiz.kayitliPlakalar) ? (analiz.kayitliPlakalar as string[]) : []
      const taslak = giderFisTaslagi({ gider: girdi, gecmis, kayitliPlakalar, guvenSkor })
      payload = {
        tur: 'gider',
        hesapKodu: taslak.hesapKodu,
        oneri: taslak.oneri,
        kkeg: taslak.kkeg,
        fis: fisGoster(taslak.fis),
        otomatikOnaylanabilir: taslak.otomatikOnaylanabilir,
        notlar: taslak.notlar,
      }
    }

    // Persist the draft into the document's analiz_json (works regardless of the 227 column migration).
    const yeniAnaliz = { ...analiz, fisTaslagi: payload }
    await sb.from('mali_belgeler').update({ analiz_json: yeniAnaliz }).eq('id', belgeId).eq('musavir_id', user.id)

    return NextResponse.json({ success: true, belgeId, ...payload })
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Hata' }, { status: 500 })
  }
}

type FisLike = { tarih: string; aciklama: string; satirlar: { hesapKodu: string; hesapAdi: string; borcKurus: number; alacakKurus: number; aciklama?: string }[]; borcToplamKurus: number; alacakToplamKurus: number; dengeli: boolean }

/** Add display strings (TRY) to a voucher for the console, keeping the integer-kuruş source. */
function fisGoster(fis: FisLike) {
  return {
    ...fis,
    satirlar: fis.satirlar.map((s) => ({ ...s, borc: formatTRY(s.borcKurus), alacak: formatTRY(s.alacakKurus) })),
    borcToplam: formatTRY(fis.borcToplamKurus),
    alacakToplam: formatTRY(fis.alacakToplamKurus),
  }
}
