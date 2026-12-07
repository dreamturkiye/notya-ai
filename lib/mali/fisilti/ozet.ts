/**
 * MALI-FISILTI-01 — Derya's text summary of the proactive whispers. Pure, text-only (no model call,
 * no voice path touched). Derya's existing brain/chat surfaces this to the müşavir: "zamanında,
 * hiçbir şey unutulmadan".
 */
import type { MaliFisiltiItem, MaliKaynak } from './tipler'

const KAYNAK_AD: Record<MaliKaynak, string> = {
  beyan: 'beyan son günü',
  belge: 'eksik belge',
  onay: 'onay bekleyen işlem',
  is: 'müdahale bekleyen iş',
  gorev: 'ofis görevi',
  mevzuat: 'mevzuat değişikliği',
}

export function fisiltiOzeti(ogeler: MaliFisiltiItem[]): string {
  if (ogeler.length === 0) return 'Şu an bekleyen bir şey yok — her şey zamanında görünüyor.'
  const sayac = new Map<MaliKaynak, number>()
  for (const o of ogeler) sayac.set(o.kaynak, (sayac.get(o.kaynak) || 0) + 1)
  const parcalar = [...sayac.entries()].map(([k, n]) => `${n} ${KAYNAK_AD[k]}`)
  const ilk = ogeler[0]
  const kimi = ilk.musteriAd ? ` (${ilk.musteriAd})` : ''
  return `Dikkatinize: ${parcalar.join(', ')}. En acil olan: ${ilk.baslik}${kimi}.`
}
