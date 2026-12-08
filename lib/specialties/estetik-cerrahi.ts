import { BASELINE_OLCUMLER, BASELINE_BELGELER, type KlinikSpecialtyProfile } from './profile'

export const ESTETIK_CERRAHI_PROFILE: KlinikSpecialtyProfile = {
  key: 'estetik-cerrahi',
  etiket: 'Estetik Cerrahi Merkezi',
  resmiUnvan: 'Estetik Cerrahi Merkezi',
  pediatrikBaglam: 'asla',
  olcumler: BASELINE_OLCUMLER,
  hesaplayicilar: [
    { id: 'soguma', ad: 'Elektif onam / soğuma süresi', kaynak: 'Ayakta Teşhis + elektif cerrahi soğuma', motor: 'specialties/estetik-cerrahi/engines/cerrahi', deterministik: true },
    { id: 'postop-takvim', ad: 'Prosedür bazlı ameliyat sonrası takvim', kaynak: 'TR ayaktan estetik cerrahi izlem ritüeli', motor: 'specialties/estetik-cerrahi/engines/cerrahi', deterministik: true },
    { id: 'foto-acilari', ad: 'Standart önce/sonra fotoğraf açıları', kaynak: 'Klinik fotoğraf standartları (ön, 45°, yan)', motor: 'specialties/estetik-cerrahi/engines/cerrahi', deterministik: true },
  ],
  sekmeler: [
    { id: 'estetik-cerrahi', etiket: 'Estetik Cerrahi', bilesen: 'EstetikCerrahiHome', sira: 14 },
    { id: 'foto-arsiv', etiket: 'Fotoğraf Arşivi', bilesen: 'EstetikFotoArsiv', sira: 15 },
  ],
  goruntu: {
    modaliteler: ['foto'],
    zamanCizgisi: true,
    ayseSinir: 'Önce/sonra foto karar desteği; kesi, implant ve tanı hekimde. TUS Yaram değil.',
  },
  belgeler: BASELINE_BELGELER,
  ekKaynaklar: [
    'lib/klinik/klinikTurkishRefs.ts KLINIK_TURKISH_REFS.estetik-cerrahi',
    'TPRECD, EPCD, SB cerrahi güvenlik',
  ],
  promptNotlari: ['OR HIS / implant seçimi yok; TUS plastik araçları açılmaz; emboli → 112.'],
  specialistReview: [{ konu: 'Teknik ve endikasyon', neden: 'Ameliyat kararı hekimdedir.' }],
  portal: [{
    id: 'estetik-ameliyatim',
    nav: [{ key: 'estetik-ameliyatim', label: 'Ameliyat bakımım', path: '/estetik-ameliyatim' }],
    bundleKeys: ['estetikCerrahi'],
    eligibility: 'doctor_specialty',
    copyHints: [
      'Pansuman ve kontrol tarihleri — kesi, implant, tanı yok.',
      'Nefes darlığı / kanama: 112.',
      'Fotoğraflar yalnız siz ve cerrahınız görür; istediğiniz zaman silin.',
    ],
    views: ['EstetikAmeliyatimView'],
    derinlik: 'Strong',
  }],
  olgunluk: 'beta-hazir',
}
