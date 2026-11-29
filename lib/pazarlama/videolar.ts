/**
 * SEO-2026-11 — Notya's YouTube videos, one list for /videolar, the home page, feature pages and VideoObject schema.
 *
 * Only videos with a real YouTube id go here. The "Notya Nasıl Yapılır?" how-to series is linked as a playlist
 * until each video's id is added below (docs/OPEN-COMMITMENTS.md SEO-2026-11-VIDEO). `yuklemeTarihi` is the
 * YouTube upload date (YYYY-MM-DD) as YouTube Studio shows it — leave it null rather than guess: Google needs it
 * for the video rich result, and a wrong date is worse than a missing one.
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
  id: "nyk3j5VW8lA",
  baslik: "Notya | Hekimlerin Akıllı Meslektaşı: Muayene Biter, Not Hazırdır",
  aciklama:
    "Notya ile bir muayenehane günü: randevu takviminden muayeneye, muayene notundan hastanın Sağlığım sayfasına kadar tek akış. Gerçek uygulama ekranlarıyla.",
  yuklemeTarihi: null,
  sayfa: "/videolar",
};

export const VIDEOLAR: readonly Video[] = [TANITIM_VIDEOSU];

/** "Notya Nasıl Yapılır?" playlist, as given by Kaan (2026-11-29). */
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
