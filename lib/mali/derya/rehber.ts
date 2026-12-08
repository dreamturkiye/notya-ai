/**
 * NOTYA-MALI-REHBER-01 — Derya'nın uygulama rehberi (nasıl yapılır / nerede) köprüsü.
 *
 * Reuse, fork DEĞİL: "nasıl yapılır" niyeti ve grounded cevap üretimi doktor tarafındaki kendini kuran
 * yardım katmanından (lib/asistan/yardim/*) gelir. Bu dosya yalnız mali domaine iki küçük şey verir:
 *   1) `maliYardimNiyeti` — mali uygulama sözleriyle ayarlı niyet kapısı (yardim/niyet.ts'te),
 *   2) `maliNavRehberBlogu` — LLM'in borderline bir nav sorusunu kaçırdığında gerçek menü yolunu
 *      PROSE içinde doğru söyleyebilmesi için derlenmiş, GERÇEK (KB'den) menü-rota listesi.
 *
 * `maliNavRehberBlogu` KB'den türetilir (uydurma yol yok) ve yalnızca mali `nav` girişlerini özetler;
 * yapısal go-button yine deterministik yardım yolundan (eylemYonlendirme) gelir.
 */
import { yardimGirisleri } from '@/lib/asistan/yardim/kb'

export { maliYardimNiyeti } from '@/lib/asistan/yardim/niyet'

let _blok: string | null = null

/** Mali sol-menü hedeflerinin KÜRATE (KB) listesi: "Başlık → rota". LLM prose'u için grounded referans. */
export function maliNavRehberBlogu(): string {
  if (_blok !== null) return _blok
  const navlar = yardimGirisleri('mali_musavirlik').filter((g) => g.tur === 'nav')
  if (!navlar.length) { _blok = ''; return _blok }
  const satirlar = navlar.map((g) => `- ${g.baslik}: ${g.rota}`)
  _blok = [
    '=== UYGULAMA MENÜSÜ (gerçek yollar — nav sorusunda bu adları/rotaları kullan, uydurma) ===',
    'Kullanıcı "nereden / nasıl yaparım / nerede" diye sorarsa yalnız aşağıdaki gerçek menü adlarını söyle;',
    'ekranda ayrıca tıklanabilir bir "götür" düğmesi çıkar.',
    // NOTYA-AYSE-SES-GERI-01 (Kaan, 2026-12-08): burada yazmayan bir ayar yolu/menü/buton/özellik UYDURMA.
    'Aşağıda olmayan bir ekranı, ayarı ya da özelliği ASLA uydurma; yoksa ya da emin değilsen "bunu not aldım,',
    'ekibe öneri olarak iletiyorum" de. Uygulamayla ilgili bir dilek/şikâyet geri bildirimdir: adım verme,',
    'yalnız aldığını onayla. Bu kısıt yalnız uygulama sorularınadır; mevzuat/mali cevaplar etkilenmez.',
    ...satirlar,
  ].join('\n')
  return _blok
}
