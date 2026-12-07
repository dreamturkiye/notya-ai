/**
 * NOTYA-MALI-LANDING-2026 — line icons for the mali landing. Stroke uses currentColor so each icon
 * takes the colour of its context (teal on light, teal-bright on navy). No external icon dependency.
 * These carry no text and are aria-hidden where they are decorative.
 */
import type { SVGProps, ReactElement } from "react";

type P = SVGProps<SVGSVGElement>;
const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export function Arrow(p: P) {
  return (
    <svg {...base} {...p}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
export function Belge(p: P) {
  return (
    <svg {...base} {...p}>
      <path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" />
      <path d="M14 3v5h5M9 13h6M9 17h6" />
    </svg>
  );
}
export function Takvim(p: P) {
  return (
    <svg {...base} {...p}>
      <rect x="4" y="5" width="16" height="16" rx="2" />
      <path d="M4 9h16M8 3v4M16 3v4M9 14h3" />
    </svg>
  );
}
export function Bordro(p: P) {
  return (
    <svg {...base} {...p}>
      <path d="M6 3h9l3 3v15a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" />
      <path d="M9 9h5M9 13h6M9 17h4" />
      <circle cx="16.5" cy="7.5" r="1" />
    </svg>
  );
}
export function Kalkan(p: P) {
  return (
    <svg {...base} {...p}>
      <path d="M12 3 5 6v6c0 4.3 3 7.5 7 9 4-1.5 7-4.7 7-9V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}
export function Mukellef(p: P) {
  return (
    <svg {...base} {...p}>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 20a5.5 5.5 0 0 1 11 0M16 7a3 3 0 0 1 0 6M20.5 20a5.5 5.5 0 0 0-3-5" />
    </svg>
  );
}
export function Cihaz(p: P) {
  return (
    <svg {...base} {...p}>
      <rect x="2.5" y="5" width="13" height="10" rx="1.5" />
      <path d="M2.5 15h13M7 19h5" />
      <rect x="16.5" y="9" width="5" height="10" rx="1.2" />
    </svg>
  );
}
export function Fisilti(p: P) {
  return (
    <svg {...base} {...p}>
      <path d="M4 5h16v11H9l-4 3v-3H4V5Z" />
      <path d="M9 10h.01M12.5 10h.01M16 10h.01" />
    </svg>
  );
}
export function Ses(p: P) {
  return (
    <svg {...base} {...p}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6" />
    </svg>
  );
}
export function Kibrit(p: P) {
  // sparkle — "learns / gets smarter"
  return (
    <svg {...base} {...p}>
      <path d="M12 3c.8 3.6 1.6 4.4 5.2 5.2C13.6 9 12.8 9.8 12 13.4 11.2 9.8 10.4 9 6.8 8.2 10.4 7.4 11.2 6.6 12 3Z" />
      <path d="M18.5 14.5c.4 1.6.8 2 2.4 2.4-1.6.4-2 .8-2.4 2.4-.4-1.6-.8-2-2.4-2.4 1.6-.4 2-.8 2.4-2.4Z" />
    </svg>
  );
}

const IKON: Record<string, (p: P) => ReactElement> = {
  belge: Belge,
  takvim: Takvim,
  bordro: Bordro,
  uyum: Kalkan,
  mukellef: Mukellef,
  cihaz: Cihaz,
};
export function OzellikIkon({ ad, ...p }: { ad: string } & P) {
  const C = IKON[ad] ?? Belge;
  return <C {...p} />;
}
