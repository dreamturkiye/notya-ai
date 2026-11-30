/**
 * SEO-2026-11 — Notya's YouTube videos, one list for /videolar, the home page, feature pages and VideoObject schema.
 *
 * Only videos with a real YouTube id go here. IDs and upload dates were read from YouTube Studio on 2026-11-29
 * (intro + the 10 "Notya Nasıl Yapılır?" videos). `yuklemeTarihi` is the YouTube publish date (YYYY-MM-DD) as
 * Studio shows it — leave it null rather than guess: Google needs it for the video rich result, and a wrong date
 * is worse than a missing one. `sayfa` is the notya.io page the video belongs to; a feature page shows its own
 * how-to video (sayfaVideosu), everything is listed on /videolar.
 */
import { mutlak } from "./site";

export type Video = {
  id: string;
  baslik: string;
  aciklama: string;
  /** YouTube upload date, YYYY-MM-DD; null until confirmed in YouTube Studio. */
  yuklemeTarihi: string | null;
  /** The notya.io page this video belongs to (for VideoObject.url and the /videolar card link). */
  sayfa: string;
};

export const TANITIM_VIDEOSU: Video = {
  id: "7q7HCNkEot0",
  baslik: "Notya | Hekimlerin Akıllı Meslektaşı: Muayene Biter, Not Hazırdır",
  aciklama:
    "Notya ile bir muayenehane günü: randevu takviminden muayeneye, muayene notundan hastanın Sağlığım sayfasına kadar tek akış. Gerçek uygulama ekranlarıyla.",
  yuklemeTarihi: "2026-11-30",
  sayfa: "/videolar",
};

/** "Notya Nasıl Yapılır?" — order as in the YouTube playlist. */
export const NASIL_YAPILIR_VIDEOLARI: readonly Video[] = [
  {
    id: "pvQtV2IbqUE",
    baslik: "İlk muayene notunuz: kayıttan onaya",
    aciklama: "Muayeneyi kaydedin, Notya muayene notunu hazırlasın; okuyun, düzeltin ve onaylayın. İlk notun baştan sona akışı.",
    yuklemeTarihi: "2026-11-22",
    sayfa: "/ozellikler/muayene-notu",
  },
  {
    id: "fYKmh8f-d3I",
    baslik: "Hesap açma ve ilk 10 dakika",
    aciklama: "Notya hesabını açın, branşınızı ve muayenehane bilgilerinizi girin; ilk 10 dakikada hazır olun.",
    yuklemeTarihi: "2026-11-22",
    sayfa: "/videolar",
  },
  {
    id: "3lxuMxWOFHA",
    baslik: "Ayşe'ye sesli soru sorma",
    aciklama: "Muayene sırasında Ayşe'ye sesli soru sorun: ilaç dozu, kılavuz önerisi, hastanın dosyasındaki bilgi.",
    yuklemeTarihi: "2026-11-22",
    sayfa: "/videolar",
  },
  {
    id: "-AKSCdzMq7k",
    baslik: "Randevu takvimi ve hasta bilgi formu",
    aciklama: "Randevuları takvimde yönetin, hastaya muayene öncesi bilgi formunu gönderin; yanıtlar muayeneye hazır gelsin.",
    yuklemeTarihi: "2026-11-22",
    sayfa: "/ozellikler/randevu-ve-hasta-bilgi-formu",
  },
  {
    id: "xI2CPc1uemk",
    baslik: "Belge ekleme: tahlil, USG, röntgen",
    aciklama: "Tahlil sonucu, USG ve röntgen raporlarını hastanın dosyasına ekleyin; muayene notunda kullanın.",
    yuklemeTarihi: "2026-11-22",
    sayfa: "/ozellikler/belge-ekleme",
  },
  {
    id: "owopQeC6fDc",
    baslik: "Reçete ve MBYS/Medula'ya kopyalama",
    aciklama: "Reçeteyi Notya'da hazırlayın, MBYS ve Medula'ya kopyalayıp yapıştırın; aynı bilgiyi iki kez yazmayın.",
    yuklemeTarihi: "2026-11-22",
    sayfa: "/ozellikler/recete-ve-mbys",
  },
  {
    id: "A0XVJU6Faq0",
    baslik: "Notya sizi nasıl öğrenir?",
    aciklama: "Notlarınızda yaptığınız düzeltmelerden yazım tarzınızı öğrenir; her muayenede not size daha çok benzer.",
    yuklemeTarihi: "2026-11-22",
    sayfa: "/videolar",
  },
  {
    id: "bSQu1n1lYt0",
    baslik: "Konsültasyon isteme",
    aciklama: "Bir meslektaşınızdan konsültasyon isteyin; hastanın ilgili bilgisi isteğe eklenmiş olarak gitsin.",
    yuklemeTarihi: "2026-11-22",
    sayfa: "/ozellikler/konsultasyon",
  },
  {
    id: "t4uD4pyMx2Y",
    baslik: "Hasta Portalı (Sağlığım)",
    aciklama: "Hastanız Sağlığım sayfasında randevusunu, onaylanmış önerilerinizi ve ölçümlerini görür; siz takipte kalırsınız.",
    yuklemeTarihi: "2026-11-22",
    sayfa: "/ozellikler/hasta-portali",
  },
  {
    id: "IfJ1kDylzPs",
    baslik: "Fısıltı: Notya fısıldıyor",
    aciklama: "Muayene sırasında gözden kaçabilecek bir noktayı Notya ekranın köşesinde kısa bir notla hatırlatır.",
    yuklemeTarihi: "2026-11-23",
    sayfa: "/videolar",
  },
];

export const VIDEOLAR: readonly Video[] = [TANITIM_VIDEOSU, ...NASIL_YAPILIR_VIDEOLARI];

/** The how-to video that belongs to a feature page, if there is one. */
export function sayfaVideosu(yol: string): Video | undefined {
  return NASIL_YAPILIR_VIDEOLARI.find((v) => v.sayfa === yol);
}

/** "Notya Nasıl Yapılır?" playlist (link checked in YouTube Studio, 2026-11-29). */
export const NASIL_YAPILIR_LISTESI = {
  baslik: "Notya Nasıl Yapılır?",
  url: "https://www.youtube.com/playlist?list=PLLfv3w0VfEGo",
} as const;

export function videoKucukResim(id: string): string {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export function videoGomme(id: string): string {
  return `https://www.youtube-nocookie.com/embed/${id}`;
}

export function videoIzle(id: string): string {
  return `https://www.youtube.com/watch?v=${id}`;
}

/** VideoObject JSON-LD. uploadDate only when it is known (see the header). */
export function videoYapisalVeri(v: Video, sayfaYolu?: string): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: v.baslik,
    description: v.aciklama,
    thumbnailUrl: [videoKucukResim(v.id), `https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg`],
    embedUrl: videoGomme(v.id),
    contentUrl: videoIzle(v.id),
    url: mutlak(sayfaYolu ?? v.sayfa),
    inLanguage: "tr",
    ...(v.yuklemeTarihi ? { uploadDate: v.yuklemeTarihi } : {}),
    publisher: { "@type": "Organization", name: "Notya", url: mutlak("/doktor") },
  };
}
