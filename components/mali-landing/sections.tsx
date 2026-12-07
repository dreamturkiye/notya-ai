import { JsonLd } from "@/components/doktor-landing/JsonLd";
import { sssYapisalVeri } from "@/lib/pazarlama/site";
import type {
  MaliUcluIcerik,
  MaliDeryaIcerik,
  MaliOtomasyonIcerik,
  MaliFisiltiIcerik,
  MaliOzellikIcerik,
  MaliGuvenIcerik,
  MaliFiyatIcerik,
  MaliSoru,
  MaliSonCagriIcerik,
} from "@/lib/mali/landingIcerik";
import { Arrow, OzellikIkon, Ses, Kibrit, Takvim, Fisilti as FisiltiIkon, Kalkan } from "./icons";

/* small shared heading block — a teal marker + a display H2 + an optional lede. */
function Baslik({
  etiket,
  baslik,
  lede,
  rozet,
  koyu,
}: {
  etiket: string;
  baslik: string;
  lede?: string;
  rozet?: string;
  koyu?: boolean;
}) {
  return (
    <div className="max-w-2xl">
      <div className="flex flex-wrap items-center gap-3">
        <span className="ml-marker">{etiket}</span>
        {rozet ? (
          <span className="ml-chip ml-chip--yakinda">{rozet}</span>
        ) : null}
      </div>
      <h2 className="ml-disp ml-h2 mt-5">{baslik}</h2>
      {lede ? <p className={`ml-lede mt-5 ${koyu ? "ml-c-dim" : "ml-c-slate"}`}>{lede}</p> : null}
    </div>
  );
}

/* ----------------------------------------------------------------------------- sihirli üçlü */
export function SihirliUclu({ c }: { c: MaliUcluIcerik }) {
  return (
    <section id="sihirli-uclu" className="ml-sec-paper scroll-mt-16 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Baslik etiket={c.etiket} baslik={c.baslik} lede={c.lede} />
        <div className="mt-14 grid gap-5 lg:grid-cols-3">
          {c.kartlar.map((k) => (
            <article key={k.id} className="ml-card ml-trio flex flex-col">
              <span className="ml-mono ml-c-teal" style={{ fontSize: "0.76rem", letterSpacing: "0.04em" }}>
                {k.etiket}
              </span>
              <h3 className="ml-disp ml-h3 mt-3">{k.baslik}</h3>
              <p className="ml-body ml-c-slate mt-3">{k.ozet}</p>
              <ol className="mt-6 flex flex-col gap-0" aria-label={k.etiket}>
                {k.adimlar.map((a, i) => (
                  <li key={a} className="relative flex items-center gap-3 pb-4 last:pb-0">
                    <span
                      className="ml-mono flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                      style={{
                        fontSize: "0.7rem",
                        background: "rgba(16,179,163,0.12)",
                        color: "var(--teal-deep)",
                      }}
                    >
                      {i + 1}
                    </span>
                    <span className="ml-small" style={{ color: "var(--ink-2)" }}>
                      {a}
                    </span>
                    {i < k.adimlar.length - 1 ? (
                      <span
                        aria-hidden="true"
                        className="absolute left-3 top-6 bottom-0 w-px"
                        style={{ background: "var(--line)" }}
                      />
                    ) : null}
                  </li>
                ))}
              </ol>
              <div className="ml-hairline mt-auto flex items-center gap-2 pt-5">
                <Arrow className="h-4 w-4 ml-c-teal" style={{ color: "var(--teal-deep)" }} />
                <span className="ml-mono" style={{ fontSize: "0.82rem", color: "var(--teal-deep)" }}>
                  {k.cikti}
                </span>
              </div>
            </article>
          ))}
        </div>
        <p className="ml-body ml-c-slate mt-8 max-w-2xl">{c.altNot}</p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------- Derya */
export function Derya({ c }: { c: MaliDeryaIcerik }) {
  const ikonlar = [Ses, Kibrit, Takvim];
  return (
    <section id="derya" className="ml-sec-navy-deep scroll-mt-16 py-20 sm:py-28">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-2 lg:gap-16">
        <div>
          <Baslik etiket={c.etiket} baslik={c.baslik} lede={c.lede} koyu />
          <ul className="mt-10 flex flex-col gap-6">
            {c.yetkinlikler.map((y, i) => {
              const I = ikonlar[i] ?? Ses;
              return (
                <li key={y.baslik} className="flex items-start gap-4">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                    style={{ background: "rgba(39,214,195,0.12)", color: "var(--teal-bright)" }}
                  >
                    <I className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="ml-disp" style={{ fontSize: "1.02rem" }}>
                      {y.baslik}
                    </div>
                    <p className="ml-body ml-c-dim mt-1">{y.metin}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* session 1 → session 10 */}
        <div className="flex flex-col gap-4">
          <DeryaSahne
            etiket={c.sahne.ilkEtiket}
            soru={c.sahne.ilkSoru}
            yanit={c.sahne.ilkYanit}
            musavir={c.musavirEtiket}
            derya={c.deryaEtiket}
          />
          <DeryaSahne
            etiket={c.sahne.onucEtiket}
            soru={c.sahne.onucSoru}
            yanit={c.sahne.onucYanit}
            musavir={c.musavirEtiket}
            derya={c.deryaEtiket}
            vurgu
            altNot={c.sahne.altNot}
          />
          <p className="ml-mono ml-c-dim" style={{ fontSize: "0.7rem" }}>
            {c.ornekNotu}
          </p>
        </div>
      </div>
    </section>
  );
}

function DeryaSahne({
  etiket,
  soru,
  yanit,
  musavir,
  derya,
  vurgu,
  altNot,
}: {
  etiket: string;
  soru: string;
  yanit: string;
  musavir: string;
  derya: string;
  vurgu?: boolean;
  altNot?: string;
}) {
  return (
    <div
      className="ml-card-navy"
      style={vurgu ? { borderColor: "rgba(39,214,195,0.5)" } : undefined}
    >
      <div className="ml-mono ml-c-dim" style={{ fontSize: "0.72rem", letterSpacing: "0.04em" }}>
        {etiket}
      </div>
      <p className="ml-body mt-3" style={{ color: "var(--on-navy)" }}>
        <span className="ml-c-dim">{musavir}: </span>
        {soru}
      </p>
      <p className="ml-body mt-2" style={{ color: vurgu ? "var(--teal-bright)" : "var(--on-navy)" }}>
        <span style={{ color: "var(--on-navy-dim)" }}>{derya}: </span>
        {yanit}
      </p>
      {altNot ? (
        <div className="ml-hairline-navy mt-4 pt-3">
          <span className="ml-mono" style={{ fontSize: "0.78rem", color: "var(--teal-bright)" }}>
            {altNot}
          </span>
        </div>
      ) : null}
    </div>
  );
}

/* --------------------------------------------------------------------------------- otomasyon */
export function Otomasyon({ c }: { c: MaliOtomasyonIcerik }) {
  return (
    <section id="otomasyon" className="ml-sec-paper2 scroll-mt-16 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Baslik etiket={c.etiket} baslik={c.baslik} lede={c.lede} rozet={c.yakindaRozet} />
        <div className="mt-14 grid gap-5 lg:grid-cols-3">
          {c.adimlar.map((a) => {
            const hazir = a.durum === "hazir";
            return (
              <article key={a.baslik} className="ml-card flex flex-col gap-3">
                <span className={`ml-chip ${hazir ? "ml-chip--hazir" : "ml-chip--yakinda"} self-start`}>
                  {hazir ? <span className="ml-dot" /> : null}
                  {hazir ? c.hazirEtiket : c.gelistiriliyorEtiket}
                </span>
                <h3 className="ml-disp ml-h3">{a.baslik}</h3>
                <p className="ml-body ml-c-slate">{a.metin}</p>
              </article>
            );
          })}
        </div>
        <div
          className="ml-card mt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-6"
          style={{ borderColor: "var(--line-strong)" }}
        >
          <div className="ml-mono shrink-0 ml-c-teal" style={{ fontSize: "0.82rem" }}>
            {c.simdiBaslik}
          </div>
          <p className="ml-body" style={{ color: "var(--ink-2)" }}>
            {c.simdiMetin}
          </p>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------------------------- fısıltı */
export function FisiltiBolum({ c }: { c: MaliFisiltiIcerik }) {
  return (
    <section id="fisilti" className="ml-sec-navy scroll-mt-16 py-20 sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-16">
        <div>
          <Baslik etiket={c.etiket} baslik={c.baslik} lede={c.lede} koyu />
          <p className="ml-mono ml-c-dim mt-8" style={{ fontSize: "0.82rem" }}>
            {c.altNot}
          </p>
        </div>
        <ul className="flex flex-col gap-3">
          {c.uyarilar.map((u) => (
            <li
              key={u.baslik}
              className="flex items-start gap-4 rounded-xl p-4"
              style={{ background: "rgba(255,255,255,0.03)", borderInlineStart: "2px solid var(--teal)" }}
            >
              <span className="mt-0.5 shrink-0" style={{ color: "var(--teal-bright)" }}>
                <FisiltiIkon className="h-5 w-5" />
              </span>
              <div>
                <div className="ml-disp" style={{ fontSize: "1rem", color: "var(--on-navy)" }}>
                  {u.baslik}
                </div>
                <p className="ml-small ml-c-dim mt-1">{u.metin}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------- özellik grid */
export function OzellikGrid({ c }: { c: MaliOzellikIcerik }) {
  return (
    <section id="ozellikler" className="ml-sec-paper scroll-mt-16 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Baslik etiket={c.etiket} baslik={c.baslik} lede={c.lede} />
        <div className="mt-14 grid gap-px overflow-hidden rounded-2xl sm:grid-cols-2 lg:grid-cols-3" style={{ background: "var(--line)" }}>
          {c.ozellikler.map((o) => (
            <article key={o.baslik} className="flex flex-col gap-3 bg-white p-7">
              <span style={{ color: "var(--teal-deep)" }}>
                <OzellikIkon ad={o.ikon} className="h-7 w-7" />
              </span>
              <h3 className="ml-disp ml-h3">{o.baslik}</h3>
              <p className="ml-body ml-c-slate">{o.metin}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------------------------- güven */
export function Guven({ c }: { c: MaliGuvenIcerik }) {
  return (
    <section className="ml-sec-paper2 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Baslik etiket={c.etiket} baslik={c.baslik} lede={c.lede} />
        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {c.maddeler.map((m) => (
            <div key={m.baslik} className="flex flex-col gap-3">
              <span style={{ color: "var(--teal-deep)" }}>
                <Kalkan className="h-6 w-6" />
              </span>
              <div className="ml-disp" style={{ fontSize: "1.02rem" }}>
                {m.baslik}
              </div>
              <p className="ml-small ml-c-slate">{m.metin}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------------------------- fiyat */
export function Fiyat({ c }: { c: MaliFiyatIcerik }) {
  return (
    <section id="fiyat" className="ml-sec-paper scroll-mt-16 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Baslik etiket={c.etiket} baslik={c.baslik} lede={c.lede} />
        <div className="mt-14 grid gap-5 lg:grid-cols-3">
          {c.planlar.map((p) => {
            const one = !!p.one;
            return (
              <article
                key={p.ad}
                className="ml-card flex flex-col"
                style={
                  one
                    ? { borderColor: "var(--teal)", borderWidth: 2, boxShadow: "0 24px 60px -36px rgba(16,179,163,0.5)" }
                    : undefined
                }
              >
                <div className="flex items-center justify-between">
                  <span className="ml-disp" style={{ fontSize: "1.1rem" }}>
                    {p.ad}
                  </span>
                  {one ? (
                    <span className="ml-chip ml-chip--hazir">
                      <span className="ml-dot" />
                      {c.oneCikanEtiket}
                    </span>
                  ) : null}
                </div>
                <div className="mt-5 flex items-baseline gap-1.5">
                  <span className="ml-disp ml-mono" style={{ fontSize: "2.5rem", lineHeight: 1 }}>
                    {p.fiyat}
                  </span>
                  <span className="ml-small ml-c-slate">{p.birim}</span>
                </div>
                <ul className="mt-6 flex flex-col gap-2.5">
                  {p.maddeler.map((m) => (
                    <li key={m} className="ml-body flex items-start gap-2.5" style={{ color: "var(--ink-2)" }}>
                      <svg
                        className="mt-1 h-3.5 w-3.5 shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="var(--teal-deep)"
                        strokeWidth="2.6"
                        aria-hidden="true"
                      >
                        <path d="m5 12 4 4 10-10" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      {m}
                    </li>
                  ))}
                </ul>
                <a
                  href={p.href}
                  className={`ml-btn mt-7 ${one ? "ml-btn--teal" : "ml-btn--ghost"}`}
                >
                  {c.baslaEtiket}
                  <Arrow className="h-4 w-4" />
                </a>
              </article>
            );
          })}
        </div>
        <p className="ml-small ml-c-slate mt-6">{c.not}</p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------ sss */
export function SSS({ sss, baslik }: { sss: readonly MaliSoru[]; baslik: string }) {
  return (
    <section id="sss" className="ml-sec-paper2 scroll-mt-16 py-20 sm:py-24">
      <JsonLd veri={sssYapisalVeri(sss)} />
      <div className="mx-auto max-w-3xl px-5 sm:px-8">
        <h2 className="ml-disp ml-h2">{baslik}</h2>
        <div className="ml-faq mt-10">
          {sss.map((m) => (
            <details key={m.soru} className="ml-hairline py-5">
              <summary className="flex items-center justify-between gap-4">
                <span className="ml-disp" style={{ fontSize: "1.05rem" }}>
                  {m.soru}
                </span>
                <span className="ml-faq-sign ml-mono shrink-0" style={{ fontSize: "1.2rem" }} aria-hidden="true">
                  +
                </span>
              </summary>
              <p className="ml-body ml-c-slate mt-3 max-w-2xl">{m.cevap}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------------------- son çağrı */
export function SonCagri({ c }: { c: MaliSonCagriIcerik }) {
  return (
    <section className="ml-sec-navy-deep py-24 sm:py-32">
      <div className="mx-auto max-w-3xl px-5 text-center sm:px-8">
        <h2 className="ml-disp ml-h2">
          {c.baslik} <span style={{ color: "var(--teal-bright)" }}>{c.baslikVurgu}</span>
        </h2>
        <p className="ml-lede ml-c-dim mx-auto mt-6 max-w-xl">{c.lede}</p>
        <div className="mt-9 flex justify-center">
          <a href={c.birincil.href} className="ml-btn ml-btn--teal">
            {c.birincil.etiket}
            <Arrow className="h-4 w-4" />
          </a>
        </div>
        <p className="ml-mono ml-c-dim mt-6" style={{ fontSize: "0.76rem" }}>
          {c.not}
        </p>
      </div>
    </section>
  );
}
