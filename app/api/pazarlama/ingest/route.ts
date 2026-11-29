/**
 * PAZARLAMA-AJAN-01 — Ingest: JSON rows or .xlsx/.csv upload. Founder or cron.
 */
import { NextRequest } from 'next/server'
import { ingestCalistir } from '@/lib/pazarlama/ajanlar'
import { ajanKapisi, json } from '../_ortak'

export const dynamic = 'force-dynamic'

function xlsxSatirlari(buf: Buffer): unknown[] {
  // Lazy require so tests that don't ingest spreadsheets never load xlsx.
  const xlsx = require('xlsx') as typeof import('xlsx')
  const wb = xlsx.read(buf, { type: 'buffer' })
  const sayfa = wb.Sheets[wb.SheetNames[0]]
  return xlsx.utils.sheet_to_json(sayfa, { defval: '' }) as unknown[]
}

export async function POST(req: NextRequest) {
  const k = await ajanKapisi(req)
  if (!k.ok) return k.yanit
  const ct = req.headers.get('content-type') || ''
  let satirlar: unknown[] = []
  let kaynak = 'json'
  try {
    if (ct.includes('application/json')) {
      const govde = await req.json() as { satirlar?: unknown[]; rows?: unknown[] }
      satirlar = Array.isArray(govde.satirlar) ? govde.satirlar : Array.isArray(govde.rows) ? govde.rows : []
    } else if (ct.includes('multipart/form-data')) {
      const form = await req.formData()
      const dosya = form.get('dosya') || form.get('file')
      if (dosya && typeof dosya === 'object' && 'arrayBuffer' in dosya) {
        kaynak = String((dosya as File).name || 'yukle')
        const buf = Buffer.from(await (dosya as File).arrayBuffer())
        satirlar = xlsxSatirlari(buf)
      }
    } else {
      const metin = await req.text()
      if (metin.trim().startsWith('[')) satirlar = JSON.parse(metin) as unknown[]
    }
  } catch {
    return json({ hata: 'govde' }, 400)
  }
  if (!Array.isArray(satirlar) || satirlar.length > 20_000) return json({ hata: 'sinir' }, 400)
  const r = await ingestCalistir(k.supabase, satirlar, kaynak)
  return json({ tamam: true, ...r })
}

export async function GET(req: NextRequest) {
  return POST(req)
}
