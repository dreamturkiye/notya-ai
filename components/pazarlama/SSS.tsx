import { JsonLd } from "@/components/doktor-landing/JsonLd";
import { sssYapisalVeri, type SssMaddesi } from "@/lib/pazarlama/site";

/**
 * SEO-2026-11 — on-page FAQ + FAQPage JSON-LD built from the SAME list (Google only accepts FAQ markup for questions
 * visible on the page). Native <details>: no client JavaScript.
 */
export function SSS({ sss, baslik = "Sık sorulan sorular" }: { sss: readonly SssMaddesi[]; baslik?: string }) {
  if (!sss.length) return null;
  return (
    <section id="sss" className="scroll-mt-16 bg-paper-2 py-16 sm:py-20">
      <JsonLd veri={sssYapisalVeri(sss)} />
      <div className="mx-auto max-w-4xl px-5 sm:px-8">
        <h2 className="font-display text-title font-medium">{baslik}</h2>
        <div className="mt-8 divide-y divide-line border-y border-line">
          {sss.map((m) => (
            <details key={m.soru} className="group py-5">
              <summary className="cursor-pointer list-none font-outfit text-base font-medium text-ink">
                <span className="mr-2 text-pine group-open:hidden" aria-hidden="true">+</span>
                <span className="mr-2 hidden text-pine group-open:inline" aria-hidden="true">–</span>
                {m.soru}
              </summary>
              <p className="mt-3 max-w-3xl font-outfit text-sm leading-relaxed text-ink-2">{m.cevap}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
