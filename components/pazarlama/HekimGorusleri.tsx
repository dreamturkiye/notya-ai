import { yayinlanabilirGorusler } from "@/lib/pazarlama/hekimGorusleri";

/**
 * SEO-2026-11 — doctor testimonials. Renders only consented entries from lib/pazarlama/hekimGorusleri.ts and NOTHING
 * while that list is empty (today). No rating, no Review / AggregateRating schema — standing rule (Kaan, 2026-11-29).
 */
export function HekimGorusleri({ brans }: { brans?: string } = {}) {
  const liste = yayinlanabilirGorusler().filter((g) => !brans || g.brans === brans);
  if (!liste.length) return null;
  return (
    <section className="bg-paper py-16 sm:py-20" aria-labelledby="hekim-gorusleri">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 id="hekim-gorusleri" className="font-display text-title font-medium">
          Hekimler ne diyor
        </h2>
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {liste.map((g) => (
            <li key={`${g.ad}-${g.onayTarihi}`} className="rounded-xl bg-cream p-6 shadow-border">
              <blockquote className="font-display text-lg italic leading-snug text-ink">“{g.metin}”</blockquote>
              <p className="mt-4 font-outfit text-sm text-ink-2">
                {g.ad} · {g.brans}
                {g.sehir ? ` · ${g.sehir}` : ""}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
