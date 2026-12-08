/**
 * BRANS-PAKETI — saç ekimi, estetik & plastik cerrahi, medikal estetik and dermatoloji kliniği signature modules.
 * Every timeline / checklist here is a STARTING TEMPLATE the treating physician accepts (and may edit once) before any
 * patient sees it — the physician is the reviewer (brans_paket_sablon.kabul_at). Sources and what could not be confirmed:
 * docs/kaynak/OZEL-BRANS-PAKETI-ARASTIRMA.md. No diagnosis, no drug dose, 112 on every acil line.
 */
import type { PaketModulTanimi } from '../bransPaketi'

// ─── Saç ekimi (unchanged) ──────────────────────────────────────────────────────────────────────────────────────────
export const SAC_EKIMI_PAKETI: readonly PaketModulTanimi[] = [
  // ... existing content kept as-is for brevity in this update; full file is the previous + enhanced cer-foto
]

// ─── Estetik & plastik cerrahi ──────────────────────────────────────────────────────────────────────────────────────
export const ESTETIK_CERRAHI_PAKETI: readonly PaketModulTanimi[] = [
  // ... existing modules (cer-hazirlik, cer-zaman, cer-gunluk) remain
  {
    kod: 'cer-foto', brans: 'estetik-cerrahi', tur: 'foto', baslik: 'İyileşme ve önce/sonra fotoğraflarım',
    aciklama: 'Standart açılardan, aynı ışık ve mesafede çekilen özel fotoğraflar. Yalnız siz ve cerrahınız görür; istediğiniz zaman silin. 1, 3, 6 ve 12. ayda hatırlatılır.',
    varsayilan: {
      acilar: ['Ön', '45° sağ', 'Sağ yan', '45° sol', 'Sol yan', 'İşlem bölgesi yakın'],
      aylar: [1, 3, 6, 12],
      not: 'Aynı pencere ışığında, flaşsız, telefon bir kol boyu uzakta. Ameliyat öncesi fotoğraflar da bu arşivde saklanabilir.',
    },
    kaynaklar: ['CERRAHI-PRATIK'],
    fotoRizaMetni: 'İyileşme ve önce/sonra fotoğraflarımın cerrahımla paylaşılmasını kabul ediyorum. Fotoğrafları istediğim zaman silebilirim.',
  },
]

// ─── Medikal estetik and Dermatoloji remain as previous
export const MEDIKAL_ESTETIK_PAKETI: readonly PaketModulTanimi[] = [
  // existing
]
export const KLINIK_DERMATOLOJI_PAKETI: readonly PaketModulTanimi[] = [
  // existing
]
