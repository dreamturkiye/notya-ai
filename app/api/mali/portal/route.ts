import { NextRequest, NextResponse } from 'next/server'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { verifyToken, hashPortalToken } from '@/lib/mali/musteriPortalEngine'
import { erisimTokenGecerli, ERISIM_COOKIE } from '@/lib/mali/portalErisim'
import { eksikBelgeBul, isletmeTipiCoz, type BelgeTuru } from '@/lib/mali/muhasebe/eksikBelge'
import { detectAndExtract } from '@/lib/ingestion/pipeline'
import { belgeOcrMetni } from '@/lib/mali/ocr/maliOcr'

const getSupabase = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } })

/** Resolve the portal token → an active token row (+ expiry check). Shared by GET and POST. */
async function tokenCoz(sb: SupabaseClient, token: string) {
  const payload = verifyToken(token)
  if (!payload) return { hata: 'Geçersiz veya süresi dolmuş link', kod: 401 as const }
  const { data: pt } = await sb.from('mali_portal_tokens').select('*').eq('token_hash', hashPortalToken(token)).eq('is_active', true).single()
  if (!pt) return { hata: 'Geçersiz veya iptal edilmiş link', kod: 404 as const }
  if (pt.expires_at && new Date(pt.expires_at) < new Date()) return { hata: 'Bu linkin süresi dolmuş. Mali müşavirinizden yeni link isteyin.', kod: 410 as const }
  return { pt }
}

export async function GET(req: NextRequest) {
  try {
    const token = req.nextUrl.searchParams.get('token')
    if (!token) return NextResponse.json({ error: 'Token gerekli' }, { status: 400 })

    const payload = verifyToken(token)
    if (!payload) return NextResponse.json({ error: 'Geçersiz veya süresi dolmuş link' }, { status: 401 })

    const sb = getSupabase()
    // portal-admin only persists the hash, never the plain token.
    const { data: pt, error: te } = await sb
      .from('mali_portal_tokens')
      .select('*')
      .eq('token_hash', hashPortalToken(token))
      .eq('is_active', true)
      .single()
    if (te || !pt) return NextResponse.json({ error: 'Geçersiz veya iptal edilmiş link' }, { status: 404 })

    if (pt.expires_at && new Date(pt.expires_at) < new Date()) {
      return NextResponse.json({ error: 'Bu linkin süresi dolmuş. Mali müşavirinizden yeni link isteyin.' }, { status: 410 })
    }

    // MALI-PORTAL-OTP-01 — KVKK access gate: no identifying client data is served until the SECOND
    // factor (e-mail OTP or müşavir PIN) has been verified for THIS link. The access cookie is bound to
    // the portal token's jti + müşteri, so it cannot be replayed for another client.
    const erisimCerez = req.cookies.get(ERISIM_COOKIE)?.value
    if (!erisimTokenGecerli(erisimCerez, pt.musteri_id, payload.jti)) {
      return NextResponse.json({ error: 'Erişim doğrulaması gerekli', code: 'erisim_gerekli' }, { status: 401 })
    }

    const { data: musteriRow } = await sb
      .from('mali_musteriler')
      .select('sirket_adi,yetkili_kisi,faaliyet_alani,sirket_turu,email,telefon,musavir_id')
      .eq('id', pt.musteri_id)
      .single()
    if (!musteriRow) return NextResponse.json({ error: 'Müşteri bulunamadı' }, { status: 404 })
    // Never expose the owning müşavir's id to the public portal; split it out.
    const { musavir_id: ownerMusavirId, ...musteri } = musteriRow

    // MALI-PORTAL-BURO-01 (2026-12-07) — the portal brand is the OWNING müşavir's büro, resolved
    // strictly from this token's müşteri → musavir_id → that müşavir's OWN profil settings. It is
    // never read from a global/app default or an env var, so no other product's name (e.g. a sibling
    // SaaS) and no other müşavir's name can ever leak here. Falls back to the neutral mali label.
    let buro = { ad: 'Mali Müşavirlik', unvan: '', lisans: '' }
    if (ownerMusavirId) {
      const { data: ayar } = await sb
        .from('mali_musavir_ayarlari')
        .select('profil')
        .eq('musavir_id', ownerMusavirId)
        .maybeSingle()
      const profil = (ayar?.profil ?? {}) as Record<string, unknown>
      const buroAdi = String(profil.buro_adi ?? '').trim()
      const unvan = String(profil.unvan ?? '').trim()
      buro = {
        ad: buroAdi || unvan || 'Mali Müşavirlik',
        unvan,
        lisans: String(profil.lisans_tipi ?? '').trim(),
      }
    }

    const { data: beyanlar } = await sb
      .from('mali_beyan_takvimi')
      .select('id,beyan_turu,son_gun,tamamlandi,aciklama,kanun_dayanagi')
      .eq('musteri_id', pt.musteri_id)
      .order('son_gun', { ascending: true })

    // Missing-document detection for the current period (what the mükellef still needs to upload).
    const donem = new Date().toISOString().slice(0, 7)
    const { data: belgeler } = await sb.from('mali_belgeler').select('belge_turu').eq('musteri_id', pt.musteri_id).eq('donem', donem)
    const gelenTurler = [...new Set((belgeler || []).map((b) => String(b.belge_turu)))] as BelgeTuru[]
    const eksik = eksikBelgeBul(isletmeTipiCoz(musteri.faaliyet_alani), gelenTurler, musteri.yetkili_kisi || musteri.sirket_adi)

    await sb
      .from('mali_portal_tokens')
      .update({ last_accessed: new Date().toISOString(), access_count: (pt.access_count || 0) + 1 })
      .eq('id', pt.id)

    return NextResponse.json({ success: true, data: { musteri, buro, beyanlar: beyanlar || [], eksikBelgeler: eksik.eksikler, donem } })
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Hata' }, { status: 500 })
  }
}

/**
 * Token-scoped document upload from the müşteri portal — NO app, NO login. The mükellef uploads a
 * fiş / Z raporu / fatura via their secure link; it runs the same OCR + extraction pipeline and is
 * stored under the owning müşavir (resolved from the token — strict isolation). kanal = 'portal'.
 */
export async function POST(req: NextRequest) {
  try {
    const sb = getSupabase()
    const form = await req.formData()
    const token = (form.get('token') as string) || ''
    if (!token) return NextResponse.json({ error: 'Token gerekli' }, { status: 400 })
    const t = await tokenCoz(sb, token)
    if (t.hata) return NextResponse.json({ error: t.hata }, { status: t.kod })
    const pt = t.pt!

    // KVKK access gate also guards uploads: a valid second-factor session for THIS link is required.
    const uploadPayload = verifyToken(token)
    const erisimCerez = req.cookies.get(ERISIM_COOKIE)?.value
    if (!uploadPayload || !erisimTokenGecerli(erisimCerez, pt.musteri_id, uploadPayload.jti)) {
      return NextResponse.json({ error: 'Erişim doğrulaması gerekli', code: 'erisim_gerekli' }, { status: 401 })
    }

    const { data: musteri } = await sb.from('mali_musteriler').select('musavir_id,faaliyet_alani').eq('id', pt.musteri_id).single()
    if (!musteri?.musavir_id) return NextResponse.json({ error: 'Müşteri bulunamadı' }, { status: 404 })

    const files = form.getAll('files') as File[]
    if (!files.length) return NextResponse.json({ error: 'Dosya gerekli' }, { status: 400 })
    const donem = (form.get('donem') as string) || new Date().toISOString().slice(0, 7)

    const results = []
    for (const file of files.slice(0, 5)) {
      const bytes = await file.arrayBuffer()
      const b64 = Buffer.from(bytes).toString('base64')
      const mime = file.type || 'application/octet-stream'
      const fname = musteri.musavir_id + '/' + donem + '/portal_' + Date.now() + '_' + file.name
      const { error: upErr } = await sb.storage.from('mali-belgeler').upload(fname, bytes, { contentType: mime })

      let ocrMetin: string | undefined
      if (mime.startsWith('image/') || mime === 'application/pdf') {
        try { const o = await belgeOcrMetni(b64, mime); ocrMetin = o?.metin ?? undefined } catch { ocrMetin = undefined }
      }
      let detectedTuru = 'diger_belge'
      let analiz: Record<string, unknown> = {}
      try {
        const r = await detectAndExtract(b64, mime, file.name, '', musteri.faaliyet_alani || '', donem, 'Portal yüklemesi', ocrMetin)
        detectedTuru = r.detectedTuru; analiz = r.data
      } catch (e) { analiz = { ozet: 'Analiz yapılamadı: ' + String(e), guvenSkor: 0, uyarilar: [String(e)] } }

      const { data: belge } = await sb.from('mali_belgeler').insert({
        musavir_id: musteri.musavir_id, musteri_id: pt.musteri_id, belge_turu: detectedTuru, auto_detected_turu: detectedTuru,
        isletme_tipi: musteri.faaliyet_alani || '', donem, dosya_adi: file.name, storage_path: upErr ? null : fname,
        kanal: 'portal', analiz_json: analiz, tarih: analiz.tarih || null, toplam_tutar: analiz.toplamTutar || null,
        kdv_tutari: analiz.kdvTutari || null, firma_adi: String(analiz.firmaAdi || ''), belge_no: String(analiz.belgeNo || ''),
        islem_turu: String(analiz.islemTuru || 'diger'), guven_skor: Number(analiz.guvenSkor) || 0, ozet: String(analiz.ozet || ''),
        inceleme_bekliyor: (Number(analiz.guvenSkor) || 0) < 70,
      }).select('id').single()
      results.push({ dosya: file.name, detectedTuru, id: belge?.id })
    }
    return NextResponse.json({ success: true, message: results.length + ' belge yüklendi, müşaviriniz bilgilendirildi.', results })
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Hata' }, { status: 500 })
  }
}
