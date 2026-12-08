import { BASELINE_OLCUMLER, BASELINE_BELGELER, type KlinikSpecialtyProfile } from './profile'

export const DIYETISYEN_PROFILE: KlinikSpecialtyProfile = {
  key: 'diyetisyen',
  etiket: 'Diyetisyen',
  resmiUnvan: 'Diyetisyen',
  pediatrikBaglam: 'asla',
  olcumler: [...BASELINE_OLCUMLER, { anahtar: 'belCevresi', etiket: 'Bel Çevresi', birim: 'cm' }],
  hesaplayicilar: [
    {
      id: 'tdee-msj',
      ad: 'TDEE / Enerji İhtiyacı (Mifflin-St Jeor)',
      kaynak: 'Mifflin MD, St Jeor ST et al., Am J Clin Nutr 1990 — TDD TBT + TEMD referans',
      motor: 'specialties/diyetisyen/engines/diyet',
      deterministik: true,
    },
    {
      id: 'tdee-hb',
      ad: 'TDEE (Harris-Benedict revize)',
      kaynak: 'Roza & Shizgal 1984 revize Harris-Benedict — klinik karşılaştırma',
      motor: 'specialties/diyetisyen/engines/diyet',
      deterministik: true,
    },
    {
      id: 'makro-band',
      ad: 'Makro bandı (protein / KH / yağ)',
      kaynak: 'Türkiye Diyetisyenler Derneği TBT + hekim tanısı',
      motor: 'specialties/diyetisyen/engines/diyet',
      deterministik: true,
    },
    {
      id: 'protein-hedef',
      ad: 'Günlük protein hedefi',
      kaynak: 'TEMD Obezite 2024 + TBT',
      motor: 'specialties/diyetisyen/engines/diyet',
      deterministik: true,
    },
    {
      id: 'su-hedef',
      ad: 'Günlük sıvı hedefi',
      kaynak: 'TUBER 2022 + klinik pratik',
      motor: 'specialties/diyetisyen/engines/diyet',
      deterministik: true,
    },
  ],
  sekmeler: [
    { id: 'diyetisyen', etiket: 'Beslenme', bilesen: 'DiyetisyenHome', sira: 14 },
    { id: 'makro-hesap', etiket: 'Makro & Enerji', bilesen: 'DiyetisyenMakro', sira: 15 },
    { id: 'ogun-plan', etiket: 'Öğün Planı', bilesen: 'DiyetisyenPlan', sira: 16 },
  ],
  goruntu: {
    modaliteler: ['foto'],
    zamanCizgisi: true,
    ayseSinir: 'Fotoğraf yalnız porsiyon ve tabak dengesi karar desteğidir; tanı koymaz, kalori saymaz.',
  },
  belgeler: BASELINE_BELGELER,
  ekKaynaklar: [
    'lib/klinik/klinikTurkishRefs.ts KLINIK_TURKISH_REFS.diyetisyen',
    'TUBER 2022, TEMD Obezite 2024, TDD TBT',
  ],
  promptNotlari: [
    'Tanı/takviye dozu yok; makro bandı ve TDEE hekim tanısına bağlı.',
    'Hasta portalında kalori sayacı gösterme; yalnız diyetisyen tarafında karar desteği.',
  ],
  specialistReview: [{ konu: 'Tıbbi beslenme endikasyonu', neden: 'Hekim tanısı olmadan TBT iddiası yok.' }],
  portal: [{
    id: 'beslenmem',
    nav: [{ key: 'beslenmem', label: 'Beslenmem', path: '/beslenmem' }],
    bundleKeys: ['diyet'],
    eligibility: 'doctor_specialty',
    copyHints: [
      'Kontrol tarihi — kalori hedefi yorumu, tanı yok.',
      'Yeme saatleri ve alışkanlıklar diyetisyeninizle birlikte değerlendirilir.',
    ],
    views: ['BeslenmemView'],
    derinlik: 'Strong',
  }],
  olgunluk: 'beta-hazir',
}
