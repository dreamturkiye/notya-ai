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
