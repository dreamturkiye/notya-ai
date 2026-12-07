/**
 * NOTYA-MALI-GORUNUM-01 (2026-12-06) — content for the /mali landing, injected into the SHARED Türkiye
 * landing components (components/doktor-landing/*). Same design, layout and components as /doktor; only the
 * language, persona (Uzm. Derya Yılmaz), reference sources (VUK, KDV, GVK, SGK) and domain data differ —
 * görünüm paritesi (.cursor/rules/gorunum-paritesi-ulke.mdc). No photos for this vertical: the media cells
 * use the page's own typographic card. Honest copy: no invented numbers, certifications or results; the
 * conversation/learning figures are clearly fictional examples (see the Conversation note).
 */
import type { HeroIcerik } from "@/components/doktor-landing/hero";
import type { ConversationIcerik } from "@/components/doktor-landing/conversation";
import type { LearningIcerik } from "@/components/doktor-landing/learning";
import type { SafetyIcerik } from "@/components/doktor-landing/safety";
import type { PricingIcerik } from "@/components/doktor-landing/pricing";
import type { CtaIcerik } from "@/components/doktor-landing/cta";
import type { NavIcerik } from "@/components/doktor-landing/site-nav";
import type { FooterIcerik } from "@/components/doktor-landing/site-footer";
import type { ChartScene } from "@/components/doktor-landing/content";
import type { SssMaddesi } from "@/lib/pazarlama/site";

const GIRIS = "/giris/mali";

export const MALI_NAV: NavIcerik = {
  items: [
    { href: "#ozellikler", label: "Çözümler", index: "01" },
    { href: "#mevzuat", label: "Mevzuat", index: "02" },
    { href: "#fiyat", label: "Fiyat", index: "03" },
  ],
  loginHref: GIRIS,
  loginLabel: "Giriş",
  signupHref: GIRIS,
  signupLabel: "Ücretsiz deneyin",
  demo: false,
  // NOTYA-MALI-LOGO-01: the Notya Mali mark + wordmark (not the doctor "notya" lockup).
  markSrc: "/mali/notya-mali-mark.png",
  wordmark: "notya mali",
  logoAria: "Notya Mali ana sayfa",
};

export const MALI_HERO: HeroIcerik = {
  eyebrow: "Notya | Mali Müşavirin Akıllı Meslektaşı",
  title: "Beyan kapanır,",
  titleItalic: "mutabakatınız hazırdır.",
  lede:
    "Notya mevzuatı üstünde tutar: beyan takvimini takip eder, bordro ve KDV özetini hesaplar, belgeleri sınıflar, müşterilerinizin sorularını yanıtlar. Her adım sizin onayınızla kesinleşir. Hesaplamaya giden saatler size kalsın.",
  birincil: { label: "Ücretsiz başlayın", href: GIRIS },
  ikincil: { label: "Konuşmayı dinleyin", href: "#konusma" },
  strip: [
    "Beyan takvimi, hiç kaçmadan",
    "Bordro ve KDV özeti, anında",
    "Türkiye mevzuatına özel",
    "Her işlem müşavir onayıyla",
  ],
  kart: {
    label: "Beyan takvimi",
    rows: [
      { k: "KDV beyanı" },
      { k: "Muhtasar ve prim" },
      { k: "Geçici vergi" },
      { k: "SGK bildirgesi", mark: "Hatırlat" },
    ],
    note: "Son günler, sormadan hatırlatılır.",
  },
  demo: false,
};

/** Fictional sample sessions. role 'hekim' = the accountant (müşavir), 'uzman' = Derya, 'uyari' = safety net. */
const MALI_SAHNELER: ChartScene[] = [
  {
    id: "kdv",
    meta: "Görüşme 01",
    specialist: "Uzm. Derya Yılmaz",
    field: "Mali Müşavirlik",
    time: "09:14",
    turns: [
      { speaker: "Müşavir", role: "hekim", text: "ABC Ltd için Aralık KDV beyanı hazır mı?" },
      {
        speaker: "Derya",
        role: "uzman",
        text: "Henüz değil. Hesaplanan KDV 84.320, indirilecek 61.140, ödenecek 23.180 TL çıkıyor. Beyan taslağını hazırlayıp önünüze koyayım mı?",
      },
    ],
  },
  {
    id: "guvenlik",
    meta: "Güvenlik ağı",
    specialist: "Uzm. Derya Yılmaz",
    field: "Mali Müşavirlik",
    time: "16:30",
    turns: [
      { speaker: "Müşavir", role: "hekim", text: "Bu tahsilatı nakit olarak işleyelim." },
      {
        speaker: "Uyarı",
        role: "uyari",
        text: "Bir saniye — bu tutar güncel tevsik (belgelendirme) zorunluluğu sınırını aşıyor. Banka kanalıyla belgelemek ister misiniz?",
      },
    ],
  },
  {
    id: "hafiza",
    meta: "Görüşme 10",
    specialist: "Uzm. Derya Yılmaz",
    field: "Mali Müşavirlik",
    time: "11:03",
    turns: [
      { speaker: "Müşavir", role: "hekim", text: "ABC Ltd KDV yaz." },
      {
        speaker: "Derya",
        role: "uzman",
        text: "Aralık dönemi, değil mi? Bildiğiniz gibi ABC Ltd için standart açıklamanızla hazırlıyorum — onaylıyor musunuz?",
      },
    ],
  },
];

export const MALI_CONVERSATION: ConversationIcerik = {
  eyebrow: "01 — Konuşma",
  title: "İki meslektaş",
  titleItalic: "gibi konuşun.",
  lede:
    "Bir kez dokunun, Derya dinlemeye başlar. Araya girdiğinizde susar. Tuşa basmanız gerekmez.",
  bullets: ["Gerçek zamanlı Türkçe yazıya döküm", "Beyan ve hesap taslağı, konuşma biter bitmez"],
  scenes: MALI_SAHNELER,
  note: "Bu görüşmeler kurgusal örneklerdir. Gerçek kullanımda her işlem müşavirin onayına bağlıdır.",
  tablistLabel: "Örnek görüşmeler",
};

export type MaliOzellik = {
  id: string;
  tone: "paper" | "paper-2" | "cream";
  reverse?: boolean;
  eyebrow: string;
  title: string;
  titleItalic: string;
  body: string;
  bullets?: readonly string[];
  kart: { label: string; rows: readonly { k: string; v?: string; mark?: string }[]; note?: string };
};

export const MALI_OZELLIKLER: readonly MaliOzellik[] = [
  {
    id: "ozellikler",
    tone: "paper-2",
    eyebrow: "02 — Beyan takvimi",
    title: "Beyan son günü",
    titleItalic: "hiç kaçmaz.",
    body: "KDV, muhtasar, geçici ve kurumlar vergisi — tüm beyan ve bildirge son günleri takvimde tutulur. Son günler yaklaşırken sormadan hatırlatılır.",
    bullets: [
      "Mükellef bazında beyan listesi",
      "Son günler yaklaşırken hatırlatma",
      "Taslak, son gün gelmeden hazır",
    ],
    kart: {
      label: "Beyan takvimi",
      rows: [
        { k: "KDV beyanı", mark: "Hatırlat" },
        { k: "Muhtasar ve prim", mark: "Hatırlat" },
        { k: "Geçici vergi" },
        { k: "Kurumlar vergisi" },
      ],
      note: "Liste kendiliğinden güncellenir.",
    },
  },
  {
    id: "bordro",
    tone: "paper",
    reverse: true,
    eyebrow: "03 — Bordro",
    title: "Bordro, SGK ve net maaş",
    titleItalic: "tek hesapta.",
    body: "Brüt–net, SGK ve vergi kesintileri, asgari ücret istisnası — çalışan bazında hesaplanır. Toplu bordro bir seferde çıkar.",
    bullets: ["Çalışan bazında brüt–net", "SGK ve vergi kesintileri", "Toplu bordro tek seferde"],
    kart: {
      label: "Bordro",
      rows: [
        { k: "Brüt maaş" },
        { k: "SGK kesintisi" },
        { k: "Gelir vergisi" },
        { k: "Net maaş", mark: "Hesaplanır" },
      ],
    },
  },
  {
    id: "masak",
    tone: "paper-2",
    eyebrow: "04 — Uyum",
    title: "Şüpheli işlem",
    titleItalic: "gözden kaçmasın.",
    body: "Nakit sınırı, olağan dışı işlem ve müşteri risk göstergeleri izlenir; MASAK bildirimi gerektiren durumlar için taslak hazırlanır. Son karar sizindir.",
    bullets: ["Nakit ve tevsik sınırı kontrolü", "Müşteri risk göstergeleri", "Bildirim taslağı, onayınıza"],
    kart: {
      label: "Uyum kontrolü",
      rows: [
        { k: "Nakit sınırı" },
        { k: "Olağan dışı işlem" },
        { k: "Risk göstergesi" },
        { k: "Bildirim taslağı", mark: "Onayınıza" },
      ],
    },
  },
  {
    id: "ebeyan",
    tone: "paper",
    reverse: true,
    eyebrow: "05 — e-Beyan ve e-Devlet",
    title: "Beyan taslağı",
    titleItalic: "göndermeye hazır.",
    body: "Beyan taslağı oluşturulur, GİB formatına göre alanlar kontrol edilir. Gönderimi ve e-imzayı kendi hesabınızla siz yaparsınız.",
    bullets: ["GİB format kontrolü", "Alan eşleştirme rehberi", "Gönderim ve e-imza sizde"],
    kart: {
      label: "e-Beyan",
      rows: [
        { k: "Taslak", v: "Dönem verisinden" },
        { k: "Format kontrolü", v: "GİB alanlarına göre" },
        { k: "Gönderim", v: "Kendi hesabınızla" },
      ],
    },
  },
  {
    id: "portal",
    tone: "paper-2",
    eyebrow: "06 — Müşteri portalı",
    title: "Müşteriniz büronuzu",
    titleItalic: "cebinde taşır.",
    body: "Her müşteriye özel, güvenli bir sayfa: beyan durumu, belgeler, ödeme hatırlatmaları ve sorular. Telefon trafiğiniz azalır; paylaşılan her bilgi sizin onayınızdan geçer.",
    bullets: ["Müşteriye özel güvenli sayfa", "Belge paylaşımı ve durum", "Paylaşılan her bilgi müşavir onayından geçer"],
    kart: {
      label: "Müşterinin sayfası",
      rows: [{ k: "Beyan durumu" }, { k: "Belgeler" }, { k: "Ödeme hatırlatmaları" }, { k: "Sorular" }],
      note: "Tek bağlantı. Uygulama gerekmez.",
    },
  },
  {
    id: "belgeler",
    tone: "paper",
    reverse: true,
    eyebrow: "07 — Belgeler",
    title: "Belgeler kendiliğinden",
    titleItalic: "sınıflanır.",
    body: "Fatura, dekont ve banka ekstresi yüklenince türü tanınır, dönemiyle eşleştirilir ve özeti çıkarılır. Veri girişine giden saatler size kalır.",
    bullets: ["Fatura, dekont ve ekstre", "Tür ve dönem eşleştirme", "Özet ve tutar çıkarımı"],
    kart: {
      label: "Belge akışı",
      rows: [
        { k: "Fatura" },
        { k: "Banka dekontu" },
        { k: "Banka ekstresi" },
        { k: "Özet", mark: "Çıkarılır" },
      ],
    },
  },
];

export const MALI_MEVZUAT = {
  id: "mevzuat",
  tone: "cream" as const,
  eyebrow: "08 — Mevzuatınıza özel",
  title: "Genel bir asistan değil.",
  titleItalic: "Sizin mevzuatınız.",
  body:
    "VUK, KDV, GVK, KVK ve SGK mevzuatı üstünde tutulur; Türkiye'de pratik yapan mali müşavirlerin gündelik işine göre hazırlandı. Çalışma alanınız mevzuata göre kurulur.",
  kart: {
    label: "Kapsanan mevzuat alanları",
    rows: [
      { k: "Katma Değer Vergisi", v: "KDV Kanunu" },
      { k: "Gelir Vergisi", v: "GVK" },
      { k: "Kurumlar Vergisi", v: "KVK" },
      { k: "SGK ve bordro", v: "SGK mevzuatı" },
      { k: "Muhtasar ve usul", v: "VUK" },
    ],
  },
};

export const MALI_LEARNING: LearningIcerik = {
  eyebrow: "09 — Öğrenme",
  title: "On görüşme sonra",
  titleItalic: "yıllardır birliktesiniz.",
  lede: "Her müşterinin tercihini ve açıklama stilinizi hatırlar; aynı şeyi ikinci kez söyletmez. Meslektaş gibi davranır.",
  firstTab: "1. görüşme",
  tenthTab: "10. görüşme",
  first: {
    label: "1. görüşme",
    prompt: "ABC Ltd KDV yaz.",
    reply: "Hangi dönem için yazayım? Açıklama stilinizi de belirtir misiniz?",
  },
  tenth: {
    label: "10. görüşme",
    prompt: "ABC Ltd KDV yaz.",
    reply: "Aralık dönemi, standart açıklamanızla hazırlıyorum — bildiğiniz gibi. Onaylıyor musunuz?",
  },
  tenthNote: "Sormadınız. O hatırladı.",
  kart: {
    label: "Öğrenen sistem",
    rows: [
      { k: "Müşteri tercihleri" },
      { k: "Açıklama stiliniz" },
      { k: "Beyan dönemi tahmini" },
      { k: "Sık işlemler", mark: "Öne çıkar" },
    ],
    note: "Her görüşme biraz daha sizin gibi çalışır.",
  },
};

export const MALI_SAFETY: SafetyIcerik = {
  eyebrow: "10 — Güvenlik ağı",
  title: "Kırk mükellef, beyan haftası —",
  titleItalic: "güvenlik ağı hep açık.",
  quote:
    "“Bir saniye — bu tutar güncel tevsik zorunluluğu sınırını aşıyor; banka kanalıyla belgelemek gerekir. Düzelteyim mi?”",
  footer:
    "Kaçan beyan son günü, aşılan nakit sınırı, eksik stopaj. Sormadan söyler. Duraksatır. Doğrusunu önerir.",
  proof: [
    { k: "KVKK", v: "Mükellef verileri KVKK'ya göre saklanır; süresi dolan veri imha edilir." },
    { k: "AES-256", v: "Kimlik ve mali bilgiler şifrelenir; kayıtlar müşavir hesabına kilitlenir." },
    { k: "Mevzuat", v: "VUK, KDV, GVK ve SGK kuralları; beyan son günleri sormadan hatırlatılır." },
    { k: "Karar desteği", v: "Notya karar desteğidir; beyan ve mali sorumluluk müşavire aittir." },
  ],
  kart: {
    label: "Güvenlik ağı",
    rows: [
      { k: "Beyan son günü" },
      { k: "Nakit / tevsik sınırı" },
      { k: "Eksik stopaj" },
      { k: "Uyarı", mark: "Sormadan" },
    ],
    note: "Her uyarı, siz onaylamadan işleme geçmez.",
  },
};

export const MALI_PRICING: PricingIcerik = {
  eyebrow: "11 — Fiyat",
  title: "Sade. Şeffaf.",
  titleItalic: " Adil.",
  groups: [
    {
      key: "mali",
      label: "Mali Müşavir",
      plans: [
        {
          name: "Başlangıç",
          price: "499",
          unit: "/ ay",
          highlight: false,
          items: [
            "30 aktif müşteri",
            "Sınırsız belge yükleme",
            "Beyan takvimi",
            "Bordro hesaplama",
            "Hatırlatmalar",
          ],
          href: GIRIS,
        },
        {
          name: "Pro",
          price: "999",
          unit: "/ ay",
          highlight: true,
          items: [
            "Sınırsız görüşme",
            "Sınırsız müşteri",
            "Bordro + uyum + e-Beyan",
            "Müşteri portalı",
            "Otomatik raporlar",
            "Öncelikli destek",
          ],
          href: GIRIS,
        },
        {
          name: "Büro",
          price: "2.999",
          unit: "/ ay",
          highlight: false,
          items: ["Sınırsız görüşme", "5 kullanıcı", "Takım paneli", "Müşteri portalı", "Tüm özellikler"],
          href: GIRIS,
        },
      ],
    },
  ],
  note: "İlk 14 gün ücretsiz. Kredi kartı olmadan deneyin. Dilediğinizde iptal.",
  contactLabel: "İletişim",
  startLabel: "Başlayın",
  contactPrice: "Fiyat alın",
};

export const MALI_CTA: CtaIcerik = {
  eyebrow: "Mali Müşavirlik",
  title: "Bugün başlayın.",
  titleItalic: "İlk 14 gün ücretsiz.",
  lede: "Kredi kartı gerekmez. KVKK uyumlu. Türkçe destek. Büronuza bir meslektaş daha.",
  signupHref: GIRIS,
  formLabel: "Deneme kaydı",
  nameLabel: "Ad soyad",
  emailLabel: "E-posta",
  submitLabel: "14 günü başlatın",
  submittingLabel: "Yönlendiriliyor…",
  footerNote: "Kayıt, Notya hesabınızda tamamlanır. Kredi kartı gerekmez.",
};

export const MALI_FOOTER: FooterIcerik = {
  tagline: "Mali Müşavirin Akıllı Meslektaşı.",
  // NOTYA-MALI-LOGO-01: the full Notya Mali lockup in the footer (navy/teal on the cream footer).
  logoSrc: "/mali/notya-mali-logo.png",
  marka: "Notya Mali",
  sutunlar: [
    {
      baslik: "Notya",
      baglantilar: [
        { ad: "Mali Müşavir", href: "/mali" },
        { ad: "Doktor", href: "/doktor" },
        { ad: "Giriş", href: GIRIS },
        { ad: "Ücretsiz deneyin", href: GIRIS },
      ],
    },
    {
      baslik: "Çözümler",
      baglantilar: [
        { ad: "Beyan takvimi", href: "#ozellikler" },
        { ad: "Bordro", href: "#bordro" },
        { ad: "Uyum (MASAK)", href: "#masak" },
        { ad: "e-Beyan ve e-Devlet", href: "#ebeyan" },
        { ad: "Müşteri portalı", href: "#portal" },
      ],
    },
    {
      baslik: "Mevzuat",
      baglantilar: [
        { ad: "KDV", href: "#mevzuat" },
        { ad: "Gelir Vergisi", href: "#mevzuat" },
        { ad: "Kurumlar Vergisi", href: "#mevzuat" },
        { ad: "SGK / Bordro", href: "#mevzuat" },
        { ad: "Muhtasar", href: "#mevzuat" },
      ],
    },
    {
      baslik: "Hesap",
      baglantilar: [
        { ad: "KVKK", href: "/kvkk" },
        { ad: "Kullanım Koşulları", href: "/kullanim-kosullari" },
        { ad: "Gizlilik", href: "/gizlilik" },
        { ad: "Tüm yasal metinler", href: "/yasal" },
      ],
    },
  ],
};

export const MALI_SSS: readonly SssMaddesi[] = [
  {
    soru: "Notya Mali Müşavir nedir?",
    cevap:
      "Mali müşavirler için bir çalışma sistemidir: beyan takvimini takip eder, KDV özeti ve bordro hesaplar, belgeleri sınıflar, müşteri sorularını yanıtlar ve taslaklar hazırlar. Her işlem müşavirin onayıyla kesinleşir.",
  },
  {
    soru: "Hangi mevzuat alanlarını kapsar?",
    cevap:
      "VUK, KDV, GVK, KVK ve SGK mevzuatı. Beyan takvimi, bordro, uyum kontrolü, e-Beyan taslağı ve müşteri portalı bu alanlara göre kurulur.",
  },
  {
    soru: "Beyanı doğrudan GİB'e gönderir mi?",
    cevap:
      "Hayır. Notya beyan taslağını oluşturur ve GİB formatına göre alanları kontrol eder; gönderimi ve e-imzayı kendi hesabınızla siz yaparsınız.",
  },
  {
    soru: "Ücretsiz deneyebilir miyim?",
    cevap:
      "Evet. İlk 14 gün ücretsizdir ve denemek için kredi kartı gerekmez. Dilediğinizde iptal edebilirsiniz.",
  },
  {
    soru: "Müşteri verileri nasıl korunuyor?",
    cevap:
      "Kimlik ve mali bilgiler şifreli saklanır, kayıtlar müşavir hesabına kilitlenir ve saklama süresi dolan veri imha edilir. Notya karar desteğidir; mali sorumluluk müşavire aittir.",
  },
];
