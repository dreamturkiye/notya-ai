/**
 * ESTETIK-CERRAHI-KAYNAK-01 — Estetik cerrahi klinik kaynak sırası (Türkiye önceliği). SAF veri.
 *
 * Kaynak sırası (Kaan, 2026-11-26 — "Türk hekimlerin kullandığı + devlet kuralları"):
 *   1) Türk mevzuatı / düzenleyici: SB Ayakta Teşhis ve Tedavi Yönetmeliği, SB cerrahi güvenlik,
 *      Hasta Hakları Yönetmeliği, TİTCK (implant/ürün), KVKK (fotoğraf).
 *   2) Türk uzmanlık dernekleri: TPRECD (Türk Plastik Rekonstrüktif ve Estetik Cerrahi Derneği), EPCD.
 *   3) Türk hekimlerin fiilen kullandığı uluslararası kaynaklar (en güncel baskı):
 *      ASPS / ASAPS (ABD), ISAPS, WHO Cerrahi Güvenlik Kontrol Listesi.
 *   4) Ders kitapları (yalnız derinlik).
 *
 * "Always go with the latest edition" (Kaan, 2026-11-17): baskı YILI burada YAZILMAZ — merkezî
 * protokol kütüphanesine (lib/kaynaklar/protokolKutuphanesi) ancak hekim/araştırma doğrulamasıyla,
 * sürüm yılıyla eklenir (OPEN-COMMITMENTS: ESTETIK-CERRAHI-PROTOKOL). Çakışmada Türk kaynağı kazanır.
 */

export type KaynakHalkasi = 'mevzuat' | 'dernek' | 'uluslararasi' | 'kitap'

export type EstetikKaynak = {
  halka: KaynakHalkasi
  ad: string
  not: string
}

export const ESTETIK_CERRAHI_KAYNAKLARI: ReadonlyArray<EstetikKaynak> = [
  {
    halka: 'mevzuat',
    ad: 'SB Ayakta Teşhis ve Tedavi Yapılan Özel Sağlık Kuruluşları Hakkında Yönetmelik',
    not: 'Elektif işlemde soğuma süresi, bilgilendirilmiş onam, kayıt ve muhafaza — en güncel resmî metin.',
  },
  {
    halka: 'mevzuat',
    ad: 'Hasta Hakları Yönetmeliği (m.26 — bilgilendirilmiş onam, iki nüsha)',
    not: 'Yazılı onam iki nüsha: biri hastada, biri dosyada.',
  },
  {
    halka: 'mevzuat',
    ad: 'SB ameliyathane / cerrahi güvenlik düzenlemeleri (ayaktan elektif)',
    not: 'Cerrahi güvenlik kontrol listesi ve ayaktan elektif cerrahi koşulları.',
  },
  {
    halka: 'mevzuat',
    ad: 'TİTCK — implant / tıbbi cihaz ve ürün güvenliği',
    not: 'İmplant seçimi ve ürün bilgisi hekimde; sistem seçim/doz yazmaz.',
  },
  {
    halka: 'mevzuat',
    ad: 'KVKK — klinik fotoğraf için açık rıza',
    not: 'Önce/sonra fotoğraf ve planlama görüntüsü için ayrı yazılı rıza; hekimin kendi hasta dosyasında.',
  },
  {
    halka: 'dernek',
    ad: 'Türk Plastik Rekonstrüktif ve Estetik Cerrahi Derneği (TPRECD) — etik ve hasta güvenliği',
    not: 'Türkiye estetik cerrahi pratiğinin birincil dernek otoritesi.',
  },
  {
    halka: 'dernek',
    ad: 'Estetik Plastik Cerrahi Derneği (EPCD) — rino / meme / lipo izlem pratiği',
    not: 'Ayaktan estetik cerrahi izlem ve hasta güvenliği önerileri.',
  },
  {
    halka: 'uluslararasi',
    ad: 'ASPS / ASAPS — plastik ve estetik cerrahi uygulama danışmanlıkları (en güncel baskı)',
    not: 'Türk hekimlerin de izlediği uluslararası uygulama rehberleri; derinlik kaynağı.',
  },
  {
    halka: 'uluslararasi',
    ad: 'ISAPS — uluslararası estetik cerrahi güvenlik ve uygulama standartları (en güncel baskı)',
    not: 'Uluslararası estetik cerrahi derneği; hasta güvenliği ve VTE profilaksisi gibi konularda derinlik.',
  },
  {
    halka: 'uluslararasi',
    ad: 'WHO Güvenli Cerrahi Kontrol Listesi (en güncel baskı)',
    not: 'Ameliyat öncesi güvenlik kontrol listesi — ayaktan elektif cerrahide de uygulanır.',
  },
]

export function kaynakOzet(): string {
  return 'Kaynak sırası: SB mevzuatı → TPRECD / EPCD → ASPS/ASAPS, ISAPS, WHO (en güncel baskı). Çakışmada Türk kaynağı kazanır.'
}

export function kaynaklar(halka?: KaynakHalkasi): ReadonlyArray<EstetikKaynak> {
  return halka ? ESTETIK_CERRAHI_KAYNAKLARI.filter((k) => k.halka === halka) : ESTETIK_CERRAHI_KAYNAKLARI
}
