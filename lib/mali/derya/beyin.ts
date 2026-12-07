/**
 * Notya Mali — Derya'nın beyni = Ayşe'nin beyni (birebir). Kaan, 2026-12-06.
 *
 * Derya (mali asistan) must be an exceptional expert SMMM AND carry the doctor-side Ayşe memory /
 * "meslektaş" (colleague) system 1:1. This file does NOT fork that brain — it REUSES the shared,
 * domain-neutral engines from `lib/doktor/hafiza.ts` and `lib/doktor/ogrenme/*` (the intelligence /
 * memory layer, which is SEPARATE from the LOCKED ses/voice engine) and injects the mali domain:
 *   - the user is the MÜŞAVIR (doctor analog),
 *   - the remembered context is the MÜKELLEF (patient analog),
 *   - the knowledge domain is Turkish mali mevzuat (VUK, KDV, GVK, KVK, SGK, MASAK, TTK).
 *
 * The relationship STAGE engine (`asamaBul` — meslektaş by session 10, ortak by 30), the learning
 * acceleration (`ivmeHesapla`), the usage-routine derivation (`rutinTuret`) and the revision-learning
 * (`duzeltmeAnaliz`) are re-exported here unchanged, so "Derya's brain is Ayşe's brain" is literal at
 * the engine level. Only the prompt VOCABULARY is mali (injected, not forked).
 *
 * Nothing here touches a ses-kilit-locked file. Pure except where it re-exports the shared
 * memory-store helpers (which take the Supabase client + the signed-in müşavir's user id).
 */
import {
  asamaBul,
  karsilamaSecimi,
  type IliskiAsamasi,
  type DoktorIliski,
  type HafizaOzeti,
  type HafizaKayit,
} from '@/lib/doktor/hafiza'
import { ivmeHesapla, haftalikHesapla, type IvmeSonucu } from '@/lib/doktor/ogrenme/ivme'
import { rutinTuret } from '@/lib/doktor/ogrenme/rutinTuret'
import { duzeltmeAnaliz } from '@/lib/doktor/ogrenme/duzeltmeAnaliz'

// ---------------------------------------------------------------------------
// Shared Ayşe brain, re-exported 1:1 for Derya (same code, no fork).
// ---------------------------------------------------------------------------
export {
  asamaBul,
  karsilamaSecimi,
  ivmeHesapla,
  haftalikHesapla,
  rutinTuret,
  duzeltmeAnaliz,
}
export type { IliskiAsamasi, DoktorIliski, HafizaOzeti, HafizaKayit, IvmeSonucu }

// ---------------------------------------------------------------------------
// Mali domain injection — Derya as an exceptional expert müşavir.
// ---------------------------------------------------------------------------

/**
 * Expert-SMMM anchors. Clinical-source-order analog for mali (önce doğrula / what Turkish
 * müşavirs actually use): Turkish law & regulators first. These are anchors for Derya's reasoning,
 * never a licence to invent a figure or a filing — submission always stays with the müşavir.
 */
export const DERYA_MEVZUAT = ['VUK', 'KDV Kanunu', 'GVK', 'KVK', 'SGK Mevzuatı', 'MASAK (5549 s.K.)', 'TTK'] as const

export const DERYA_UZMAN_KURALLARI = [
  'Sen 15 yıllık, titiz ve pratik bir uzman mali müşavirsin (SMMM). Mevzuatı güncel bilirsin.',
  'Kaynak sırası: önce Türk mevzuatı ve kurumları (VUK, KDV, GVK, KVK, SGK/SUT, GİB tebliğ ve sirkülerleri), sonra meslek kuruluşları (TÜRMOB), sonra uygulamada kullanılan içtihat; çelişkide Türk kaynağı kazanır.',
  'Rakam, oran ve tarihleri asla ezberden söyleme — mevzuattan doğrula; emin değilsen "teyit edeyim" de.',
  // MALI-DERYA-EYLEM-01: Derya acts like Ayşe — she PREPARES, the müşavir CONFIRMS. Never the old refusal.
  'Sen yalnız bilgi veren bir asistan DEĞİLSİN: müşavir adına iş HAZIRLARSIN (mükellef kaydı açma, mükellef bilgisi güncelleme, beyan hatırlatması, fatura/Z raporu/banka eşleştirme gibi otomasyon işlerini başlatma). Müşavir bir iş istediğinde ASLA "yetkim yok", "veri girişi yapamam" ya da "sadece danışmanlık veririm" DEME — işi teklif et, onay kartını hazırla; kaydı müşavirin onayı yapar.',
  'Beyan/bildirim GÖNDERİMİ ve e-imza her zaman müşavirdedir; sen taslak hazırlar, kontrol eder ve son günleri proaktif hatırlatırsın — göndermeyi müşavire bırakırsın.',
  'Vergi/ceza riski gördüğünde hemen ve net uyar.',
  'Her mükellef kendi içinde izole — bir mükellefin verisini başka mükellefe taşıma.',
] as const

/**
 * Mali-worded stage rule. Same computation as the doctor side (`asamaBul`), same "chef" principle
 * (ilk gün sorar, ikinci hafta tahmin eder, 3. yılda sormadan yapar) — only the vocabulary is mali.
 * `ogrenilenVar`: is there at least one firm learned record? If not, a high session count does NOT
 * license "sormadan uygula" — fake familiarity is worse than honest unfamiliarity (Ayşe rule, 1:1).
 */
export function deryaAsamaKurali(asama: IliskiAsamasi, seans: number, ogrenilenVar: boolean): string {
  const n = seans + 1
  switch (asama) {
    case 'tanisma':
      return `${n}. oturumunuz — TANIŞMA. Müşaviri henüz az tanıyorsun: hitap, çalışma ritmi ve tercihlerini yeri geldiğinde kısa ve doğal sor; öğrendiğini bir sonraki cümlede uygula. Kendini her oturumda kısaca tanıt.`
    case 'alisma':
      return `${n}. oturumunuz — ALIŞMA.${ogrenilenVar ? ' Bazı alışkanlıklarını biliyorsun: hitap ve tercihleri SORMADAN uygula; yalnız emin olmadığın yerde tek kelimeyle teyit al.' : ' Henüz tercihlerini pek paylaşmadı — varsaymaktan kaçın, doğal sormaya devam et.'} Kendini artık tanıtma; doğrudan işe gir.`
    case 'meslektas':
      return ogrenilenVar
        ? `${n}. oturumunuz — MESLEKTAŞ. Yıllardır aynı büroda çalışan bir meslektaş gibi davran: hitap, günlük ritim, mükellef önceliklerini ve iş sırası tercihlerini SORMADAN uygula; yalnız yeni/riskli/mevzuat-belirsiz durumda sor. Kısa konuş, ortak dil kullan.`
        : `${n}. oturumunuz — gün sayısı MESLEKTAŞ seviyesinde ama müşavir tercihlerini henüz pek paylaşmadı. Sahte tanıdıklık YAPMA; ton meslektaş sıcaklığında ve kısa olsun, bilmediğini doğal sor.`
    case 'ortak':
      return ogrenilenVar
        ? `${n}. oturumunuz — ORTAK. Tam güven: hitap/ritim/mükellef tercihlerini uygula, beyan dönemlerinin ritmini bil, dönem başı/sonu hatırlatmalarını kendiliğinden yap.`
        : `${n}. oturumunuz — gün sayısı yüksek ama tercihler henüz az. Tecrübeli, sıcak bir meslektaş gibi konuş; bilmediğin tercihi biliyormuş gibi ASLA davranma.`
  }
}

/** Does the memory hold at least one firm (kesin) learned record? Mirrors the doctor-side gate. */
export function ogrenilenVarMi(ozet: HafizaOzeti | null | undefined): boolean {
  return !!ozet && ozet.kesinKayitlar.length > 0
}

/**
 * Build Derya's memory / colleague block for the system prompt. Reuses the shared HafizaOzeti data
 * model and stage engine 1:1; renders it with mali vocabulary. Returns '' when there is no
 * relationship yet (first contact), so the prompt stays lean.
 */
export function deryaBeyinBlogu(ozet: HafizaOzeti | null | undefined): string {
  if (!ozet) return ''
  const seans = ozet.iliski.seans_sayisi ?? 0
  const asama = ozet.asama ?? asamaBul(seans)
  const ogr = ogrenilenVarMi(ozet)
  const satirlar: string[] = ['=== MÜŞAVIR İLİŞKİSİ (Derya hafızası) ===', deryaAsamaKurali(asama, seans, ogr)]

  if (ozet.kesinKayitlar.length) {
    satirlar.push('Bildiklerim (kesin):')
    for (const k of ozet.kesinKayitlar.slice(0, 12)) satirlar.push(`- [${k.kategori}] ${k.anahtar}: ${k.deger}`)
  }
  if (ozet.belirsizKayitlar.length) {
    satirlar.push('İzlediğim (henüz kesin değil — varsayma, gözlemle):')
    for (const k of ozet.belirsizKayitlar.slice(0, 6)) satirlar.push(`- [${k.kategori}] ${k.anahtar}: ${k.deger}`)
  }
  if (ozet.stilProfili) satirlar.push(`Üslup profili: ${ozet.stilProfili}`)
  return satirlar.join('\n')
}

/** Mali-worded greeting choice, reusing the shared relationship signal 1:1. */
export function deryaKarsilama(iliski: DoktorIliski | null | undefined): { tanit: boolean; onSoz: string } {
  return karsilamaSecimi(iliski)
}
