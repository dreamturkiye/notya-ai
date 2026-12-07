/**
 * MALI-MUSTERI-DOSYASI-01 — Derya's text summary of a Müşteri Dosyası.
 *
 * Pure (no I/O, no model call): builds the Turkish text Derya surfaces to the müşavir about one
 * client's automation state — connection, consent, pending approvals, latest results. It reuses
 * Derya's existing brain on the caller side (she speaks/writes this); this module only shapes the
 * facts. TEXT ONLY — it never touches the locked voice/ses path and contains no secret values.
 */
import type { SonBaglantiDurumu } from './tipler'

export interface DosyaOzetGirdi {
  ad: string
  muhasebeSistemi?: string | null
  baglantiTipi?: string | null
  sonBaglantiDurumu?: SonBaglantiDurumu | null
  sonBasariliIslemAt?: string | null
  aktifKimlikVar: boolean
  aktifYetkiVar: boolean
  bekleyenOnay: number
  sonuclar: { tur: string; baslik: string; durum: string }[]
}

const DURUM_AD: Record<string, string> = {
  bagli: 'bağlı', baglanti_bekliyor: 'bağlantı bekliyor', hata: 'hata', hic: 'henüz bağlanmadı',
}

export function dosyaOzeti(g: DosyaOzetGirdi): string {
  const satirlar: string[] = []
  satirlar.push(`${g.ad} dosyası:`)

  if (g.muhasebeSistemi) {
    const yol = g.baglantiTipi ? ` (${String(g.baglantiTipi).toUpperCase()})` : ''
    const durum = g.sonBaglantiDurumu ? DURUM_AD[g.sonBaglantiDurumu] || g.sonBaglantiDurumu : 'durum bilinmiyor'
    satirlar.push(`Muhasebe sistemi ${g.muhasebeSistemi}${yol}, ${durum}.`)
  } else {
    satirlar.push('Muhasebe sistemi henüz tanımlı değil.')
  }

  if (!g.aktifKimlikVar) satirlar.push('Kimlik tanımlı değil — otomasyon için kimlik girilmeli.')
  if (!g.aktifYetkiVar) {
    satirlar.push('Yetki/KVKK onamı yok — bu durumda otomasyon çalıştırılamaz.')
  } else if (g.aktifKimlikVar) {
    satirlar.push('Kimlik ve yetki tamam; otomasyon çalıştırılabilir.')
  }

  if (g.bekleyenOnay > 0) {
    satirlar.push(`${g.bekleyenOnay} kalem onayınızı bekliyor.`)
  }

  if (g.sonuclar.length > 0) {
    const son = g.sonuclar.slice(0, 3).map((s) => `${s.baslik} [${s.durum}]`).join('; ')
    satirlar.push(`Son sonuçlar: ${son}.`)
  }

  if (g.sonBasariliIslemAt) {
    satirlar.push(`Son başarılı işlem: ${new Date(g.sonBasariliIslemAt).toLocaleDateString('tr-TR')}.`)
  }

  return satirlar.join(' ')
}
