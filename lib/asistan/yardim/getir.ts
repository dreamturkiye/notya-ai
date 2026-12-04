/**
 * NOTYA-YARDIM-01 — retrieval: mesaj + meslek + branş → en iyi KB girişleri (güven skoruyla).
 *
 * İSİM-ODAKLI skorlama: genel "nasıl / nerede" ve eylem fiilleri (ver, oluştur, başlat, ekle, onayla,
 * yaz, gönder…) skora GİRMEZ — yalnız AYIRT EDİCİ isimler (muayene, randevu, portal, mesaj, reçete,
 * epikriz…) eşleşmeyi belirler. Eylem fiili varsa "nasıl yapılır" demektir → isim de eşleşen AKIŞ
 * girişleri öne çıkar (menü hedefi/araç yerine). Branş duyarlı; deterministik.
 */
import { yardimGirisleri, trKatla } from './kb'
import { bransAnahtari } from '@/lib/specialties/bransAnahtari'
import type { YardimEslesme, YardimGirisi, YardimMeslek } from './tipler'

export interface GetirGirdisi {
  mesaj: string
  meslek: YardimMeslek
  specialty?: string | null
  azami?: number
}

/** Skora girmeyen genel sözcükler (soru kalıbı / işlev sözcükleri). */
const DURAK = new Set(['nasil', 'nerede', 'nereden', 'nereye', 'nedir', 'ne', 'ise', 'yarar', 'bu', 'program',
  'uygulama', 'icin', 'ben', 'benim', 'bir', 'mi', 'mu', 'ya', 'da', 'de', 'ile', 'var', 'yok', 'olur'])

/** Eylem fiili ÖN EKLERİ: "bir iş yapma" sinyali. Skora girmez; yalnız AKIŞ'ı öne çıkarır. */
const EYLEM_ONEK = ['ver', 'olustur', 'basla', 'ekle', 'onay', 'yaz', 'gonder', 'paylas', 'hazirla',
  'kaydet', 'duzenle', 'iptal', 'kur', 'gir', 'aktar', 'goster', 'ayarla']

function eylemMi(t: string): boolean {
  return EYLEM_ONEK.some((v) => t.startsWith(v))
}

/** İçerik (isim) token'ları: durak ve eylem fiili olmayan, ≥3 harf. */
function isimTokenlari(s: string): string[] {
  return trKatla(s).split(' ').filter((t) => t.length >= 3 && !DURAK.has(t) && !eylemMi(t))
}

function bransUyar(giris: YardimGirisi, specialty: string | null): boolean {
  if (!giris.branslar) return true
  if (!specialty) return true
  return giris.branslar.includes(specialty)
}

function skorla(giris: YardimGirisi, sorguIsim: string[], sorguMetni: string, eylemVar: boolean): number {
  const baslik = trKatla(giris.baslik)
  // Giriş isim kümesi: başlık + anahtarlar (özet prose'u DIŞ bırakılır — akışlar birbirine sızmasın).
  const girisIsim = new Set<string>([...isimTokenlari(giris.baslik), ...giris.anahtarlar.flatMap(isimTokenlari)])
  let skor = 0

  // Başlık tam ifade geçişi (ör. "hasta portali").
  const baslikGecti = baslik.length >= 5 && sorguMetni.includes(baslik)
  if (baslikGecti) skor += 5
  // Çok sözcüklü takma ad tam geçişi (başlıkla aynı olanı iki kez sayma).
  for (const a of giris.anahtarlar) {
    const fa = trKatla(a)
    if (fa.includes(' ') && fa !== baslik && sorguMetni.includes(fa)) skor += 4
  }
  // İsim örtüşmesi: tam +3, ön ek (gövdeleme) +1.5.
  for (const qt of sorguIsim) {
    let en = 0
    for (const et of girisIsim) {
      if (qt === et) en = Math.max(en, 3)
      else if (qt.length >= 4 && et.length >= 3 && (qt.startsWith(et) || et.startsWith(qt))) en = Math.max(en, 1.5)
    }
    skor += en
  }

  if (skor <= 0) return 0
  // Tür tercihi: isim eşleşmesi varken. Eylem fiili + AKIŞ → "nasıl yapılır" güçlü sinyali:
  // akış (ör. "portalı hastaya verme") menü hedefi/araç tile'ının önüne geçer.
  if (giris.tur === 'akis') skor += eylemVar ? 5 : 1
  else if (giris.tur === 'nav') skor += 0.5
  return skor
}

export function yardimGetir({ mesaj, meslek, specialty, azami = 4 }: GetirGirdisi): YardimEslesme[] {
  const slug = meslek === 'doktor' ? bransAnahtari(specialty ?? '') || null : null
  const sorguMetni = trKatla(mesaj)
  const sorguIsim = isimTokenlari(mesaj)
  const eylemVar = trKatla(mesaj).split(' ').some(eylemMi)
  if (!sorguMetni) return []
  const adaylar = yardimGirisleri(meslek).filter((g) => bransUyar(g, slug))
  return adaylar
    .map((giris) => ({ giris, skor: skorla(giris, sorguIsim, sorguMetni, eylemVar) }))
    .filter((e) => e.skor > 0)
    .sort((a, b) => b.skor - a.skor || (a.giris.id < b.giris.id ? -1 : 1))
    .slice(0, azami)
}
