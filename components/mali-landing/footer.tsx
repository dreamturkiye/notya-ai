import Image from "next/image";
import type { MaliFooterIcerik } from "@/lib/mali/landingIcerik";

/**
 * NOTYA-MALI-LANDING-2026 — footer for the mali landing, in the brand's navy ground. Scoped to
 * `.ml-lp`; independent of the doctor footer.
 */
export function MaliFooter({ c }: { c: MaliFooterIcerik }) {
  const yil = new Date().getFullYear();
  return (
    <footer className="ml-sec-navy">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_2fr]">
          <div>
            <Image src={c.logoSrc} alt={c.marka} width={168} height={44} className="h-10 w-auto" />
            <p className="ml-body ml-c-dim mt-5 max-w-xs">{c.tagline}</p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {c.sutunlar.map((s) => (
              <div key={s.baslik}>
                <div className="ml-mono ml-c-dim" style={{ fontSize: "0.72rem", letterSpacing: "0.06em" }}>
                  {s.baslik}
                </div>
                <ul className="mt-4 flex flex-col gap-2.5">
                  {s.baglantilar.map((b) => (
                    <li key={b.etiket + b.href}>
                      <a href={b.href} className="ml-body ml-navlink" style={{ color: "var(--on-navy)" }}>
                        {b.etiket}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="ml-hairline-navy mt-14 flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="ml-small ml-c-dim">{c.altNot}</p>
          <p className="ml-mono ml-c-dim" style={{ fontSize: "0.72rem" }}>
            © {yil} {c.marka}
          </p>
        </div>
      </div>
    </footer>
  );
}
