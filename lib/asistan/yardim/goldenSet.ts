/**
 * NOTYA-YARDIM-01 — altın küme: temsilî Türkçe "nasıl yapılır" soruları ve beklenen KB girişi.
 * golden.test.ts bunları yürütür: retrieval doğru girişi bulmalı ve cevap gerçek menü yolunu içermeli
 * (uydurma yok). Yeni bir yetenek geldiğinde buraya temsilî bir EN + TR soru eklenir (bkz. CLAUDE.md
 * Mia disiplini — burada ürün Türkçe olduğundan sorular Türkçe).
 */
export interface GoldenSoru {
  soru: string
  specialty?: string | null
  /** Beklenen birincil KB giriş id'si. */
  beklenenId: string
}

export const GOLDEN_DOKTOR: GoldenSoru[] = [
  { soru: 'Muayeneyi nasıl başlatırım?', beklenenId: 'doktor:akis:muayene' },
  { soru: 'Yeni muayeneye nereden başlıyorum', beklenenId: 'doktor:akis:muayene' },
  { soru: 'Hasta portalını hastaya nasıl veririm?', beklenenId: 'doktor:akis:hasta-portali' },
  { soru: 'Sağlığım portalını nasıl paylaşırım', beklenenId: 'doktor:akis:hasta-portali' },
  { soru: 'Randevuyu nereden oluştururum?', beklenenId: 'doktor:akis:randevu-olustur' },
  { soru: 'Yeni hasta nasıl eklerim?', beklenenId: 'doktor:akis:hasta-ekle' },
  { soru: 'Notu nasıl onaylarım?', beklenenId: 'doktor:akis:not-onay' },
  { soru: 'e-Reçeteyi nasıl yazarım?', beklenenId: 'doktor:akis:recete' },
  { soru: 'Gelen belgeleri nerede görürüm?', beklenenId: 'doktor:nav:gelen-belgeler' },
  { soru: 'Mesaj nasıl gönderirim?', beklenenId: 'doktor:nav:mesajlar' },
  { soru: 'Ayarları nereden değiştiririm?', beklenenId: 'doktor:nav:ayarlar' },
  { soru: 'Raporları nerede görürüm?', beklenenId: 'doktor:nav:raporlar' },
  { soru: 'Kaynak kütüphanesi nerede?', beklenenId: 'doktor:nav:kaynaklar' },
  { soru: 'Hedef boy aracını nasıl açarım?', specialty: 'pediatri', beklenenId: 'doktor:arac:hedef-boy' },
  { soru: 'Epikriz nasıl oluştururum?', beklenenId: 'doktor:arac:epikriz' },
]

/** MALİ — Derya rehberi: temsilî "nasıl yapılır / nerede" soruları ve beklenen KB girişi. */
export const GOLDEN_MALI: GoldenSoru[] = [
  { soru: 'Yeni müşteri nasıl eklerim?', beklenenId: 'mali_musavirlik:akis:musteri-ekle' },
  { soru: 'Yeni mükellef nereden açılıyor', beklenenId: 'mali_musavirlik:akis:musteri-ekle' },
  { soru: 'Belgeyi nereden yüklerim?', beklenenId: 'mali_musavirlik:akis:belge-yukle' },
  { soru: 'Müşteri portalını mükellefe nasıl veririm?', beklenenId: 'mali_musavirlik:akis:portal-ver' },
  { soru: 'Hatırlatmayı nasıl kurarım?', beklenenId: 'mali_musavirlik:nav:mali-hatirlatma' },
  { soru: 'Banka mutabakatını nerede yaparım?', beklenenId: 'mali_musavirlik:akis:mutabakat-yap' },
  { soru: 'İşlem kartlı sohbet nerede?', beklenenId: 'mali_musavirlik:nav:mali-sohbet' },
  { soru: 'Araçlar nerede?', beklenenId: 'mali_musavirlik:nav:mali-araclar' },
  { soru: 'Beyan takvimini nerede görürüm?', beklenenId: 'mali_musavirlik:nav:mali-takvim' },
  { soru: 'MASAK analizini nerede yaparım?', beklenenId: 'mali_musavirlik:arac:masak' },
  { soru: 'Ekip kullanıcısını nereden eklerim?', beklenenId: 'mali_musavirlik:akis:ekip-davet' },
  { soru: 'Ayarları nereden açarım?', beklenenId: 'mali_musavirlik:nav:mali-ayarlar' },
  { soru: 'Arşive nereden ulaşırım?', beklenenId: 'mali_musavirlik:nav:mali-arsiv' },
]
