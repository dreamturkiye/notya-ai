/**
 * NOTYA-TARIH-TR-01 — Turkish date/time entry, independent of the browser locale.
 *
 * Why this exists: a native `<input type="date">` / `type="datetime-local"` is painted by the browser in the
 * browser's own locale, not the page's. On an en-US Chrome the aşı rows of the muayene notu, Ayşe's confirm
 * card and the Yeni Seans "geçmişe dönük tarih" field showed "11/21/2026" and "mm/dd/yyyy, --:-- --"
 * (seen in the 2026-11 tanıtım video). `lang="tr"` does not change that. So date fields are plain text
 * inputs that show gg.aa.yyyy (and SS:DD, 24 h) and keep storing ISO, exactly as before.
 *
 * Pure functions only — the components live in components/core/TrTarihGirdisi.tsx.
 */

const ISO_GUN = /^(\d{4})-(\d{2})-(\d{2})$/

function gecerliGun(y: number, m: number, d: number): boolean {
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 1900 || y > 2100) return false
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

const iki = (n: number) => String(n).padStart(2, '0')

/** ISO yyyy-mm-dd (or a longer ISO string) → gg.aa.yyyy. Empty / invalid → ''. */
export function isoGunTr(iso: string | null | undefined): string {
  const s = String(iso ?? '').trim().slice(0, 10)
  const m = ISO_GUN.exec(s)
  if (!m || !gecerliGun(Number(m[1]), Number(m[2]), Number(m[3]))) return ''
  return `${m[3]}.${m[2]}.${m[1]}`
}

/** gg.aa.yyyy (also g.a.yyyy, gg/aa/yyyy) or ISO yyyy-mm-dd → ISO yyyy-mm-dd. Empty / invalid → null. */
export function trGunOku(girdi: string | null | undefined): string | null {
  const s = String(girdi ?? '').trim()
  if (!s) return null
  const iso = ISO_GUN.exec(s)
  if (iso) return gecerliGun(Number(iso[1]), Number(iso[2]), Number(iso[3])) ? s : null
  const tr = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(s)
  if (!tr) return null
  const d = Number(tr[1]), m = Number(tr[2]), y = Number(tr[3])
  return gecerliGun(y, m, d) ? `${y}-${iki(m)}-${iki(d)}` : null
}

/** SS:DD (24 h; also SS.DD or SSDD) → "SS:DD". Empty / invalid → null. */
export function trSaatOku(girdi: string | null | undefined): string | null {
  const s = String(girdi ?? '').trim()
  if (!s) return null
  const m = /^(\d{1,2})(?:[:.]?(\d{2}))?$/.exec(s)
  if (!m) return null
  const h = Number(m[1]), dk = Number(m[2] ?? '0')
  if (h > 23 || dk > 59) return null
  return `${iki(h)}:${iki(dk)}`
}

/** Local "yyyy-mm-ddTHH:mm" (the value a datetime-local field used to give) → { gun: gg.aa.yyyy, saat: SS:DD }. */
export function yerelTarihSaatAyir(deger: string | null | undefined): { gun: string; saat: string } {
  const s = String(deger ?? '').trim()
  const m = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}))?/.exec(s)
  if (!m) return { gun: '', saat: '' }
  return { gun: isoGunTr(m[1]), saat: m[2] ?? '' }
}

/** gg.aa.yyyy + SS:DD → local "yyyy-mm-ddTHH:mm" ('' when the day is missing/invalid; time defaults to 00:00). */
export function yerelTarihSaatBirlestir(gun: string, saat: string): string {
  const iso = trGunOku(gun)
  if (!iso) return ''
  return `${iso}T${trSaatOku(saat) ?? '00:00'}`
}
