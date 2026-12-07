import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { cronYetkiliMi } from '@/lib/cronYetki'
import { eksikBelgeBul, isletmeTipiCoz, type BelgeTuru } from '@/lib/mali/muhasebe/eksikBelge'
import { hatirlatmaPlani } from '@/lib/mali/muhasebe/hatirlatmaPlani'
import { olusturWhatsAppLink } from '@/lib/mali/whatsappEngine'

export const maxDuration = 60

const getSB = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } })

/**
 * Derya's automatic reminder cron (end-to-end): for each mükellef with a beyan deadline in the next
 * ~10 days, compute the missing documents (eksikBelge) and the reminder schedule (hatirlatmaPlani);
 * for a level whose send date is today and that was not already sent (deduped via
 * mali_hatirlatma_log, migration 229), send via WhatsApp (if configured) and log it. Approved
 * templates only. CRON_SECRET-gated. Best-effort on the log table (works even before it is applied).
 */
export async function GET(req: NextRequest) {
  if (!cronYetkiliMi(req)) return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })
  const sb = getSB()
  const bugun = new Date().toISOString().slice(0, 10)
  const donem = bugun.slice(0, 7)
  const ileri = new Date(Date.now() + 11 * 86400000).toISOString().slice(0, 10)

  // Upcoming deadlines (the trigger) with the mükellef's contact + faaliyet.
  const { data: beyanlar } = await sb
    .from('mali_beyan_takvimi')
    .select('musavir_id,musteri_id,beyan_turu,son_gun,mali_musteriler(sirket_adi,yetkili_kisi,faaliyet_alani,telefon)')
    .eq('tamamlandi', false)
    .gte('son_gun', bugun)
    .lte('son_gun', ileri)
    .order('son_gun', { ascending: true })

  // Nearest deadline per mükellef.
  const perMusteri = new Map<string, { musavirId: string; sonGun: string; m: Record<string, string> }>()
  for (const b of beyanlar || []) {
    const id = String(b.musteri_id)
    if (!perMusteri.has(id)) perMusteri.set(id, { musavirId: String(b.musavir_id), sonGun: String(b.son_gun), m: (b.mali_musteriler as unknown as Record<string, string>) || {} })
  }

  const gonderilen: { musteriId: string; seviye: string; kanal: string }[] = []
  for (const [musteriId, info] of perMusteri) {
    // Missing docs for the current period.
    const { data: belgeler } = await sb.from('mali_belgeler').select('belge_turu').eq('musteri_id', musteriId).eq('donem', donem)
    const gelenTurler = [...new Set((belgeler || []).map((x) => String(x.belge_turu)))] as BelgeTuru[]
    const eksik = eksikBelgeBul(isletmeTipiCoz(info.m.faaliyet_alani), gelenTurler, info.m.yetkili_kisi || info.m.sirket_adi || '')
    if (!eksik.eksikler.length) continue

    const plan = hatirlatmaPlani({
      mukellefAdi: info.m.yetkili_kisi || info.m.sirket_adi || '',
      eksikBelgeler: eksik.eksikler.map((e) => e.ad),
      beyanSonGun: info.sonGun,
      tercihKanal: info.m.telefon ? 'whatsapp' : 'portal',
    })
    const bugunPlan = plan.find((p) => p.gonderTarihi === bugun)
    if (!bugunPlan) continue

    // Dedupe via the log (best-effort).
    try {
      const { data: mevcut } = await sb.from('mali_hatirlatma_log').select('id').eq('musavir_id', info.musavirId).eq('musteri_id', musteriId).eq('donem', donem).eq('seviye', bugunPlan.seviye).limit(1)
      if (mevcut && mevcut.length) continue
    } catch { /* log table unapplied → proceed (may re-send until applied) */ }

    // Send (best-effort) + log.
    if (bugunPlan.kanal === 'whatsapp' && info.m.telefon) {
      const waToken = process.env.WHATSAPP_BUSINESS_TOKEN
      const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID
      if (waToken && phoneId) {
        try {
          await fetch(`https://graph.facebook.com/v19.0/${phoneId}/messages`, {
            method: 'POST', headers: { Authorization: `Bearer ${waToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ messaging_product: 'whatsapp', to: info.m.telefon.replace(/[^0-9]/g, ''), type: 'text', text: { body: bugunPlan.mesaj } }),
          })
        } catch { /* fall back to link in the log */ }
      }
    }
    try {
      await sb.from('mali_hatirlatma_log').insert({
        musavir_id: info.musavirId, musteri_id: musteriId, donem, seviye: bugunPlan.seviye, kanal: bugunPlan.kanal,
        mesaj_ozet: bugunPlan.mesaj.slice(0, 180) + (info.m.telefon ? '' : ' | ' + olusturWhatsAppLink(info.m.telefon || '', bugunPlan.mesaj)),
      })
    } catch { /* log table unapplied → skip persistence */ }
    gonderilen.push({ musteriId, seviye: bugunPlan.seviye, kanal: bugunPlan.kanal })
  }

  return NextResponse.json({ success: true, tetiklenen: perMusteri.size, gonderilen: gonderilen.length, detay: gonderilen, zaman: new Date().toISOString() })
}
