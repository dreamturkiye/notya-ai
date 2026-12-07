/**
 * ESTETIK-CERRAHI-DEMO-01 — ÖRNEK (sample) demo verisi. Gerçek hasta / gerçek kişi / ünlü YOK.
 *
 * Tüm görseller SENTETİK silüet SVG'dir (data: URL) ve her öğe `ornekMi: true` + görünür "ÖRNEK"
 * etiketi taşır. Demo uçtan uca çalışsın diye bu dosya kullanılır; prod hasta verisi değildir.
 * Dürüstlük kuralı: uydurma hasta/istatistik/yorum yok; yalnız yer tutucu silüet.
 */
import type { GaleriFoto } from '../engines/galeri'
import type { PlanlamaKatmani } from '../engines/planlama'

/** Basit sentetik yüz-profili silüeti (SVG data URL). renkTon küçük önce/sonra farkı için. */
function yuzSilueti(etiket: string, zemin: string, burun: number): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='480' height='600' viewBox='0 0 480 600'>
    <rect width='480' height='600' fill='${zemin}'/>
    <path d='M300 120 q70 20 70 150 q0 120 -60 200 q-30 40 -110 40 q-70 0 -70 -70 l0 -40'
      fill='none' stroke='#9a8478' stroke-width='3'/>
    <path d='M300 300 q${burun} 30 -8 60' fill='none' stroke='#9a8478' stroke-width='3'/>
    <circle cx='250' cy='250' r='6' fill='#9a8478'/>
    <text x='24' y='44' font-family='sans-serif' font-size='26' font-weight='700' fill='#b4182d'>ÖRNEK</text>
    <text x='24' y='576' font-family='sans-serif' font-size='20' fill='#6b5c50'>${etiket} — sentetik silüet</text>
  </svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

function govdeSilueti(etiket: string, zemin: string, genislik: number): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='480' height='600' viewBox='0 0 480 600'>
    <rect width='480' height='600' fill='${zemin}'/>
    <path d='M240 90 q40 0 40 60 q${genislik} 60 ${genislik} 160 q0 120 -40 200 q-40 -80 -40 -200 q${-genislik} -100 ${-genislik} -160 q0 -60 40 -60 z'
      fill='none' stroke='#9a8478' stroke-width='3'/>
    <text x='24' y='44' font-family='sans-serif' font-size='26' font-weight='700' fill='#b4182d'>ÖRNEK</text>
    <text x='24' y='576' font-family='sans-serif' font-size='20' fill='#6b5c50'>${etiket} — sentetik silüet</text>
  </svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export const ORNEK_FOTOLAR: GaleriFoto[] = [
  { id: 'ornek-rino-on-once', islem: 'Rinoplasti', faz: 'once', aci: 'on', cekim: '2026-09-01', kaynak: yuzSilueti('Rinoplasti ön · önce', '#f3efe7', 40), boyut: 42000, ornekMi: true },
  { id: 'ornek-rino-on-sonra', islem: 'Rinoplasti', faz: 'sonra', aci: 'on', cekim: '2026-11-15', kaynak: yuzSilueti('Rinoplasti ön · sonra', '#eef2ef', 18), boyut: 41000, ornekMi: true },
  { id: 'ornek-rino-yan-once', islem: 'Rinoplasti', faz: 'once', aci: 'sag-yan', cekim: '2026-09-01', kaynak: yuzSilueti('Rinoplasti sağ yan · önce', '#f3efe7', 55), boyut: 43000, ornekMi: true },
  { id: 'ornek-rino-yan-sonra', islem: 'Rinoplasti', faz: 'sonra', aci: 'sag-yan', cekim: '2026-11-15', kaynak: yuzSilueti('Rinoplasti sağ yan · sonra', '#eef2ef', 20), boyut: 42500, ornekMi: true },
  { id: 'ornek-meme-on-once', islem: 'Meme estetiği', faz: 'once', aci: 'on', cekim: '2026-08-10', kaynak: govdeSilueti('Meme ön · önce', '#f3efe7', 36), boyut: 40000, ornekMi: true },
  { id: 'ornek-meme-on-sonra', islem: 'Meme estetiği', faz: 'sonra', aci: 'on', cekim: '2026-10-20', kaynak: govdeSilueti('Meme ön · sonra', '#eef2ef', 46), boyut: 40500, ornekMi: true },
]

/** ÖRNEK ameliyat öncesi planlama çizimi — rinoplasti kesi/ölçüm planı (göreli koordinatlar). */
export const ORNEK_PLAN: PlanlamaKatmani = {
  surum: 1,
  enBoyOrani: 480 / 600,
  olcek: null,
  islem: 'Rinoplasti',
  not: 'ÖRNEK plan — kesi hatları ve dorsum hump işareti (karar desteği).',
  ornekMi: true,
  sekiller: [
    { id: 'p1', tur: 'cizgi', renk: '#b4182d', kalinlik: 3, noktalar: [{ x: 0.60, y: 0.48 }, { x: 0.56, y: 0.60 }] },
    { id: 'p2', tur: 'ok', renk: '#1d4ed8', kalinlik: 3, noktalar: [{ x: 0.68, y: 0.42 }, { x: 0.60, y: 0.50 }], metin: 'dorsum' },
    { id: 'p3', tur: 'elips', renk: '#047857', kalinlik: 3, noktalar: [{ x: 0.50, y: 0.55 }, { x: 0.64, y: 0.66 }] },
    { id: 'p4', tur: 'olcum', renk: '#9333ea', kalinlik: 2, noktalar: [{ x: 0.58, y: 0.46 }, { x: 0.58, y: 0.62 }], metin: 'tip projeksiyonu' },
    { id: 'p5', tur: 'metin', renk: '#3b2e24', kalinlik: 2, noktalar: [{ x: 0.20, y: 0.30 }], metin: 'Açık teknik — plan' },
  ],
}

// ── Plastik, Rekonstrüktif ve Estetik Cerrahi (TUS branşı) için ÖRNEK vaka ──
// Rekonstrüktif + estetik örnek: meme rekonstrüksiyonu + skar revizyonu. Yine sentetik silüet, "ÖRNEK".
export const ORNEK_FOTOLAR_PLASTIK: GaleriFoto[] = [
  { id: 'pl-meme-on-once', islem: 'Meme rekonstrüksiyonu', faz: 'once', aci: 'on', cekim: '2026-08-05', kaynak: govdeSilueti('Meme rekonstrüksiyonu ön · önce', '#f3efe7', 30), boyut: 40000, ornekMi: true },
  { id: 'pl-meme-on-sonra', islem: 'Meme rekonstrüksiyonu', faz: 'sonra', aci: 'on', cekim: '2026-11-10', kaynak: govdeSilueti('Meme rekonstrüksiyonu ön · sonra', '#eef2ef', 42), boyut: 41000, ornekMi: true },
  { id: 'pl-skar-yakin-once', islem: 'Skar revizyonu', faz: 'once', aci: 'yakin', cekim: '2026-09-02', kaynak: yuzSilueti('Skar revizyonu yakın · önce', '#f3efe7', 60), boyut: 39000, ornekMi: true },
  { id: 'pl-skar-yakin-sonra', islem: 'Skar revizyonu', faz: 'sonra', aci: 'yakin', cekim: '2026-11-20', kaynak: yuzSilueti('Skar revizyonu yakın · sonra', '#eef2ef', 30), boyut: 39500, ornekMi: true },
]

/** ÖRNEK plastik planlama — flep / skar revizyon planı (göreli koordinat; tanı/doz yok). */
export const ORNEK_PLAN_PLASTIK: PlanlamaKatmani = {
  surum: 1,
  enBoyOrani: 480 / 600,
  olcek: null,
  islem: 'Skar revizyonu',
  not: 'ÖRNEK plan — eliptik eksizyon ve flep yönü işareti (karar desteği).',
  ornekMi: true,
  sekiller: [
    { id: 'pl1', tur: 'elips', renk: '#b4182d', kalinlik: 3, noktalar: [{ x: 0.42, y: 0.44 }, { x: 0.60, y: 0.56 }] },
    { id: 'pl2', tur: 'cizgi', renk: '#1d4ed8', kalinlik: 3, noktalar: [{ x: 0.46, y: 0.50 }, { x: 0.56, y: 0.50 }] },
    { id: 'pl3', tur: 'ok', renk: '#047857', kalinlik: 3, noktalar: [{ x: 0.40, y: 0.62 }, { x: 0.52, y: 0.52 }], metin: 'flep yönü' },
    { id: 'pl4', tur: 'metin', renk: '#3b2e24', kalinlik: 2, noktalar: [{ x: 0.18, y: 0.28 }], metin: 'Z-plasti planı' },
  ],
}

export const DEMO_UYARI = 'ÖRNEK demo verisi — gerçek hasta değildir. Sentetik silüet görseller.'
