/**
 * HASTA-PORTALI-GUNLUK — Ev verisi → Ayşe konsült bağlamı (CORE, her branş).
 *
 * The doctor's "Ev verisi" card (Sağlığım portalı) condensed into a short, KVKK-safe Turkish block that is appended to
 * Ayşe's clinical-consultation context so she can answer questions about the patient's home-reported measurements,
 * medication adherence, alerts and questions. No patient identity is produced here (the card carries none anyway).
 * Returns null when there is nothing to say (no consent, or consent but no home data) — the route then omits the whole
 * section and Ayşe answers "dosyada bu bilgi yok Hocam" per her rules.
 *
 * Pure: derived only from the EvVerisiKarti payload (lib/saglikEvi/evVerisi.ts) via the existing display helpers.
 */
import type { EvVerisiKarti } from './evVerisi'
import { acikUyarilar, anaDeger, egilim, haftaninEksikDozlari, hedefDisi, kisaAd } from './evVerisiGorunum'

const kirp = (s: string, n = 180) => { const t = s.replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }

export function evVerisiAyseMetni(kart: EvVerisiKarti, simdiMs = Date.now()): string | null {
  // No KVKK consent, or consent but the patient has never used the portal → nothing to add.
  if (!kart.onay || !kart.kullaniyor) return null

  const satirlar: string[] = []

  // Home-measured metrics: hero value (7-day average or last reading), trend vs the previous 3 weeks, off-target flag.
  for (const m of kart.metrikler) {
    const ana = anaDeger(m, simdiMs)
    if (ana.sayisal == null && ana.metin === '—') continue
    const eg = egilim(m)
    satirlar.push(`- ${kisaAd(m.anahtar)}: ${ana.metin} ${m.birim} (${ana.aciklama})${eg ? `, ${eg.metin}` : ''}${hedefDisi(m) ? ' — hedef dışı' : ''}`)
  }

  // Medication adherence (only when the patient actually logs doses).
  if (kart.uyum.kayitTutan && kart.uyum.hafta.yuzde != null) {
    const eksik = haftaninEksikDozlari(kart)
    satirlar.push(`- İlaç uyumu (son 7 gün): %${kart.uyum.hafta.yuzde}${eksik.toplam ? ` · bu hafta atlanan doz: ${eksik.toplam}${eksik.ilaclar.length ? ` (${eksik.ilaclar.join(', ')})` : ''}` : ''}`)
  }

  // Open (unseen) home-data alerts, most urgent first.
  for (const u of acikUyarilar(kart).slice(0, 4)) satirlar.push(`- Uyarı (${u.duzey}): ${kirp(u.metin)}`)

  // What the patient asked the doctor through the portal.
  for (const s of kart.sorular.slice(0, 3)) satirlar.push(`- Hastanın sorusu: ${kirp(s.metin)}`)

  // Pre-visit summary, if one is waiting.
  if (kart.kontrolOzeti?.metin) satirlar.push(`- Kontrol öncesi özet: ${kirp(kart.kontrolOzeti.metin, 320)}`)

  if (!satirlar.length) return null
  return satirlar.join('\n')
}
