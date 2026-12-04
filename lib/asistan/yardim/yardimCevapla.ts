/**
 * NOTYA-YARDIM-01 — aynı Ayşe sohbetinde "nasıl yapılır / nerede" cevabı.
 *
 * TEMELLENDİRME YAPISAL OLARAK GARANTİ: cevap metni YALNIZ KB girişlerinin alanlarından (baslik,
 * menuYolu, nasil) kurulur; serbest model üretimi yoktur → var olmayan ekran/yol uydurulamaz. Hızlı
 * (model turu yok), kısa, zorunlu numaralı adımlar, ekrandaki gerçek menü yolu, deep-link. Türkçe.
 *
 * Çıktı sözleşmesi /api/asistan/chat'in `data` alanıyla BİREBİR aynıdır (veri.speech okunur) — yani
 * ayrı bir asistan değil, aynı sohbet. Kilitli ses/klinik yolu (ayseCevapla) hiç çağrılmaz, hiç değişmez.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { getPersona, getPersonaForSpecialty, varsayilanPersonaId } from '@/lib/asistan/personaEngine'
import { yardimGetir } from './getir'
import { yardimKaydet } from './kayit'
import type { YardimEslesme, YardimGirisi, YardimMeslek } from './tipler'

export interface YardimGirdi {
  supabase: SupabaseClient
  doktorId: string
  mesaj: string
  meslek: YardimMeslek
  specialty?: string | null
  personaId?: string | null
  asistanSessionId?: string | null
}

export interface YardimSonuc {
  ekran: string
  veri: Record<string, unknown>
}

function girisMetni(giris: YardimGirisi): string {
  const adimlar = giris.nasil.map((a, i) => `${i + 1}. ${a}`).join('\n')
  return `**${giris.baslik}**\n${giris.menuYolu}\n${adimlar}`
}

/** KB girişlerinden deterministik, temellendirilmiş cevap kurar (model yok). */
export function yardimMetniKur(eslesmeler: YardimEslesme[]): { ekran: string; birincil: YardimGirisi | null } {
  if (!eslesmeler.length) {
    return {
      ekran: 'Hangi ekranı arıyorsunuz Hocam? Örneğin "muayeneyi nasıl başlatırım", "hasta portalını nasıl veririm" ya da "randevuyu nereden oluştururum" diye sorabilirsiniz; ilgili menü yolunu adım adım gösteririm.',
      birincil: null,
    }
  }
  const birincil = eslesmeler[0].giris
  const govde = girisMetni(birincil)
  // Yakın ikinci/üçüncü eşleşmeler → kısa "ayrıca" işaretçisi (yalnız gerçek başlık + menü yolu).
  const ekAdaylar = eslesmeler.slice(1, 3).filter((e) => e.skor >= 2)
  const ek = ekAdaylar.length
    ? '\n\nİlgili olabilir: ' + ekAdaylar.map((e) => `${e.giris.baslik} (${e.giris.menuYolu})`).join(' · ')
    : ''
  return { ekran: govde + ek, birincil }
}

export async function yardimCevapla(g: YardimGirdi): Promise<YardimSonuc> {
  const personaId = g.personaId || (g.meslek === 'doktor' ? getPersonaForSpecialty(g.specialty ?? 'genel') : varsayilanPersonaId(g.specialty))
  let personaName = ''
  try { personaName = getPersona(personaId).name } catch { personaName = '' }

  const eslesmeler = yardimGetir({ mesaj: g.mesaj, meslek: g.meslek, specialty: g.specialty })
  const { ekran, birincil } = yardimMetniKur(eslesmeler)

  // KVKK-güvenli öğrenme kaydı (en iyi çaba; asla bloklamaz, asla hasta verisi).
  void yardimKaydet(g.supabase, {
    doktorId: g.doktorId, meslek: g.meslek, specialty: g.specialty ?? null, mesaj: g.mesaj, eslesmeler,
  })

  const yonlendirme = birincil?.rota
    ? { metin: '', etiket: `${birincil.baslik}’ı aç`, yol: birincil.rota }
    : null

  return {
    ekran,
    veri: {
      // /api/asistan/chat sözleşmesi: panel speech alanını okur.
      speech: ekran,
      eylemOnerileri: [],
      eylemYonlendirme: yonlendirme,
      eylemHastasi: null,
      proactiveWarning: null,
      action: null,
      actionResult: null,
      asistanSessionId: g.asistanSessionId ?? null,
      aktifHasta: null,
      personaId,
      personaName,
      rota: 'yardim',
      yardimEslesen: birincil?.id ?? null,
    },
  }
}
