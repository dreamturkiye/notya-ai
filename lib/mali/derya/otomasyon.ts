/**
 * Notya Mali — Derya's "do the maximum, surface only exceptions" batch layer. Pure.
 *
 * Derya's role in the product: process everything she can on her own and bring the müşavir only the
 * exceptions and approvals. Given a batch of processed documents she produces the colleague-style
 * summary ("14 Z raporu geldi, 12'sini işledim, 2'si eksik — mükellefe hatırlatayım mı?"), the
 * exception list the müşavir acts on, and the time saved. No I/O, no model call — the voice/text
 * delivery of this text is the LOCKED ses path (SES-OMURGA-V2); this only decides WHAT she says.
 */
import { toplamKazanc, type ZamanKazanci } from './zamanKazanci'

export interface IslenmisBelge {
  id: string
  tur: string
  /** Read confidence 0..100. */
  guvenSkor: number
  /** Did Derya auto-process it (confident + an account/voucher drafted)? */
  otomatikOnaylandi: boolean
  /** Critical fields missing (e.g. a Z report with no Z no, an unreadable total). */
  eksik: boolean
  mukellefAdi?: string | null
}

export type IstisnaTuru = 'eksik_belge' | 'dusuk_guven' | 'onay_bekliyor'

export interface Istisna {
  belgeId: string
  tur: string
  istisna: IstisnaTuru
  mesaj: string
}

export interface TurOzeti {
  tur: string
  toplam: number
  islenen: number
  istisna: number
}

export interface DeryaOzet {
  /** One colleague-style sentence per document type. */
  cumleler: string[]
  turOzetleri: TurOzeti[]
  istisnalar: Istisna[]
  zaman: ZamanKazanci
  /** Suggested next actions Derya offers ("mükellefe hatırlatayım mı?"). */
  aksiyonlar: string[]
}

const TUR_ETIKET: Record<string, string> = {
  z_raporu: 'Z raporu',
  kagit_fatura: 'gider belgesi',
  gider: 'gider belgesi',
  efatura: 'e-fatura',
  banka: 'banka ekstresi',
  puantaj: 'puantaj',
  kira: 'kira belgesi',
  diger_belge: 'belge',
}

function etiket(tur: string): string {
  return TUR_ETIKET[tur] ?? 'belge'
}

/**
 * Summarise a processed batch the way a trusted colleague would: what came in, what she handled,
 * what she needs the müşavir for, and how much time that saved.
 */
export function deryaOzet(belgeler: IslenmisBelge[]): DeryaOzet {
  const turler = [...new Set(belgeler.map((b) => b.tur))]
  const cumleler: string[] = []
  const turOzetleri: TurOzeti[] = []
  const istisnalar: Istisna[] = []
  const aksiyonlar: string[] = []

  for (const tur of turler) {
    const grup = belgeler.filter((b) => b.tur === tur)
    const islenen = grup.filter((b) => b.otomatikOnaylandi && !b.eksik).length
    const eksikler = grup.filter((b) => b.eksik)
    const onayBekleyen = grup.filter((b) => !b.otomatikOnaylandi && !b.eksik)

    turOzetleri.push({ tur, toplam: grup.length, islenen, istisna: eksikler.length + onayBekleyen.length })

    let c = `${grup.length} ${etiket(tur)} geldi, ${islenen}'ini işledim`
    if (eksikler.length) c += `, ${eksikler.length}'i eksik`
    if (onayBekleyen.length) c += `, ${onayBekleyen.length}'i onayınızı bekliyor`
    c += '.'
    cumleler.push(c)

    for (const b of eksikler) {
      istisnalar.push({ belgeId: b.id, tur, istisna: 'eksik_belge', mesaj: `${etiket(tur)}: kritik alan eksik/okunamadı` })
    }
    for (const b of onayBekleyen) {
      istisnalar.push({
        belgeId: b.id,
        tur,
        istisna: b.guvenSkor < 70 ? 'dusuk_guven' : 'onay_bekliyor',
        mesaj: b.guvenSkor < 70 ? `${etiket(tur)}: okuma güveni düşük (%${b.guvenSkor})` : `${etiket(tur)}: taslak hazır, onay bekliyor`,
      })
    }

    if (eksikler.length) {
      const kimler = [...new Set(eksikler.map((b) => b.mukellefAdi).filter(Boolean))] as string[]
      aksiyonlar.push(
        kimler.length
          ? `${etiket(tur)} eksikleri için ${kimler.join(', ')} mükellefine hatırlatayım mı?`
          : `${eksikler.length} eksik ${etiket(tur)} için mükellefe hatırlatma göndereyim mi?`,
      )
    }
  }

  const zaman = toplamKazanc(belgeler.map((b) => ({ tur: b.tur, otomatik: b.otomatikOnaylandi && !b.eksik })))
  if (zaman.toplamDakika > 0) {
    cumleler.push(`Bugün yaklaşık ${zaman.etiket} kazandırdım (tahmini).`)
  }

  return { cumleler, turOzetleri, istisnalar, zaman, aksiyonlar }
}
