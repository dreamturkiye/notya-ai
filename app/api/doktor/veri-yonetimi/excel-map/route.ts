/**
 * Veri Yönetimi — Excel/CSV Auto-Mapping
 * POST multipart/form-data with file, or JSON { rows: string[][] }
 * Returns suggested mapping + confidence + preview.
 */
import { NextRequest, NextResponse } from 'next/server'
import { elNotuIstegi } from '@/lib/elNotu/rota'

const NOTYA_ALANLAR = [
  'ad_soyad', 'tc_kimlik', 'telefon', 'eposta', 'dogum_tarihi',
  'cinsiyet', 'adres', 'not', 'tani', 'son_ziyaret'
]

function heuristicMap(headers: string[]): Record<string, { alan: string; guven: number }> {
  const map: Record<string, { alan: string; guven: number }> = {}
  const rules: [RegExp, string, number][] = [
    [/ad|isim|name|soyad/i, 'ad_soyad', 0.95],
    [/tc|kimlik|tckn/i, 'tc_kimlik', 0.98],
    [/tel|telefon|gsm|phone/i, 'telefon', 0.92],
    [/mail|eposta|email/i, 'eposta', 0.9],
    [/doğum|dogum|birth|yaş/i, 'dogum_tarihi', 0.85],
    [/cinsiyet|gender/i, 'cinsiyet', 0.9],
    [/adres|address/i, 'adres', 0.8],
    [/not|anamnez|sikayet|note/i, 'not', 0.75],
    [/tani|diagnoz|diagnosis/i, 'tani', 0.8],
  ]
  for (const h of headers) {
    let best = { alan: 'bilinmiyor', guven: 0.3 }
    for (const [re, alan, g] of rules) {
      if (re.test(h) && g > best.guven) best = { alan, guven: g }
    }
    map[h] = best
  }
  return map
}

export async function POST(req: NextRequest) {
  const o = await elNotuIstegi(req, 'hazirla')
  if ('hata' in o) return o.hata

  const form = await req.formData().catch(() => null)
  let headers: string[] = []
  let preview: string[][] = []

  if (form) {
    const file = form.get('file') as File | null
    if (file) {
      const text = await file.text()
      const lines = text.split(/\r?\n/).filter(Boolean).slice(0, 30)
      if (lines.length) {
        headers = lines[0].split(/[,;\t]/).map(s => s.trim().replace(/^"|"$/g, ''))
        preview = lines.slice(1, 11).map(l => l.split(/[,;\t]/).map(s => s.trim().replace(/^"|"$/g, '')))
      }
    }
  } else {
    const body = await req.json().catch(() => null)
    if (body?.headers) headers = body.headers
    if (body?.rows) preview = body.rows.slice(0, 10)
  }

  if (!headers.length) return NextResponse.json({ error: 'Başlık bulunamadı' }, { status: 400 })

  // Load previous learning if any
  const { data: profil } = await o.supabase
    .from('veri_ogrenme_profili')
    .select('excel_mapping')
    .eq('doctor_id', o.doktorId)
    .maybeSingle()

  const heuristic = heuristicMap(headers)
  const mapping = { ...heuristic }
  if (profil?.excel_mapping) {
    for (const [h, v] of Object.entries(profil.excel_mapping as Record<string, any>)) {
      if (headers.includes(h)) mapping[h] = { ...mapping[h], ...v, guven: Math.max(mapping[h]?.guven || 0, 0.99) }
    }
  }

  return NextResponse.json({
    headers,
    mapping,
    preview,
    ogrenilmis: !!profil?.excel_mapping,
  })
}
