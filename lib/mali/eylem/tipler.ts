/**
 * MALI-DERYA-EYLEM-01 — Derya'nın eylem katmanının söz dağarı (Türkiye-only, mali domain).
 *
 * Doktor tarafındaki `core/eylemler` çerçevesinin BİREBİR aynı ilişki modeli: **Derya HAZIRLAR,
 * müşavir ONAYLAR.** Model hiçbir şeyi yazmaz; bir araç çağrısı yalnız bir `mali_eylem_onerileri`
 * taslağı üretir, müşavirin onay kartına dokunuşu `calistir`'ı çalıştırır. Ayşe'nin kliniği hastaya
 * (hasta) bağlıyken, burada özne MÜKELLEF'tir (müşteri). Alan/şema altyapısı doktor çerçevesinden
 * (domain-neutral) yeniden kullanılır; çatal (fork) yoktur.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import type { AlanTanimi, AlanTipi, Kademe } from '@/core/eylemler/types'
import { kartAlanlari } from '@/core/eylemler/types'
import type { ZodType } from '@/core/eylemler/z'
import { semaYap } from '@/core/eylemler/sema'

// Doktor çerçevesinden yeniden kullanılan domain-neutral tipler (fork değil, re-export).
export type { AlanTanimi, AlanTipi, Kademe }
export { kartAlanlari }

/** Mali alan köken türü (müşavir sözü esastır — kendi tipimiz, doktor kelimesiyle veri çatalı olmasın). */
export type MaliKaynak = 'musavir_soyledi' | 'dosyadan' | 'tahmin' | 'belirsiz'
export interface MaliAlanKaynak {
  kaynak: MaliKaynak
  /** `dosyadan` ise kaynak cümle. */
  alinti?: string | null
}

/** Hangi sohbet yüzeyi üretti. Sesli yüzey (ses-kilit) bu katmandan EYLEM sunmaz — ayrı, kilitli. */
export type MaliYuzey = 'sohbet' | 'not'
export type MaliOneriDurumu = 'taslak' | 'onaylandi' | 'vazgecildi' | 'suresi_doldu'

/** Sunucuda çözülen mükellef kimliği. Model çıktısından bir müşteri id'si asla buraya ulaşmaz. */
export interface MukellefOzeti {
  id: string
  ad: string
  vergiNo: string | null
  sirketTuru: string | null
}

export interface MaliEylemBaglami {
  /** Service-role client (no-store). Her sorgu `musavirId` ile kapsanmalı. */
  supabase: SupabaseClient
  musavirId: string
  /** Aktif mükellef — `musteri_olustur` dışındaki her eylem için zorunlu; yoksa null. */
  mukellef: MukellefOzeti | null
  /** Onaylanmakta olan öneri satırı (denetim bağı için). */
  oneriId: string
  /** Türkiye günü (Europe/Istanbul) yyyy-mm-dd. Mali Türkiye-only olduğundan sabit saat dilimi. */
  bugun: string
}

export interface MaliEylemSonucu {
  hedefTablo: string
  hedefId: string
  /** Yazımdan önceki satır — saf insert için null. */
  once?: Record<string, unknown> | null
  sonra: Record<string, unknown>
  /** Onay sonrası gösterilecek Türkçe derin bağlantı. */
  ilgiliSekme?: { etiket: string; yol: string }
}

export interface MaliEylemKaydiOzeti {
  hedefTablo: string
  hedefId: string
  once: Record<string, unknown> | null
  sonra: Record<string, unknown> | null
}

export interface MaliEylemTanimi<V = Record<string, unknown>> {
  /** Kararlı anahtar — model araç adı. snake_case, Türkçe. */
  anahtar: string
  etiket: string
  /** Modele araç açıklaması olarak verilir. */
  aciklama: string
  alanlar: readonly AlanTanimi[]
  /** Kaydedilmeden önce gerçek bir değer taşıması gereken alanlar. */
  zorunlu: readonly string[]
  kademe: Kademe
  /** Aktif mükellef gerektiriyor mu? `musteri_olustur` için false (mükellefi o yaratır). */
  mukellefGerekli: boolean
  /** `alanlar`'dan türetilir; her onayda sunucuda yeniden doğrulanır. */
  readonly sema: ZodType<V>
  /** ASIL yazım. UI formunun çağırdığı aynı paylaşılan yolu çağırmalı — ikinci yazım yolu yok. */
  calistir: (ctx: MaliEylemBaglami, veri: V) => Promise<MaliEylemSonucu>
  /** T1 için 24 saat içinde yumuşak geri alma. Yoksa geri alınamaz. */
  geriAl?: (ctx: MaliEylemBaglami, kayit: MaliEylemKaydiOzeti) => Promise<void>
  /** Eşdeğer kayıt zaten varsa Türkçe mesaj, yoksa null. */
  mukerrerKontrol?: (ctx: MaliEylemBaglami, veri: V) => Promise<string | null>
  /** Veri makul değilse (gelecekteki tarih vb.) Türkçe mesaj, yoksa null. */
  makullukKontrol?: (ctx: MaliEylemBaglami, veri: V) => string | null
}

/** `sema`'yı `alanlar`'dan türeten fabrika — elle ikinci bir kopya tutulmasını imkânsız kılar. */
export function maliEylemYap<V = Record<string, unknown>>(tanim: Omit<MaliEylemTanimi<V>, 'sema'>): MaliEylemTanimi<V> {
  return { ...tanim, sema: semaYap<V>(tanim.alanlar) }
}

export interface MaliEylemOnerisi {
  id: string
  musavir_id: string
  musteri_id: string | null
  eylem_anahtar: string
  veri: Record<string, unknown>
  alan_kaynaklari: Record<string, MaliAlanKaynak>
  eksik_alanlar: string[]
  kademe: Kademe
  durum: MaliOneriDurumu
  grup_id: string | null
  yuzey: MaliYuzey
  uyarilar: string[]
  created_at: string
  karar_at: string | null
}

/** İstemci karta gönderilen hazır taslak (kart saf bir renderer'dır). */
export interface MaliHazirOneri {
  id: string
  eylem_anahtar: string
  etiket: string
  kademe: Kademe
  veri: Record<string, unknown>
  alan_kaynaklari: Record<string, MaliAlanKaynak>
  eksik_alanlar: string[]
  uyarilar: string[]
  grup_id: string | null
  alanlar: readonly AlanTanimi[]
  zorunlu: readonly string[]
  created_at?: string
}

/** Mali Türkiye günü (Europe/Istanbul). */
export function maliBugun(simdi: Date = new Date()): string {
  return simdi.toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' })
}
