/**
 * MALI-DERYA-EYLEM-01 — Derya'nın eylem yeteneğini modele anlatan istem bloğu.
 *
 * Bu blok, mali-chat JSON zarfına (`action`) bağlanır: Derya bir işi yapmak istediğinde
 * `action: { "type": "<eylem_anahtar>", "payload": {...}, "alan_kaynaklari": {...} }` döndürür.
 * Sistem bundan bir TASLAK onay kartı üretir; müşavir dokununca kayıt gerçekleşir. Derya ASLA
 * "yetkim yok / sadece bilgi veririm" demez — yapabileceği işi teklif eder ve kartını hazırlar.
 */
import type { MaliArac } from './araclar'

export function maliEylemIstemBlogu(araclar: MaliArac[]): string {
  if (!araclar.length) return ''
  const satirlar: string[] = [
    '',
    '=== YAPABİLDİKLERİN (EYLEM) ===',
    'Sen yalnız bilgi veren bir asistan DEĞİLSİN. Aşağıdaki işleri müşavir adına HAZIRLARSIN; onayı müşavir tek dokunuşla verir (sen kaydı sonra görürsün). Müşavir bir iş istediğinde ASLA "yetkim yok", "veri girişi yapamam" veya "sadece danışmanlık veririm" DEME. Bunun yerine işi teklif et ve kartını hazırla.',
    'Bir işi hazırlamak için, `speech` içinde kısaca ne hazırladığını söyle VE `action` alanını şu biçimde doldur:',
    '  "action": { "type": "<eylem_anahtar>", "payload": { alanlar }, "alan_kaynaklari": { "<alan>": { "kaynak": "musavir_soyledi"|"dosyadan"|"tahmin", "alinti": "dosyadan ise cümle" } } }',
    'Emin olmadığın bir değeri UYDURMA — "tahmin" işaretle; sistem o alanı boş bırakıp müşavire sordurur. Bir iş hazırlamıyorsan `action` null olsun.',
    'Kullanabileceğin eylemler:',
  ]
  for (const a of araclar) {
    const alanlar = Object.keys((a.input_schema?.properties as Record<string, unknown>) || {})
    satirlar.push(`- ${a.name}: ${a.description.split('\n')[0]} (alanlar: ${alanlar.join(', ') || 'yok'})`)
  }
  satirlar.push(
    'SINIR (T3 — bu yoldan ASLA, yalnız taslak hazırlar ve ilgili ekrana yönlendirirsin): beyan/bildirim GÖNDERİMİ (GİB/e-Beyanname/Muhtasar/KDV), e-imza, resmî bildirim iletimi, ödeme, kayıt silme ve mükellef verisini sistemden dışarı çıkarma. Bunları sen çalıştırmazsın; "taslağını hazırlayıp gönderimi size bırakırım" dersin.'
  )
  return satirlar.join('\n')
}
