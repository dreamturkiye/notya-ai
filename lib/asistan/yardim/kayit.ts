/**
 * NOTYA-YARDIM-01 — KVKK-GÜVENLİ öğrenme kaydı.
 *
 * Her yardım sorusundan yalnız DESEN tutulur; ASLA ham metin, ASLA hasta verisi, ASLA tanımlayıcı
 * serbest metin. Desen, KONTROLLÜ bir uygulama sözlüğünden (KB başlık/anahtar/rota terimleri + sabit
 * yardım fiilleri) gelen, Türkçe-katlanmış, sıralı, benzersiz token kümesidir. Sözlükte OLMAYAN her
 * token düşürülür — böylece hasta adı / kimlik / serbest metin yapıca saklanamaz.
 *
 * Kayıt doktora kapsanır (doctor_id = kimliği doğrulanmış hekim; hasta değil). Yazım en iyi çabadır:
 * cevabı asla bloklamaz, asla fırlatmaz. Kümeleme / zayıf-soru analizi ayrı bir iştir (OPEN-COMMITMENTS).
 */
import { trKatla, yardimKb } from './kb'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { YardimEslesme, YardimMeslek } from './tipler'

/** Sabit yardım fiilleri (uygulama sözlüğünün bir parçası). */
const YARDIM_FIILLERI = new Set(
  ['nasil', 'nerede', 'nereden', 'nereye', 'hangi', 'ac', 'acarim', 'ekle', 'eklerim', 'gonder',
    'gonderirim', 'ver', 'veririm', 'kaydet', 'bul', 'bulurum', 'git', 'giderim', 'ayarla', 'kullan',
    'goster', 'yaparim', 'calisiyor', 'calisir', 'menu', 'ekran', 'sayfa', 'ayar', 'ayarlar', 'arac',
    'araclar', 'buton', 'sekme', 'panel']
    .map((w) => w),
)

let _sozluk: Set<string> | null = null

/**
 * KONTROLLÜ uygulama sözlüğü (yalnız UI/uygulama terimleri): sabit yardım fiilleri + her KB girişinin
 * BAŞLIK ve ROTA terimleri + nav/akış girişlerinin KÜRATE anahtarları. Araç açıklamalarından türeyen
 * klinik kelimeler (ör. "diyabet", "hba1c") KASITLI olarak dışarıda — desen bir "nasıl yapılır" sinyali,
 * klinik içerik değil. Böylece hasta/klinik serbest metin yapıca saklanamaz.
 */
function sozluk(): Set<string> {
  if (_sozluk) return _sozluk
  const s = new Set<string>(YARDIM_FIILLERI)
  for (const g of yardimKb().girisler) {
    const parcalar = [g.baslik, g.rota.replace(/[/-]/g, ' ')]
    if (g.tur !== 'arac') parcalar.push(...g.anahtarlar) // nav/akış anahtarları küratedir; araç anahtarları açıklama türevi
    for (const parca of parcalar) {
      for (const t of trKatla(parca).split(' ')) if (t.length >= 3) s.add(t)
    }
  }
  _sozluk = s
  return s
}

/**
 * Mesajı KVKK-güvenli desene indirger: her token sözlükteki BİR TABANA eşlenir (çekim ekleri atılır:
 * "muayeneyi" → "muayene"); eşlenemeyen her şey (hasta adı, serbest metin, sayı, kimlik) DÜŞER.
 * Çıktı her zaman sözlük tabanlarından oluşur — ham metin asla. Sıralı, benzersiz, en fazla 12 token.
 */
export function kvkkDesen(mesaj: string): string {
  const soz = sozluk()
  const tabanlar = new Set<string>()
  for (const t of trKatla(mesaj).split(' ')) {
    if (t.length < 3) continue
    if (soz.has(t)) { tabanlar.add(t); continue }
    // Çekim eki: token bir sözlük tabanıyla başlıyorsa tabanı yaz (muayeneyi → muayene).
    for (const taban of soz) {
      if (taban.length >= 4 && t.startsWith(taban)) { tabanlar.add(taban); break }
    }
  }
  return Array.from(tabanlar).sort().slice(0, 12).join(' ')
}

export interface KayitGirdisi {
  doktorId: string
  meslek: YardimMeslek
  specialty?: string | null
  mesaj: string
  eslesmeler: YardimEslesme[]
}

/**
 * Yardım turunu kaydeder (en iyi çaba). Yalnız desen + hangi KB girişinin eşleştiği + güven skoru +
 * meslek/branş/dil. Ham metin ya da hasta verisi ASLA yazılmaz. Hata yutulur.
 */
export async function yardimKaydet(supabase: SupabaseClient, g: KayitGirdisi): Promise<void> {
  try {
    const enIyi = g.eslesmeler[0]
    await supabase.from('asistan_yardim_kayit').insert({
      doktor_id: g.doktorId,
      profession: g.meslek,
      specialty: g.specialty ?? null,
      locale: 'tr',
      intent: 'yardim',
      pattern: kvkkDesen(g.mesaj),
      matched_kb_id: enIyi?.giris.id ?? null,
      score: enIyi?.skor ?? 0,
      resolved: enIyi ? enIyi.skor >= 4 : false,
    })
  } catch {
    // En iyi çaba: kayıt cevabı asla bloklamaz.
  }
}
