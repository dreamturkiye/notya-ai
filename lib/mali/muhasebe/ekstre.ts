/**
 * Erguvan / mali vertical — bank statement (ekstre) structured parser. Spec §10.2.
 *
 * Reads SWIFT MT940 and generic Excel/CSV statements into normalised, signed-kuruş lines with
 * per-line idempotency keys. Turkish column headers are detected by name. **An unrecognised file
 * is rejected, never guessed** (spec §16.6): if neither a date column nor an amount column (single
 * signed Tutar, or Borç/Alacak pair) is found, parsing throws `EkstreTanInmadi`.
 *
 * Pure over already-read rows (`ekstreSatirlariCoz`) plus thin readers for a Buffer. Money is
 * integer kuruş; signed + for giriş (credit), − for çıkış (debit).
 */
import { createHash } from 'node:crypto'
import * as XLSX from 'xlsx'

export class EkstreTanInmadi extends Error {
  constructor(msg: string) {
    super(msg)
    this.name = 'EkstreTanInmadi'
  }
}

export interface EkstreSatiri {
  tarih: string | null
  aciklama: string
  etiket: string | null
  tutarKurus: number
  bakiyeKurus: number | null
  referans: string | null
  /** SHA-256(tarih|tutar|bakiye|referans|açıklama)+rowIndex — a line appears in at most one fiş. */
  lineKey: string
}

export interface EkstreSonuc {
  satirlar: EkstreSatiri[]
  uyarilar: string[]
  atlananSatir: number
  /** SHA-256 of the whole file — the same file cannot be uploaded to the same account twice. */
  dosyaOzeti?: string
}

const COL = {
  tarih: /tarih|date/i,
  aciklama: /a[çc][ıi]kla|descrip/i,
  tutar: /tutar|amount|miktar/i,
  borc: /bor[çc]|debit|[çc][ıi]k[ıi][şs]/i,
  alacak: /alacak|credit|gir[ıi][şs]/i,
  bakiye: /bakiye|balance/i,
  referans: /dekont|referans|reference|fi[şs].?no|i[şs]lem.?no/i,
  etiket: /etiket|kategori|i[şs]lem.?tip|label/i,
}

/** Turkish number "1.234,56" or plain "1234.56" → integer kuruş. Returns null if unparseable. */
export function tutarKurusCoz(v: unknown): number | null {
  if (v == null || v === '') return null
  if (typeof v === 'number') return Math.round(v * 100)
  let s = String(v).trim().replace(/\s|₺|TL|TRY/gi, '')
  const neg = /^-/.test(s) || /^\(.*\)$/.test(s)
  s = s.replace(/[()]/g, '').replace(/^-/, '')
  if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '').replace(',', '.')
  else if (s.includes(',')) s = s.replace(',', '.')
  const n = Number(s)
  if (!Number.isFinite(n)) return null
  return Math.round(n * 100) * (neg ? -1 : 1)
}

/** dd.mm.yyyy / yyyy-mm-dd / Date → ISO yyyy-mm-dd, or null. */
export function tarihCoz(v: unknown): string | null {
  if (v == null || v === '') return null
  if (v instanceof Date && !isNaN(v.getTime())) return v.toISOString().slice(0, 10)
  const s = String(v).trim()
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (m) return `${m[1]}-${m[2]}-${m[3]}`
  m = s.match(/^(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})/)
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
  return null
}

function findCol(cols: string[], re: RegExp): string | undefined {
  return cols.find((c) => re.test(c))
}

function hashLine(parts: (string | number | null)[], idx: number): string {
  return createHash('sha256').update(parts.map((p) => String(p ?? '')).join('|') + '#' + idx).digest('hex').slice(0, 32)
}

/**
 * Parse already-read rows (header row mapped to object keys). Rejects a file whose columns cannot
 * be recognised. Validates borç/alacak direction against the running balance when a balance column
 * is present (flips + warns on disagreement).
 */
export function ekstreSatirlariCoz(rows: Record<string, unknown>[]): EkstreSonuc {
  const uyarilar: string[] = []
  if (!rows.length) throw new EkstreTanInmadi('Ekstre boş')
  const cols = Object.keys(rows[0])
  const cTarih = findCol(cols, COL.tarih)
  const cTutar = findCol(cols, COL.tutar)
  const cBorc = findCol(cols, COL.borc)
  const cAlacak = findCol(cols, COL.alacak)
  const cBakiye = findCol(cols, COL.bakiye)
  const cRef = findCol(cols, COL.referans)
  const cEtiket = findCol(cols, COL.etiket)

  if (!cTarih || (!cTutar && !(cBorc && cAlacak))) {
    throw new EkstreTanInmadi(
      `Ekstre düzeni tanınmadı (başlık: ${cols.slice(0, 8).join(', ')}). Tarih ve Tutar ya da Borç/Alacak sütunları gerekli.`,
    )
  }

  const satirlar: EkstreSatiri[] = []
  let atlananSatir = 0
  let oncekiBakiye: number | null = null

  rows.forEach((r, idx) => {
    const tarih = tarihCoz(cTarih ? r[cTarih] : null)
    let tutarKurus: number | null = null
    if (cTutar) {
      tutarKurus = tutarKurusCoz(r[cTutar])
    } else {
      const borc = tutarKurusCoz(r[cBorc!]) ?? 0
      const alacak = tutarKurusCoz(r[cAlacak!]) ?? 0
      tutarKurus = alacak - Math.abs(borc)
    }
    // Rows without a date or amount (totals, carried-forward balance) are counted and skipped.
    if (tarih == null || tutarKurus == null || tutarKurus === 0) {
      atlananSatir++
      return
    }
    const bakiyeKurus = cBakiye ? tutarKurusCoz(r[cBakiye]) : null

    if (bakiyeKurus != null && oncekiBakiye != null) {
      const delta = bakiyeKurus - oncekiBakiye
      if (delta !== 0 && Math.sign(delta) !== Math.sign(tutarKurus)) {
        tutarKurus = -tutarKurus
        uyarilar.push(`Satır ${idx + 1}: tutar yönü bakiye ile ters, işaret düzeltildi`)
      }
    }
    if (bakiyeKurus != null) oncekiBakiye = bakiyeKurus

    const aciklama = cols.find((c) => COL.aciklama.test(c)) ? String(r[findCol(cols, COL.aciklama)!] ?? '') : ''
    const etiket = cEtiket ? String(r[cEtiket] ?? '') || null : null
    const referans = cRef ? String(r[cRef] ?? '') || null : null
    satirlar.push({
      tarih,
      aciklama,
      etiket,
      tutarKurus,
      bakiyeKurus,
      referans,
      lineKey: hashLine([tarih, tutarKurus, bakiyeKurus, referans, aciklama], idx),
    })
  })

  if (!satirlar.length) throw new EkstreTanInmadi('Ekstrede okunabilir hareket yok')
  return { satirlar, uyarilar, atlananSatir }
}

/** MT940 (:61: value date / D-C mark / amount, :86: narrative). Minimal but real. */
export function mt940Coz(text: string): EkstreSonuc {
  const uyarilar: string[] = []
  const satirlar: EkstreSatiri[] = []
  const lines = (text ?? '').split(/\r?\n/)
  let idx = 0
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trim()
    const m = l.match(/^:61:(\d{6})(\d{4})?([CD])R?([\d.,]+)/)
    if (!m) continue
    const [, ymd, , dc, amt] = m
    const yil = 2000 + Number(ymd.slice(0, 2))
    const tarih = `${yil}-${ymd.slice(2, 4)}-${ymd.slice(4, 6)}`
    const abs = tutarKurusCoz(amt) ?? 0
    const tutarKurus = dc === 'C' ? abs : -abs
    // :86: narrative usually follows on the next line(s)
    let aciklama = ''
    const next = lines[i + 1]?.trim() ?? ''
    if (next.startsWith(':86:')) aciklama = next.slice(4).trim()
    if (tutarKurus === 0) continue
    satirlar.push({
      tarih,
      aciklama,
      etiket: null,
      tutarKurus,
      bakiyeKurus: null,
      referans: null,
      lineKey: hashLine([tarih, tutarKurus, null, null, aciklama], idx++),
    })
  }
  if (!satirlar.length) throw new EkstreTanInmadi('MT940 içinde :61: hareketi bulunamadı')
  return { satirlar, uyarilar, atlananSatir: 0 }
}

/** Read a statement Buffer by extension (.xlsx/.xls/.csv or MT940 .sta/.mt940/.940/.txt). */
export function ekstreOku(buf: Buffer, dosyaAdi: string): EkstreSonuc {
  const ad = (dosyaAdi ?? '').toLowerCase()
  const dosyaOzeti = createHash('sha256').update(buf).digest('hex')
  if (/\.(sta|mt940|940)$/.test(ad) || (/\.txt$/.test(ad) && buf.toString('utf8', 0, 200).includes(':61:'))) {
    return { ...mt940Coz(buf.toString('utf8')), dosyaOzeti }
  }
  const wb = XLSX.read(buf, { type: 'buffer', cellDates: true })
  const ws = wb.Sheets[wb.SheetNames[0]]
  // Find the header row: the first row that contains a recognisable date/amount header.
  const grid = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: null, raw: false })
  let headerRow = 0
  for (let i = 0; i < Math.min(grid.length, 30); i++) {
    const cells = (grid[i] || []).map((c) => String(c ?? ''))
    if (cells.some((c) => COL.tarih.test(c)) && cells.some((c) => COL.tutar.test(c) || COL.borc.test(c) || COL.alacak.test(c))) {
      headerRow = i
      break
    }
  }
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { range: headerRow, defval: null, raw: false })
  return { ...ekstreSatirlariCoz(rows), dosyaOzeti }
}
