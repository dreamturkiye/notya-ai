/**
 * ÖZEL-BRANS-PARITE-01 (Kaan, 2026-12-08) — where to navigate after the branş switcher (BransDegistir)
 * changes the active branch.
 *
 * VERIFIED ROOT CAUSE this replaces: BransDegistir hard-routed ANY Özel Branş selection to
 * `/dashboard/notya-klinik` — the multi-doctor CLINIC ADMIN shell (kullanıcılar/koltuk/Pabau). A single
 * `doktor` account (the switcher's real users: Kaan, Dr. Gökhan, beta doctors) was therefore dumped into
 * the clinic admin face instead of the real doctor application whenever it previewed an Özel Branş, while
 * the 30 medical branches opened the doctor app normally.
 *
 * Rule: a `doktor`-profession account ALWAYS works in the doctor application — including when it switches
 * into an Özel Branş (seans/muayene, now with a branch-correct chapter; see registry.ts KLINIK_CHAPTERS).
 * `/dashboard/notya-klinik` stays the home of GENUINE clinic/allied accounts only (profession_type
 * klinik-uzman / saglik-uzmani, i.e. real clinic_members) — never the default face for a doctor switching.
 *
 * Pure (no window/router), so it is unit-tested directly.
 */
export const DOKTOR_PANEL = '/dashboard/doktor'
export const KLINIK_PANEL = '/dashboard/notya-klinik'

/** profession_type values whose home is the multi-doctor clinic shell. */
const KLINIK_MESLEKLERI = new Set(['klinik-uzman', 'saglik-uzmani'])

/**
 * Returns the path to navigate to, or `null` meaning "reload the current page in place" (the doctor app
 * re-reads the active branch on load and renders the new chapter).
 */
export function bransGecisHedefi(opts: {
  professionType?: string | null
  pathname: string
}): string | null {
  const klinikHesap = KLINIK_MESLEKLERI.has(String(opts.professionType || '').trim())
  const pathname = String(opts.pathname || '')
  if (klinikHesap) {
    // Genuine clinic / allied account: its home is the clinic shell regardless of the branch picked.
    return pathname.startsWith(KLINIK_PANEL) ? null : KLINIK_PANEL
  }
  // doktor account: always the doctor application. If we are on a clinic / Özel Branş face (an old deep
  // link or the pre-fix defect), return to the doctor app; otherwise reload in place.
  const klinikYuzunde = pathname.startsWith(KLINIK_PANEL) || pathname.startsWith('/ozel-branslar')
  return klinikYuzunde ? DOKTOR_PANEL : null
}
