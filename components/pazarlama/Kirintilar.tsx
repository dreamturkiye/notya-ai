import { JsonLd } from "@/components/doktor-landing/JsonLd";
import { kirintiYapisalVeri, type Kirinti } from "@/lib/pazarlama/site";

/** SEO-2026-11 — visible breadcrumb trail + the matching BreadcrumbList JSON-LD (same items, so the two never disagree). */
export function Kirintilar({ kirintilar }: { kirintilar: Kirinti[] }) {
  const tum: Kirinti[] = [{ ad: "Ana sayfa", yol: "/doktor" }, ...kirintilar];
  return (
    <>
      <JsonLd veri={kirintiYapisalVeri(kirintilar)} />
      <nav aria-label="Konum" className="font-outfit text-xs text-ink-muted">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {tum.map((k, i) => (
            <li key={k.yol} className="flex items-center gap-2">
              {i > 0 ? <span aria-hidden="true">/</span> : null}
              {i === tum.length - 1 ? (
                <span aria-current="page" className="text-ink-2">
                  {k.ad}
                </span>
              ) : (
                <a href={k.yol} className="hover:text-ink">
                  {k.ad}
                </a>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}
