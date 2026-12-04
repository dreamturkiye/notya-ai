/**
 * NOTYA-YARDIM-01 (Kaan GO 2026-12-04, "build it immediately") — Ayşe'nin AYNI sohbet içindeki
 * uygulama rehberi / nasıl yapılır yeteneği. Ayrı bir asistan DEĞİL: doktor normal Ayşe sohbetine
 * "muayeneyi nasıl başlatırım?" yazar, anında, adım adım, ekrandaki gerçek menü adıyla cevap alır.
 *
 * Bilgi tabanı KENDİNİ KURAR: scripts/yardim-kb-uret.mts (prebuild'te çalışır) gerçek uygulamayı
 * tarar — app/** rota ağacı, sol menü (navKaynak), Araçlar kataloğu (doktorAraclari) ve rehber akışları —
 * ve lib/asistan/yardim/kb.uretilmis.json'u üretir. Yeni bir ekran/araç geldiği gün Ayşe onu bilir;
 * Ayşe yalnız GERÇEKTEN var olan ekran ve yolları anlatır (uydurma adım yok). Mesleğe (doktor / mali /
 * avukat) ve branşa (UI farklıysa) duyarlıdır.
 */

export type YardimMeslek = 'doktor' | 'mali_musavirlik' | 'avukat'

/** KB giriş türü: sol menü hedefi · araç · temel akış (nasıl yapılır). */
export type YardimTur = 'nav' | 'arac' | 'akis'

export interface YardimGirisi {
  /** Kararlı kimlik: "doktor:nav:randevular", "doktor:arac:erecete", "doktor:akis:muayene". */
  id: string
  meslek: YardimMeslek
  tur: YardimTur
  /** Ekrandaki gerçek ad ("Randevular", "e-Reçete Asistanı"). */
  baslik: string
  /** Gerçek rota ("/dashboard/doktor/randevular"). KB bunu uygulama rota ağacına karşı doğrular. */
  rota: string
  /** İnsan diliyle menü yolu ("Sol menü → Randevular", "Sol menü → Araçlar → e-Reçete Asistanı"). */
  menuYolu: string
  /** Somut, zorunlu adımlar (numaralandırılır). Her biri gerçek ad içerir. */
  nasil: string[]
  /** Ne işe yarar — tek cümle. */
  ozet: string
  /** Arama/eşleşme için takma adlar ve anahtar kelimeler (Türkçe-katlanmış karşılaştırılır). */
  anahtarlar: string[]
  /**
   * Branş kapsamı: null = tüm 40 branş (çekirdek). Dizi = yalnız bu branş slug'ları (branşa özel).
   * Branş sızması kuralı: branşa özel bir giriş başka branşa gösterilmez.
   */
  branslar: string[] | null
}

export interface YardimKb {
  /** Üretim zamanı damgası (bilgi amaçlı; eşitlik testi içeriğe bakar, bu alana değil). */
  uretildi: string
  girisler: YardimGirisi[]
}

/** Retrieval sonucu: giriş + güven skoru. */
export interface YardimEslesme {
  giris: YardimGirisi
  skor: number
}
