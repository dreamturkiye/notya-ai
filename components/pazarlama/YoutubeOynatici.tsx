"use client";

import { useState } from "react";

/**
 * SEO-2026-11 — click-to-load YouTube facade. First paint is a plain lazy <img> thumbnail and a button; the
 * youtube-nocookie iframe (≈ 1 MB of player JS) loads only after the visitor presses play, so the video never
 * weighs on LCP. The frame origin is allowed in the CSP (middleware.ts frame-src).
 */
export function YoutubeOynatici({ id, baslik, kucukResim }: { id: string; baslik: string; kucukResim: string }) {
  const [acik, setAcik] = useState(false);
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-ink shadow-border">
      {acik ? (
        <iframe
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={baslik}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setAcik(true)}
          className="group absolute inset-0 h-full w-full cursor-pointer"
          aria-label={`Videoyu oynat: ${baslik}`}
        >
          <img src={kucukResim} alt="" loading="lazy" decoding="async" width={480} height={360} className="h-full w-full object-cover opacity-90" />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-pine text-cream shadow-border transition-transform duration-150 group-hover:scale-105">
              <svg viewBox="0 0 24 24" className="ml-1 size-7" fill="currentColor" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
