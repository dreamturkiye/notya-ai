"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CHROME_RENK, CHROME_FONT, CHROME_FONT_HREF } from "@/lib/doktor/chromeTheme";

/**
 * NOTYA-DENE-01 (Kaan, 2026-12-11) — public, no-login hands-on sample at /dene.
 *
 * A cold pediatrician presses "Başlat" and watches, without signing up, the Akıllı Meslektaşınız
 * Ayşe Kaya turn an örnek dictation into a draft Muayene Notu, section by section — then the soft
 * CTA into /kayit (15 gün). Everything here is SCRIPTED and DETERMINISTIC: there is NO clinical
 * model call, NO network request, NO real patient. The patient "Neşe" is invented (lookalike only),
 * and every surface is labelled Örnek. Language lock honoured: Muayene Notu, Sağlığım, 15 gün,
 * "Akıllı Meslektaşınız Ayşe Kaya" — never the forbidden terms.
 */

const R = CHROME_RENK;

// The örnek dictation the hekim "speaks" at the start of the visit. Fictional, pediatri.
const DIKTE =
  "Neşe, altı yaşında kız hasta. Üç gündür ateş ve boğaz ağrısı var; bugün 38,5 ölçülmüş. " +
  "Öksürük yok, döküntü yok. Boğaz hiperemik, tonsiller hipertrofik, eksüda yok. Akciğerler temiz. " +
  "Üst solunum yolu enfeksiyonu düşünüyorum. Bol sıvı, ateş için parasetamol önerdim; üç gün sonra kontrol.";

// The draft Muayene Notu, revealed section by section — the hekim's own dictation, organised.
type Bolum = { baslik: string; govde: string; not?: string };
const NOT_BOLUMLERI: Bolum[] = [
  {
    baslik: "Yakınma",
    govde: "Üç gündür süren ateş ve boğaz ağrısı.",
  },
  {
    baslik: "Öykü",
    govde:
      "6 yaşında kız hasta. 3 gündür ateş (bugün 38,5°C) ve boğaz ağrısı. Öksürük ve döküntü tarif edilmiyor.",
  },
  {
    baslik: "Muayene Bulguları",
    govde:
      "Orofarenks hiperemik, tonsiller hipertrofik, eksüda yok. Solunum sesleri doğal; ral/ronküs yok.",
  },
  {
    baslik: "Değerlendirme",
    govde: "Üst solunum yolu enfeksiyonu ile uyumlu bulgular.",
    not: "Tanı ve tedavi kararı hekime aittir.",
  },
  {
    baslik: "Plan",
    govde:
      "Bol sıvı. Ateş için parasetamol (doz hekim onayına tabi). 3 gün sonra kontrol. Ateş yükselir ya da genel durum bozulursa başvuru.",
  },
];

// Ağır ol: her adım bir sonraki açılmadan önce bu kadar (ms) bekler. Toplam ~ dikte + 5 bölüm.
const ADIM_GECIKME = 950;

type Faz = "hazir" | "dinleniyor" | "yaziliyor" | "bitti";

export default function DeneSandbox({ kayitHref }: { kayitHref: string }) {
  const [faz, setFaz] = useState<Faz>("hazir");
  const [gorunenBolum, setGorunenBolum] = useState(0);
  const zamanlayicilar = useRef<ReturnType<typeof setTimeout>[]>([]);

  const temizle = useCallback(() => {
    zamanlayicilar.current.forEach(clearTimeout);
    zamanlayicilar.current = [];
  }, []);

  useEffect(() => temizle, [temizle]);

  const baslat = useCallback(() => {
    temizle();
    setGorunenBolum(0);
    setFaz("dinleniyor");

    const azalt =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gecikme = azalt ? 150 : ADIM_GECIKME;

    // 1) kısa "dinleniyor" → "yazılıyor"
    zamanlayicilar.current.push(
      setTimeout(() => setFaz("yaziliyor"), gecikme)
    );

    // 2) bölümleri sırayla aç
    NOT_BOLUMLERI.forEach((_, i) => {
      zamanlayicilar.current.push(
        setTimeout(() => setGorunenBolum(i + 1), gecikme * (i + 2))
      );
    });

    // 3) bitti
    zamanlayicilar.current.push(
      setTimeout(() => setFaz("bitti"), gecikme * (NOT_BOLUMLERI.length + 2))
    );
  }, [temizle]);

  const oynatiliyor = faz === "dinleniyor" || faz === "yaziliyor";

  return (
    <div
      style={{
        fontFamily: CHROME_FONT.sans,
        color: R.ink,
        maxWidth: 760,
        margin: "0 auto",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link rel="stylesheet" href={CHROME_FONT_HREF} />

      {/* Sandbox pediatri ekranı — gerçek hekim görünümünü (krem/çam) birebir taklit eder. */}
      <div
        style={{
          backgroundColor: R.paper,
          border: `1px solid ${R.border}`,
          borderRadius: 20,
          boxShadow: "0 18px 50px rgba(58,44,34,0.08)",
          overflow: "hidden",
        }}
      >
        {/* Ekran başlığı: örnek hasta künyesi */}
        <div
          style={{
            backgroundColor: R.cream,
            borderBottom: `1px solid ${R.border}`,
            padding: "16px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div>
            <div
              style={{
                fontFamily: CHROME_FONT.serif,
                fontSize: 20,
                fontWeight: 560,
                color: R.pine,
                lineHeight: 1.1,
              }}
            >
              Neşe Y.
            </div>
            <div style={{ fontSize: 13, color: R.muted, marginTop: 3 }}>
              6 yaş · Kız · Pediatri · Muayene ekranı
            </div>
          </div>
          <span
            style={{
              backgroundColor: R.gold,
              color: R.nav,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: 0.4,
              padding: "6px 12px",
              borderRadius: 9999,
            }}
          >
            ÖRNEK HASTA
          </span>
        </div>

        <div style={{ padding: "20px" }}>
          {/* Dikte / ses satırı */}
          {faz !== "hazir" ? (
            <div
              style={{
                backgroundColor: "rgba(47,67,52,0.06)",
                border: `1px solid ${R.border}`,
                borderRadius: 14,
                padding: "14px 16px",
                marginBottom: 18,
              }}
            >
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: 0.4,
                  color: R.pine,
                  marginBottom: 6,
                }}
              >
                🎙️ MUAYENEDE SÖYLENENLER (ÖRNEK)
              </div>
              <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: R.ink }}>
                {DIKTE}
              </p>
            </div>
          ) : null}

          {/* Ayşe durum satırı */}
          {oynatiliyor ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontSize: 14,
                color: R.muted,
                marginBottom: 16,
              }}
              aria-live="polite"
            >
              <span
                aria-hidden="true"
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 9999,
                  backgroundColor: R.pine,
                  animation: "dene-nabiz 1.1s ease-in-out infinite",
                  display: "inline-block",
                }}
              />
              {faz === "dinleniyor"
                ? "Ayşe Kaya dinliyor…"
                : "Ayşe Kaya Muayene Notu taslağınızı hazırlıyor…"}
            </div>
          ) : null}

          {/* Muayene Notu taslağı */}
          {faz !== "hazir" ? (
            <div>
              <div
                style={{
                  fontFamily: CHROME_FONT.serif,
                  fontSize: 17,
                  fontWeight: 560,
                  color: R.ink,
                  marginBottom: 12,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                Muayene Notu
                <span
                  style={{
                    fontFamily: CHROME_FONT.sans,
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: 0.4,
                    color: R.muted,
                    border: `1px solid ${R.border}`,
                    borderRadius: 9999,
                    padding: "3px 9px",
                  }}
                >
                  TASLAK · ÖRNEK
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {NOT_BOLUMLERI.map((b, i) => {
                  const acik = i < gorunenBolum;
                  return (
                    <div
                      key={b.baslik}
                      style={{
                        border: `1px solid ${acik ? R.border : R.borderSoft}`,
                        borderRadius: 12,
                        padding: "12px 14px",
                        backgroundColor: acik ? R.paper : "rgba(58,44,34,0.02)",
                        opacity: acik ? 1 : 0.4,
                        transition: "opacity 0.35s ease, background-color 0.35s ease",
                      }}
                    >
                      <div
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          letterSpacing: 0.4,
                          color: R.pine,
                          marginBottom: acik ? 5 : 0,
                        }}
                      >
                        {b.baslik}
                      </div>
                      {acik ? (
                        <>
                          <p
                            style={{
                              margin: 0,
                              fontSize: 15,
                              lineHeight: 1.6,
                              color: R.ink,
                            }}
                          >
                            {b.govde}
                          </p>
                          {b.not ? (
                            <p
                              style={{
                                margin: "6px 0 0",
                                fontSize: 13,
                                lineHeight: 1.5,
                                color: R.muted,
                                fontStyle: "italic",
                              }}
                            >
                              {b.not}
                            </p>
                          ) : null}
                        </>
                      ) : (
                        <div
                          aria-hidden="true"
                          style={{
                            height: 10,
                            borderRadius: 6,
                            backgroundColor: "rgba(58,44,34,0.07)",
                            marginTop: 2,
                          }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            // Başlamadan önce: sakin bir "Başlat" davet ekranı
            <div style={{ textAlign: "center", padding: "26px 10px 14px" }}>
              <p
                style={{
                  margin: "0 auto 20px",
                  maxWidth: 460,
                  fontSize: 15,
                  lineHeight: 1.65,
                  color: R.ink,
                }}
              >
                Örnek bir pediatri muayenesindesiniz. “Başlat”a basın; muayenede söylenenleri
                Akıllı Meslektaşınız Ayşe Kaya nasıl bir Muayene Notu taslağına çevirir, adım adım
                görün. Hiçbir gerçek veri kullanılmaz.
              </p>
            </div>
          )}

          {/* Onay / güven satırı — bitişte öne çıkar */}
          {faz === "bitti" ? (
            <div
              style={{
                marginTop: 18,
                backgroundColor: "rgba(47,67,52,0.08)",
                border: `1px solid ${R.border}`,
                borderRadius: 14,
                padding: "14px 16px",
              }}
            >
              <p
                style={{
                  margin: 0,
                  fontSize: 15,
                  lineHeight: 1.6,
                  color: R.ink,
                  fontWeight: 600,
                }}
              >
                Taslak yaklaşık 90 saniyede önünüzde.
              </p>
              <p style={{ margin: "6px 0 0", fontSize: 14, lineHeight: 1.6, color: R.ink }}>
                Hiçbir şey siz bakmadan, siz onaylamadan hasta dosyasına geçmez. Siz hastanızla
                ilgilenirken not kendiliğinden taslağa döner; siz yalnızca okur ve onaylarsınız.
              </p>
            </div>
          ) : null}

          {/* Kontroller */}
          <div
            style={{
              marginTop: 20,
              display: "flex",
              gap: 12,
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            {faz === "hazir" ? (
              <button
                type="button"
                onClick={baslat}
                style={{
                  backgroundColor: R.pine,
                  color: "#ffffff",
                  fontSize: 15,
                  fontWeight: 600,
                  padding: "13px 24px",
                  border: "none",
                  borderRadius: 12,
                  cursor: "pointer",
                  fontFamily: CHROME_FONT.sans,
                  letterSpacing: 0.2,
                }}
              >
                Başlat
              </button>
            ) : null}

            {faz === "bitti" ? (
              <>
                <a
                  href={kayitHref}
                  style={{
                    backgroundColor: R.pine,
                    color: "#ffffff",
                    fontSize: 15,
                    fontWeight: 600,
                    padding: "13px 24px",
                    borderRadius: 12,
                    textDecoration: "none",
                    fontFamily: CHROME_FONT.sans,
                    letterSpacing: 0.2,
                  }}
                >
                  Kendi odanızda deneyin → 15 gün ücretsiz
                </a>
                <button
                  type="button"
                  onClick={baslat}
                  style={{
                    backgroundColor: "transparent",
                    color: R.pine,
                    fontSize: 14,
                    fontWeight: 600,
                    padding: "13px 18px",
                    border: `1px solid ${R.border}`,
                    borderRadius: 12,
                    cursor: "pointer",
                    fontFamily: CHROME_FONT.sans,
                  }}
                >
                  Tekrar oynat
                </button>
              </>
            ) : null}

            {oynatiliyor ? (
              <span style={{ fontSize: 13, color: R.muted }}>Örnek akış oynatılıyor…</span>
            ) : null}
          </div>
        </div>
      </div>

      <style>{`@keyframes dene-nabiz {0%,100%{opacity:1}50%{opacity:0.3}}`}</style>
    </div>
  );
}
