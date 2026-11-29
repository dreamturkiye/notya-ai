/**
 * SEO-2026-11 — the FAQ shown on /doktor (and marked up as FAQPage there). Facts checked on main, 2026-11-29.
 */
import type { SssMaddesi, SayfaMetaGirdisi } from "./site";
import { DOKTOR_DESCRIPTION, DOKTOR_TITLE } from "@/lib/seo/doktor";

/** Head tags of the landing pages whose layouts import CSS (kept here so tests can read them without the CSS). */
export const SABIT_META = {
  doktor: { baslik: DOKTOR_TITLE, aciklama: DOKTOR_DESCRIPTION, yol: "/doktor" },
  notyaKlinik: {
    baslik: "Notya Klinik: Özel Branş Klinikleri için Sistem | Notya",
    aciklama:
      "Saç ekimi, estetik, dermatoloji, fizyoterapi, diyetisyen ve diğer özel branş klinikleri için Notya Klinik: dalınıza göre kurulur, hastaya şifreli sayfa.",
    yol: "/notya-klinik",
  },
  demo: {
    baslik: "Demo Planlayın: 30 Dakikalık Görüntülü Görüşme | Notya",
    aciklama:
      "Notya'yı bir hekimle birlikte görün: Dr. Gökhan Mamur ile 30 dakikalık görüntülü demo görüşmesi planlayın. Saatler kendi saat diliminizde gösterilir.",
    yol: "/demo",
  },
} as const satisfies Record<string, SayfaMetaGirdisi>;

export const DOKTOR_SSS: readonly SssMaddesi[] = [
  {
    soru: "Notya nedir?",
    cevap:
      "Notya, Türkiye'deki hekimler için bir muayenehane sistemidir: muayeneyi dinler, muayene notunu Türkçe yazar; reçete ve rapor taslaklarını, kontrol randevusunu ve hastanın takibini hazırlar. Her adım hekimin onayıyla kesinleşir.",
  },
  {
    soru: "Hangi branşlarda kullanılabilir?",
    cevap:
      "30 tıp branşında ve saç ekimi, estetik, dermatoloji merkezi, fizyoterapi, diyetisyen gibi 10 özel branşta. Kayıt olurken branşınızı seçersiniz; muayene notunun alanları, araçlar ve hastanın sayfası o branşa göre kurulur.",
  },
  {
    soru: "Notya tanı koyar mı?",
    cevap:
      "Hayır. Notya kayıt ve karar destek aracıdır; notu, hesapları ve taslakları hazırlar, uyarır. Tanı ve tedavi kararı hekime aittir.",
  },
  {
    soru: "e-Nabız, MBYS veya Medula'ya kendiliğinden gönderim yapar mı?",
    cevap:
      "Hayır. Notya muayene notunu, tanıları ve reçete taslağını bu sistemlere kopyalamaya hazır hâle getirir; kaydı ve e-imzayı kendi hesabınızla siz yaparsınız.",
  },
  {
    soru: "Ücretsiz deneyebilir miyim?",
    cevap:
      "Evet. İlk 15 gün ücretsizdir. Plan seçmeden kaydolursanız deneme için kredi kartı gerekmez.",
  },
  {
    soru: "Hasta verileri nasıl korunuyor?",
    cevap:
      "Hasta kimlik bilgileri ve belgeler şifreli saklanır, kayıtlar hekim hesabına kilitlidir ve dış hizmetlere giden metinden kimlik bilgileri önceden çıkarılır. Ayrıntılar KVKK aydınlatma metnindedir.",
  },
];
