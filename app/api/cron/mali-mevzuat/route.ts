import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { cronYetkiliMi } from '@/lib/cronYetki'
import { MEVZUAT_KAYNAKLARI, mevzuatHtmlCoz, degisiklikBul, mevzuatUyariMetni, type MevzuatKayit } from '@/lib/mali/muhasebe/mevzuatTakip'

export const maxDuration = 60

const getSB = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } })

/**
 * Proactive mevzuat watch over PUBLIC official sources (Resmî Gazete / GİB / SGK / TÜRMOB). Public
 * HTTP, not a paid dep. Fetches each source, extracts items, diffs against the stored snapshot
 * (`mali_mevzuat_kayit`, migration 229 — best-effort), records new items and returns a Derya alert.
 * MASAK portal FILING stays the external last-mile (manual on MASAK's portal).
 */
export async function GET(req: NextRequest) {
  if (!cronYetkiliMi(req)) return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })
  const sb = getSB()
  const sonuc: { kaynak: string; yeni: number; hata?: string }[] = []
  const tumYeni: { kaynakKod: string; yeni: MevzuatKayit[] }[] = []

  for (const k of MEVZUAT_KAYNAKLARI) {
    try {
      const res = await fetch(k.url, { headers: { 'User-Agent': 'Mozilla/5.0 (NotyaMali mevzuat watch)' }, signal: AbortSignal.timeout(8000) })
      const html = await res.text()
      const items = mevzuatHtmlCoz(html, k.url)

      // Previous snapshot (best-effort; table may be unapplied).
      let onceki: MevzuatKayit[] = []
      try {
        const { data } = await sb.from('mali_mevzuat_kayit').select('item_id,baslik,tarih,url').eq('kaynak_kod', k.kod)
        if (Array.isArray(data)) onceki = data.map((r) => ({ id: r.item_id, baslik: r.baslik, tarih: r.tarih, url: r.url }))
      } catch { /* unapplied → treat as empty */ }

      const d = degisiklikBul(k.kod, onceki, items)
      if (d.yeni.length) {
        tumYeni.push(d)
        try {
          await sb.from('mali_mevzuat_kayit').upsert(
            d.yeni.map((y) => ({ kaynak_kod: k.kod, item_id: y.id, baslik: y.baslik, tarih: y.tarih, url: y.url })),
            { onConflict: 'kaynak_kod,item_id', ignoreDuplicates: true },
          )
        } catch { /* unapplied → skip persistence */ }
      }
      sonuc.push({ kaynak: k.kod, yeni: d.yeni.length })
    } catch (e) {
      sonuc.push({ kaynak: k.kod, yeni: 0, hata: e instanceof Error ? e.message : String(e) })
    }
  }

  return NextResponse.json({ success: true, kontrol: sonuc, uyari: mevzuatUyariMetni(tumYeni), zaman: new Date().toISOString() })
}
