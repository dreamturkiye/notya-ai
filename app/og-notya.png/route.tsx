/**
 * SEO-2026-11 — the one social preview card of the marketing site (Open Graph / Twitter), 1200×630, rendered once at
 * build time (force-static) and served as /og-notya.png. Same cream/pine family as the earlier /doktor card
 * (NOTYA-DOKTOR-SEO-01), now with the brand line instead of "yapay zekâ" (Kaan, 2026-11-20). Text is set in the embedded
 * Lora subset (lib/portal/markaFont.ts) because next/og's default face has no Ş / Ğ / İ / ı.
 */
import { ImageResponse } from "next/og";
import { markaFontu, MARKA_FONT_ADI } from "@/lib/portal/markaFont";

export const dynamic = "force-static";
export const runtime = "nodejs";

const R = { cream: "#f4eee3", paper: "#faf6ee", ink: "#3b2e24", muted: "#8b7d70", pine: "#2f4334", gold: "#d4c196" };

export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: `linear-gradient(165deg, ${R.paper} 0%, ${R.cream} 55%, #ebe3d4 100%)`,
          fontFamily: MARKA_FONT_ADI,
        }}
      >
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 8, background: R.gold, opacity: 0.85 }} />
        <div style={{ display: "flex", fontSize: 140, fontWeight: 500, color: R.pine, letterSpacing: "-0.04em" }}>
          notya
        </div>
        <div style={{ display: "flex", marginTop: 20, fontSize: 40, fontWeight: 500, color: R.ink, textAlign: "center", maxWidth: 940, padding: "0 40px", lineHeight: 1.3 }}>
          Hekimlerin Akıllı Meslektaşı
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 22,
            fontSize: 22,
            fontWeight: 500,
            color: R.muted,
            letterSpacing: "0.02em",
          }}
        >
          Muayene biter, not hazırdır  |  30 branş  |  Her karar hekim onayıyla
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: [{ name: MARKA_FONT_ADI, data: markaFontu(), weight: 500, style: "normal" }] },
  );
}
