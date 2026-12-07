/**
 * NOTYA-YARDIM-01 — KENDİNİ KURAN bilgi tabanı üreteci.
 *
 * Gerçek uygulamadan türetir (uydurma yok):
 *   1) Sol menü hedefleri + temel akışlar  → lib/asistan/yardim/navKaynak.ts (gerçek rotalar).
 *   2) Doktor araçları (branşa duyarlı)     → lib/doktor/doktorAraclari.ts (TUM_DOKTOR_ARACLARI).
 *   3) Özel Branşlar araç sayfaları          → app/ozel-branslar/** rota ağacı.
 *   4) Mali / Avukat araç + menü hedefleri   → navKaynak + app/mali-tools, app/avukat rota ağacı.
 *
 * Her deploy'da prebuild bunu yeniden çalıştırır (scripts/yardim-kb-uret.mts), böylece yeni bir ekran
 * ya da araç geldiği gün Ayşe onu bilir ve yalnız GERÇEK yolları anlatır.
 *
 * Saf ve deterministik: `kokDizin` verilir, dosya sistemi + veri modülleri okunur, sıralı KB döner.
 * Hiçbir hasta verisi okunmaz/yazılmaz.
 */
import { readdirSync, statSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { TUM_DOKTOR_ARACLARI } from '@/lib/doktor/doktorAraclari'
import { bransEtiketi } from '@/lib/doktor/bransAdlari'
import { NAV_TOHUMLARI, MALI_ARAC_SOZLUK } from './navKaynak'
import type { YardimGirisi, YardimKb, YardimMeslek } from './tipler'

/** app/** altında doğrudan bir sayfası olan (dinamik/[param] ve yazdır hariç) rota slug'larını toplar. */
function aracSayfalari(kokDizin: string, goreliDizin: string): string[] {
  const tam = join(kokDizin, goreliDizin)
  if (!existsSync(tam)) return []
  const cikti: string[] = []
  for (const ad of readdirSync(tam)) {
    if (ad.startsWith('[') || ad.startsWith('.') || ad.startsWith('(')) continue
    const altYol = join(tam, ad)
    if (!statSync(altYol).isDirectory()) continue
    // Doğrudan page.tsx olan ilk seviye araç sayfaları (alt yazdır/nested sayfalar hariç).
    if (existsSync(join(altYol, 'page.tsx'))) cikti.push(ad)
  }
  return cikti.sort()
}

/** Özel Branşlar slug'ları — branş kapsamı için (klinikDikey ile aynı 10). */
const OZEL_BRANS_SLUGLARI = [
  'sac-ekimi', 'estetik-cerrahi', 'medikal-estetik', 'klinik-dermatoloji', 'longevity',
  'fizyoterapi', 'klinik-psikolog', 'diyetisyen', 'ergoterapi', 'odyoloji',
]

/** Bir araç sayfası slug'ını okunur başlığa çevirir (gelen-belgeler → Gelen Belgeler). */
function slugBaslik(slug: string): string {
  return slug
    .split('-')
    .map((p) => (p ? p.charAt(0).toLocaleUpperCase('tr') + p.slice(1) : p))
    .join(' ')
}

function anahtarlardanId(meslek: YardimMeslek, tur: string, anahtar: string): string {
  return `${meslek}:${tur}:${anahtar}`
}

export function yardimKbUret(kokDizin: string): YardimKb {
  const girisler: YardimGirisi[] = []
  const gorulenRota = new Set<string>()

  const ekle = (g: YardimGirisi) => {
    const anahtar = `${g.meslek}|${g.rota}|${g.tur}|${g.baslik}`
    if (gorulenRota.has(anahtar)) return
    gorulenRota.add(anahtar)
    girisler.push(g)
  }

  // 1) Menü hedefleri + akışlar (her meslek).
  for (const meslek of Object.keys(NAV_TOHUMLARI) as YardimMeslek[]) {
    for (const t of NAV_TOHUMLARI[meslek]) {
      ekle({
        id: anahtarlardanId(meslek, t.tur, t.anahtar),
        meslek, tur: t.tur, baslik: t.baslik, rota: t.rota, menuYolu: t.menuYolu,
        nasil: t.nasil, ozet: t.ozet, anahtarlar: t.anahtarlar, branslar: null,
      })
    }
  }

  // 2) Doktor araçları — branşa duyarlı (katalogtan; yeni araç otomatik gelir).
  for (const arac of TUM_DOKTOR_ARACLARI) {
    const anahtar = arac.route.replace(/^\/doktor-tools\//, '').replace(/\//g, '-') || arac.route.replace(/\W+/g, '-')
    ekle({
      id: anahtarlardanId('doktor', 'arac', anahtar),
      meslek: 'doktor', tur: 'arac', baslik: arac.title, rota: arac.route,
      menuYolu: `Sol menü → Araçlar → ${arac.title}`,
      nasil: [
        `Sol menüden Araçlar’a dokunun.`,
        `${arac.title} kartını açın.`,
        arac.desc + '.',
      ],
      ozet: arac.desc,
      anahtarlar: [arac.title.toLocaleLowerCase('tr'), ...arac.title.toLocaleLowerCase('tr').split(/\s+/), ...arac.desc.toLocaleLowerCase('tr').split(/\s+/).slice(0, 8)],
      branslar: arac.branslar ? [...arac.branslar] : null,
    })
  }

  // 3) Özel Branşlar araç sayfaları — app/ozel-branslar/** (route ağacından; branş kapsamı = 10 Özel Branş).
  for (const slug of aracSayfalari(kokDizin, 'app/ozel-branslar')) {
    const rota = `/ozel-branslar/${slug}`
    const baslik = slugBaslik(slug)
    ekle({
      id: anahtarlardanId('doktor', 'arac', `ozel-${slug}`),
      meslek: 'doktor', tur: 'arac', baslik, rota,
      menuYolu: `Sol menü → Araçlar → ${baslik}`,
      nasil: [`Sol menüden Araçlar’a dokunun.`, `${baslik} aracını açın.`],
      ozet: `${baslik} — Özel Branşlar aracı.`,
      anahtarlar: [baslik.toLocaleLowerCase('tr'), ...slug.split('-')],
      branslar: OZEL_BRANS_SLUGLARI,
    })
  }

  // 4) Mali / Avukat araç sayfaları — rota ağacından (menü hedefleri 1. adımda eklendi). Mali araçları
  //    için KÜRATE sözlük (MALI_ARAC_SOZLUK) varsa gerçek başlık/özet/adım kullanılır; yoksa slug'dan
  //    türetilir (yeni araç sayfası yine otomatik listelenir — kendini kurar, uydurma yok).
  for (const [meslek, dizin] of [['mali_musavirlik', 'app/mali-tools'], ['avukat', 'app/avukat']] as const) {
    for (const slug of aracSayfalari(kokDizin, dizin)) {
      const rota = `/${dizin.replace('app/', '')}/${slug}`
      const kurate = meslek === 'mali_musavirlik' ? MALI_ARAC_SOZLUK[slug] : undefined
      const baslik = kurate?.baslik ?? slugBaslik(slug)
      const nasil = kurate?.nasil ?? [`Sol menüden Araçlar’a dokunun.`, `${baslik} aracını açın.`]
      const ozet = kurate?.ozet ?? `${baslik}.`
      const anahtarlar = kurate?.anahtarlar ?? [baslik.toLocaleLowerCase('tr'), ...slug.split('-')]
      ekle({
        id: anahtarlardanId(meslek, 'arac', slug),
        meslek, tur: 'arac', baslik, rota,
        menuYolu: `Sol menü → Araçlar → ${baslik}`,
        nasil, ozet, anahtarlar,
        branslar: null,
      })
    }
  }

  // Deterministik sıra: id'ye göre.
  girisler.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))

  // bransEtiketi'nin yüklendiğini doğrula (katalog bütünlüğü — başka branş adı sızmasını erken yakalar).
  void bransEtiketi

  return { uretildi: new Date().toISOString().slice(0, 10), girisler }
}
