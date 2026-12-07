import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { ekstreOku, EkstreTanInmadi } from '@/lib/mali/muhasebe/ekstre'
import { mutabakatRaporu, type EslesmeAday } from '@/lib/mali/muhasebe/bankaEslesme'
import { bankaTani, posTakasPenceresi } from '@/lib/mali/muhasebe/bankaProfilleri'
import { formatTRY, roundKurus } from '@/lib/accounting/ledger/money'

const getSB = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } })

/**
 * Line-level bank/POS reconciliation: parse an uploaded ekstre (MT940/Excel/CSV), classify every
 * line, and match it against the period's documents (Z raporu / fatura / fiş) read from
 * normalized_transactions — all scoped to the signed-in müşavir (+ an optional mükellef). Returns
 * the mutabakat report with differences flagged and the "mükellefe sor" list. Reads only; nothing
 * is posted.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!auth) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
    const sb = getSB()
    const { data: { user }, error: ae } = await sb.auth.getUser(auth)
    if (ae || !user) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })

    const form = await req.formData()
    const file = form.get('file') as File | null
    const donem = (form.get('donem') as string) || ''
    const musteriId = (form.get('musteriId') as string) || null
    if (!file) return NextResponse.json({ error: 'Ekstre dosyası gerekli' }, { status: 400 })

    const buf = Buffer.from(await file.arrayBuffer())
    let parse
    try {
      parse = ekstreOku(buf, file.name)
    } catch (e) {
      if (e instanceof EkstreTanInmadi) return NextResponse.json({ error: e.message }, { status: 422 })
      throw e
    }

    // Candidate documents for the period, scoped to the müşavir (+ mükellef).
    let q = sb.from('normalized_transactions').select('id,tarih,tutar,belge_turu,islem_turu').eq('musavir_id', user.id)
    if (donem) q = q.eq('donem', donem)
    if (musteriId) q = (q as unknown as { eq: (k: string, v: string) => typeof q }).eq('musteri_id', musteriId)
    const { data: txns } = await q

    const adaylar: EslesmeAday[] = (txns ?? []).map((t) => {
      const tur: EslesmeAday['tur'] = t.belge_turu === 'z_raporu' ? 'z_raporu' : t.belge_turu === 'banka' ? 'fatura' : 'fatura'
      const yon: EslesmeAday['yon'] = t.belge_turu === 'z_raporu' || t.islem_turu === 'gelir' ? 'giris' : 'cikis'
      return { id: String(t.id), tarih: String(t.tarih ?? ''), tutarKurus: roundKurus(Number(t.tutar) * 100), tur, yon }
    }).filter((a) => a.tarih && Number.isFinite(a.tutarKurus) && a.tutarKurus > 0)

    // Identify the source bank (from the file name + the first lines' narratives) and tune the
    // POS settlement window accordingly.
    const taniMetni = file.name + ' ' + parse.satirlar.slice(0, 8).map((s) => s.aciklama).join(' ')
    const profil = bankaTani(taniMetni)
    const gunTolerans = posTakasPenceresi(profil)

    const rapor = mutabakatRaporu(parse.satirlar, adaylar, { gunTolerans })

    // Persisted line store (best-effort; table from migration 228 — works once applied, idempotent on lineKey).
    try {
      const rows = parse.satirlar.map((s) => ({
        musavir_id: user.id, musteri_id: musteriId, donem, banka: profil.kod,
        line_key: s.lineKey, tarih: s.tarih, aciklama: s.aciklama, tutar_kurus: s.tutarKurus,
        bakiye_kurus: s.bakiyeKurus, referans: s.referans, dosya_ozeti: parse.dosyaOzeti,
      }))
      if (rows.length) await sb.from('mali_ekstre_satirlari').upsert(rows, { onConflict: 'musavir_id,line_key', ignoreDuplicates: true })
    } catch { /* table not yet applied → skip persistence, matching still returned */ }

    // Display strings for the console (red "fark" lines).
    const satirlar = rapor.satirlar.map((s) => ({
      tarih: s.satir.tarih,
      aciklama: s.satir.aciklama,
      tutar: formatTRY(s.satir.tutarKurus),
      kategori: s.siniflama.kategori,
      durum: s.durum,
      aday: s.aday,
      fark: s.fark,
      mukellefeSor: s.mukellefeSor,
    }))

    return NextResponse.json({
      success: true,
      dosya: file.name,
      banka: profil.ad,
      bankaKodu: profil.kod,
      dosyaOzeti: parse.dosyaOzeti,
      uyarilar: parse.uyarilar,
      atlananSatir: parse.atlananSatir,
      ozet: { ...rapor.ozet, girisToplam: formatTRY(rapor.ozet.girisToplamKurus), cikisToplam: formatTRY(rapor.ozet.cikisToplamKurus) },
      mesaj: rapor.mesaj,
      satirlar,
    })
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Hata' }, { status: 500 })
  }
}
