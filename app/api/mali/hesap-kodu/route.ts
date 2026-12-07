import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { hesapKoduOner, type OgrenmeKaydi } from '@/lib/mali/muhasebe/hesapKoduOgrenme'
// MALI-BETA-FEEDBACK-01: aynı mükellef için hesap kodu düzeltildiğinde ucuz pasif sinyal (dedup'lu).
import { hesapKoduDuzeltmeYakala } from '@/lib/mali/feedback/pasifSinyal'

const getSB = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } })

async function authUser(req: NextRequest, sb: ReturnType<typeof getSB>) {
  const auth = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!auth) return null
  const { data: { user } } = await sb.auth.getUser(auth)
  return user
}

/** GET ?firma=... → learned expense-account suggestion from this müşavir's approved history. */
export async function GET(req: NextRequest) {
  const sb = getSB()
  const user = await authUser(req, sb)
  if (!user) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
  const firma = new URL(req.url).searchParams.get('firma')
  const { data } = await sb.from('mali_hesap_kodu_ogrenme').select('firma_adi,hesap_kodu,onay_tarihi').eq('musavir_id', user.id)
  const gecmis: OgrenmeKaydi[] = Array.isArray(data) ? data.map((r) => ({ firmaAdi: r.firma_adi, hesapKodu: r.hesap_kodu, onayTarihi: r.onay_tarihi })) : []
  return NextResponse.json({ success: true, oneri: hesapKoduOner(firma, gecmis), ornekSayisi: gecmis.length })
}

/** POST { firmaAdi, hesapKodu, musteriId?, belgeId? } → record a müşavir approval (teaches Derya). */
export async function POST(req: NextRequest) {
  const sb = getSB()
  const user = await authUser(req, sb)
  if (!user) return NextResponse.json({ error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' }, { status: 401 })
  const { firmaAdi, hesapKodu, musteriId, belgeId } = await req.json()
  if (!hesapKodu) return NextResponse.json({ error: 'hesapKodu gerekli' }, { status: 400 })

  // MALI-BETA-FEEDBACK-01: bu onay aynı mükellef için ÖNCEKİ (farklı) bir kodu düzeltiyorsa pasif sinyal
  // yaz. Yeni satır eklenmeden ÖNCE çalışır (geçmişle karşılaştırır). Non-blocking/best-effort; mükellef
  // adı asla düz saklanmaz (dedup için hash). Öğrenme kapalı olsa da düzeltme davranışı sinyaldir.
  await hesapKoduDuzeltmeYakala(sb, { musavirId: user.id, musteriId: musteriId || null, firmaAdi: firmaAdi || null, yeniKod: String(hesapKodu), ekran: 'hesap-kodu' })
  // MALI-AYARLAR-PARITE-01: Derya öğrenmesi Ayarlar'dan kapatıldıysa yeni kural ÖĞRENİLMEZ (sessizce
  // kaydedilmiş gibi yapılmaz — honest). Varsayılan açık; yalnız açıkça false ise atlanır.
  const { data: ayar } = await sb.from('mali_musavir_ayarlari').select('asistan').eq('musavir_id', user.id).maybeSingle()
  if (((ayar?.asistan as Record<string, unknown>) ?? {}).ogrenme_acik === false) {
    return NextResponse.json({ success: true, uygulandi: false, not: 'Derya öğrenmesi Ayarlar’dan kapalı — bu onay öğrenilmedi.' }, { status: 200 })
  }
  const { error } = await sb.from('mali_hesap_kodu_ogrenme').insert({
    musavir_id: user.id,
    musteri_id: musteriId || null,
    firma_adi: firmaAdi || null,
    hesap_kodu: String(hesapKodu),
    belge_id: belgeId || null,
  })
  if (error) {
    // 227 migration not applied yet → honest "bağlantı bekliyor", never a silent success.
    return NextResponse.json({ success: false, uygulandi: false, not: 'Öğrenme tablosu (migration 227) henüz uygulanmadı — onay kaydedilemedi.' }, { status: 200 })
  }
  return NextResponse.json({ success: true, uygulandi: true })
}
