/**
 * NOTYA-MALI-LANDING-2026 — content for the /mali landing.
 *
 * This is the SINGLE source of all copy and data for the mali landing; the components under
 * components/mali-landing/* are presentation only and receive everything through props. Nothing is
 * hard-coded in the JSX, and lib/* is outside the Turkish-lint scan, but the copy is still written in
 * native Turkish (ç ğ ı İ ö ş ü).
 *
 * Design note: the mali vertical is its OWN product with its OWN brand (Notya Mali, navy + teal) and a
 * landing distinct from /doktor. These components live in components/mali-landing/* and never touch the
 * shared components/doktor-landing/* set, so the doctor landing renders byte-identical. The mali vertical
 * is Türkiye-only (VUK/KDV/GVK/KVK/SGK/GİB/Tek Düzen) and is not in the country builds.
 *
 * HONESTY (CLAUDE.md honesty rule, önce-doğrula): only shipped capability is claimed. Verified in-repo:
 *   - "Sihirli üçlü" (Z raporu → fiş, gider/fatura → fiş + öğrenilen hesap kodu, banka ekstresi eşleştirme
 *     / mutabakat): lib/mali/muhasebe/{zRaporu,giderFisi,fisMotoru,bankaEslesme,ekstre}.ts — SHIPPED.
 *   - "Tahmini kazanılan süre": lib/mali/derya/zamanKazanci.ts — a clearly-labelled ESTIMATE ("tahmini"),
 *     never a measured/claimed result. The hero figure is an explicitly labelled example.
 *   - Derya = Ayşe's brain (hafıza + öğrenme, ~10. görüşmede meslektaş): lib/mali/derya/{beyin,revizyon}.ts.
 *   - Fısıltı (proaktif katman): lib/mali/fisilti/* — SHIPPED.
 *   - Müşteri Dosyası + onay kuyruğu + kimlik kasası: lib/mali/musteri-dosyasi/* — control plane SHIPPED.
 *   - OTONOM arka plan agent (Orka/GİB'e otomatik işleme/gönderim): lib/mali/connectors/orka.ts +
 *     lib/mali/worker/* are an HONEST, connection-pending SCAFFOLD — presented as "geliştiriliyor",
 *     never as a live integration.
 *   - OCR: çalışıyor (yurt dışı ara model); TR-resident PaddleOCR host'a bağlanınca devreye girer
 *     (lib/mali/ocr/paddleOcr.ts → durum 'bekliyor' until MALI_OCR_ENDPOINT set) — stated honestly.
 * No invented customers, logos, numbers, testimonials or certifications anywhere.
 */

const GIRIS = "/giris/mali";

/* ---------------------------------------------------------------------------- shared leaf types */

export type MaliBaglanti = { etiket: string; href: string };
export type MaliRozet = { metin: string; ton?: "teal" | "sakin" | "yakinda" };

/* ----------------------------------------------------------------------------------------- nav */

export type MaliNavIcerik = {
  markSrc: string;
  wordmark: string;
  logoAria: string;
  bolumler: readonly MaliBaglanti[];
  giris: MaliBaglanti;
  kayit: MaliBaglanti;
};

export const MALI_NAV: MaliNavIcerik = {
  markSrc: "/mali/notya-mali-mark.png",
  wordmark: "notya mali",
  logoAria: "Notya Mali ana sayfaya dön",
  bolumler: [
    { etiket: "Sihirli üçlü", href: "#sihirli-uclu" },
    { etiket: "Derya", href: "#derya" },
    { etiket: "Otomasyon", href: "#otomasyon" },
    { etiket: "Fiyat", href: "#fiyat" },
  ],
  giris: { etiket: "Giriş", href: GIRIS },
  kayit: { etiket: "Ücretsiz başla", href: GIRIS },
};

/* ---------------------------------------------------------------------------------------- hero */

/** A single voucher (fiş) line in the hero's belge→fiş demo. */
export type HeroFisSatir = { hesap: string; ad: string; borc?: string; alacak?: string };

export type MaliHeroIcerik = {
  rozet: string;
  baslik1: string;
  baslikVurgu: string;
  baslik2: string;
  lede: string;
  birincil: MaliBaglanti;
  ikincil: MaliBaglanti;
  guvenNotu: string;
  gosterim: {
    belgeBaslik: string;
    belgeAltBaslik: string;
    belgeSatirlar: readonly { ad: string; tutar: string }[];
    taramaEtiket: string;
    fisBaslik: string;
    fisSatirlar: readonly HeroFisSatir[];
    dengeEtiket: string;
    kazancDeger: string;
    kazancEtiket: string;
    ornekNotu: string;
  };
};

export const MALI_HERO: MaliHeroIcerik = {
  rozet: "Mali müşavirin yapay zekâ meslektaşı",
  baslik1: "Gece ikiye kadar",
  baslikVurgu: "belge girmek",
  baslik2: "artık yok.",
  lede:
    "Derya fişi okur, yevmiye kaydını hazırlar, banka ekstresini mutabık kılar. Size yalnızca onay ve istisnalar kalır. Hesaplamaya giden saatler masanızdan kalkar.",
  birincil: { etiket: "Ücretsiz başla", href: GIRIS },
  ikincil: { etiket: "Nasıl çalıştığını gör", href: "#sihirli-uclu" },
  guvenNotu: "14 gün ücretsiz · Kredi kartı yok · Veriler KVKK’ya göre saklanır",
  gosterim: {
    belgeBaslik: "Z RAPORU",
    belgeAltBaslik: "Yazar kasa günlük kapanış",
    belgeSatirlar: [
      { ad: "Satış (%20 KDV)", tutar: "42.600,00" },
      { ad: "Satış (%10 KDV)", tutar: "8.900,00" },
      { ad: "Hesaplanan KDV", tutar: "7.890,00" },
    ],
    taramaEtiket: "Derya okuyor",
    fisBaslik: "Yevmiye taslağı",
    fisSatirlar: [
      { hesap: "100", ad: "Kasa", borc: "59.390,00" },
      { hesap: "600", ad: "Yurtiçi Satışlar", alacak: "51.500,00" },
      { hesap: "391", ad: "Hesaplanan KDV", alacak: "7.890,00" },
    ],
    dengeEtiket: "Borç = Alacak · denk",
    kazancDeger: "6 sa 40 dk",
    kazancEtiket: "bu ay kazanılan tahmini süre",
    ornekNotu: "Örnek görünüm · tahmini süre",
  },
};

/* ------------------------------------------------------------------------------ sihirli üçlü */

export type UcluKart = {
  id: string;
  etiket: string;
  baslik: string;
  ozet: string;
  adimlar: readonly string[];
  cikti: string;
};

export type MaliUcluIcerik = {
  etiket: string;
  baslik: string;
  lede: string;
  kartlar: readonly UcluKart[];
  altNot: string;
};

export const MALI_SIHIRLI_UCLU: MaliUcluIcerik = {
  etiket: "Sihirli üçlü",
  baslik: "En çok vakit alan üç iş, kendiliğinden hazır gelsin.",
  lede:
    "Fotoğrafı ya da PDF’i yükleyin. Derya belgeyi okur, Tek Düzen hesap planına göre yevmiye taslağını çıkarır, tutarları tutturur. Dengeli olmayan ya da emin olunmayan her kayıt, işaretli olarak size gelir.",
  kartlar: [
    {
      id: "z-raporu",
      etiket: "Z Raporu",
      baslik: "Günlük kapanış, satış fişine döner",
      ozet:
        "Yazar kasa Z raporunu yükleyin; KDV oranlarına göre satış ayrışır, kasa ve hesaplanan KDV kaydı taslak olarak çıkar.",
      adimlar: ["Z raporu fotoğrafı / PDF", "Orana göre satış ayrıştırma", "Yevmiye taslağı"],
      cikti: "Satış fişi taslağı",
    },
    {
      id: "fis-gider",
      etiket: "Fiş / gider OCR",
      baslik: "Fiş ve faturadan doğru hesap kodu",
      ozet:
        "Gider fişini ya da faturayı okur; satıcıyı, tutarı ve KDV’yi çıkarır. Sizin daha önce seçtiğiniz hesap kodunu öğrenir ve bir dahaki sefere kendisi önerir.",
      adimlar: ["Fiş / fatura OCR", "Öğrenilen hesap kodu", "Gider fişi taslağı"],
      cikti: "Gider fişi taslağı",
    },
    {
      id: "banka-mutabakat",
      etiket: "Banka mutabakatı",
      baslik: "Ekstre, belgelerle eşleşir",
      ozet:
        "Banka ekstresini (MT940 ya da Excel/CSV) yükleyin; satırlar belgelerle eşleştirilir, dip toplam tutturulur. Eşleşmeyenler tek listede önünüze gelir.",
      adimlar: ["Ekstre (MT940 / Excel)", "Satır–belge eşleştirme", "Dip toplam kontrolü"],
      cikti: "Mutabakat özeti",
    },
  ],
  altNot:
    "Her taslak sizin onayınızla kesinleşir. Derya kayıt tutmaz, kayda hazırlar; defteri siz kapatırsınız.",
};

/* ---------------------------------------------------------------------------------------- Derya */

export type MaliDeryaIcerik = {
  etiket: string;
  baslik: string;
  lede: string;
  yetkinlikler: readonly { baslik: string; metin: string }[];
  musavirEtiket: string;
  deryaEtiket: string;
  sahne: {
    ilkEtiket: string;
    ilkSoru: string;
    ilkYanit: string;
    onucEtiket: string;
    onucSoru: string;
    onucYanit: string;
    altNot: string;
  };
  ornekNotu: string;
};

export const MALI_DERYA: MaliDeryaIcerik = {
  etiket: "Derya",
  baslik: "Yıllardır birlikte çalıştığınız bir meslektaş gibi.",
  lede:
    "Derya; VUK, KDV, GVK ve SGK mevzuatına hâkim, sesli ve yazılı çalışan bir yapay zekâ mali müşavir. Her mükellefin tercihini ve sizin açıklama stilinizi hatırlar; aynı şeyi ikinci kez söyletmez. Onuncu görüşmede sizi zaten tanır.",
  yetkinlikler: [
    { baslik: "Sesli ve yazılı", metin: "Konuşarak ya da yazarak sorun; dönem verisinden taslağı hazırlar." },
    { baslik: "Stilinizi öğrenir", metin: "Hesap kodu, açıklama ve dönem tercihinizi hatırlar, öne çıkarır." },
    { baslik: "Mevzuata bağlı", metin: "Beyan takvimi, tevsik sınırı ve stopaj kuralları hep gözünün önünde." },
  ],
  musavirEtiket: "Müşavir",
  deryaEtiket: "Derya",
  sahne: {
    ilkEtiket: "1. görüşme",
    ilkSoru: "ABC Ltd KDV yaz.",
    ilkYanit: "Hangi dönem için yazayım? Açıklama stilinizi de belirtir misiniz?",
    onucEtiket: "10. görüşme",
    onucSoru: "ABC Ltd KDV yaz.",
    onucYanit:
      "Aralık dönemi, bildiğiniz standart açıklamanızla hazırlıyorum. Onaylıyor musunuz?",
    altNot: "Sormadınız. Derya hatırladı.",
  },
  ornekNotu: "Kurgusal örnek görüşme · gerçek kullanımda her işlem müşavir onayına bağlıdır",
};

/* ------------------------------------------------------------------------------------ otomasyon */

export type MaliOtomasyonIcerik = {
  etiket: string;
  yakindaRozet: string;
  baslik: string;
  lede: string;
  adimlar: readonly { baslik: string; metin: string; durum: "hazir" | "gelistiriliyor" }[];
  simdiBaslik: string;
  simdiMetin: string;
  hazirEtiket: string;
  gelistiriliyorEtiket: string;
};

export const MALI_OTOMASYON: MaliOtomasyonIcerik = {
  etiket: "Müşteri Dosyası",
  yakindaRozet: "Geliştiriliyor",
  baslik: "Yetkiyi bir kez verin, gerisini Derya yürütsün.",
  lede:
    "Her mükellef için tek bir dosya: belgeler, yetki ve KVKK onayı, muhasebe programı bağlantısı ve onay kuyruğu bir arada. Hedef net: kimlik bilgisini bir kez girin, günlük işlemeyi arka planda Derya yapsın, önünüze yalnızca onay gelsin.",
  adimlar: [
    {
      baslik: "Müşteri Dosyası ve onay kuyruğu",
      metin: "Mükellef dosyası, şifreli kimlik kasası, yetki/KVKK onayı ve onay bekleyen işlemler bugün çalışıyor.",
      durum: "hazir",
    },
    {
      baslik: "Arka plan işleme ajanı",
      metin: "Belgeleri gün içinde kendiliğinden işleyen arka plan ajanı; denetim kaydı ve onay kapısıyla geliyor.",
      durum: "gelistiriliyor",
    },
    {
      baslik: "Muhasebe programına yazma (Orka, Logo…)",
      metin: "Resmî API’ler üzerinden fiş yazma; bağlantı ve test tamamlanınca açılacak. Uydurma entegrasyon yok.",
      durum: "gelistiriliyor",
    },
  ],
  simdiBaslik: "Bugün elinizde olan",
  simdiMetin:
    "Müşteri Dosyası, kimlik kasası, yetki ve onay kuyruğu şimdiden kullanımda. Otomatik işleme ve programa yazma dürüstçe geliştiriliyor; hazır olmadan canlı diye sunulmaz.",
  hazirEtiket: "Hazır",
  gelistiriliyorEtiket: "Geliştiriliyor",
};

/* -------------------------------------------------------------------------------------- fısıltı */

export type MaliFisiltiIcerik = {
  etiket: string;
  baslik: string;
  lede: string;
  uyarilar: readonly { baslik: string; metin: string }[];
  altNot: string;
};

export const MALI_FISILTI: MaliFisiltiIcerik = {
  etiket: "Fısıltı",
  baslik: "Hiçbir mükellefin işi gözden kaçmasın.",
  lede:
    "Fısıltı arka planda bekler, araya girmez. Yaklaşan beyan son günlerini, eksik belgeleri, onay bekleyen işlemleri ve geç kalan işleri tek akışta önünüze fısıldar — siz sormadan.",
  uyarilar: [
    { baslik: "Beyan son günü yaklaşıyor", metin: "KDV, muhtasar, geçici ve kurumlar vergisi — hiç kaçmadan." },
    { baslik: "Eksik belge var", metin: "Dönem kapanmadan hangi mükellefin neyi eksik, görürsünüz." },
    { baslik: "Onay bekleyen işlem", metin: "Taslaklar birikmeden, tek yerden onaya." },
    { baslik: "Mevzuat değişti", metin: "Resmî kaynaklardan gelen değişiklik, ilgili mükellefe bağlanır." },
  ],
  altNot: "Her fısıltı bir bağlantıdır: tıklarsınız, tam ilgili ekrana gidersiniz.",
};

/* ----------------------------------------------------------------------------- özellik ızgarası */

export type MaliOzellik = { baslik: string; metin: string; ikon: string };

export type MaliOzellikIcerik = {
  etiket: string;
  baslik: string;
  lede: string;
  ozellikler: readonly MaliOzellik[];
};

export const MALI_OZELLIKLER: MaliOzellikIcerik = {
  etiket: "Büronun geri kalanı",
  baslik: "Bir büronun yürümesi için gereken her şey, aynı yerde.",
  lede:
    "Sihirli üçlünün ötesinde, günlük işin tamamı: toplama, takvim, bordro, uyum ve iletişim. Hepsi tek uygulamada, mobil ve masaüstünde.",
  ozellikler: [
    {
      ikon: "belge",
      baslik: "Belge toplama ve müşteri portalı",
      metin: "Mükellef, kendi güvenli sayfasından belge yükler; durumunu görür. Telefon trafiğiniz azalır.",
    },
    {
      ikon: "takvim",
      baslik: "Beyan takvimi ve e-Beyan taslağı",
      metin: "Tüm beyan ve bildirge son günleri takvimde; taslak GİB formatına göre hazır, gönderim sizde.",
    },
    {
      ikon: "bordro",
      baslik: "Bordro ve SGK",
      metin: "Brüt–net, SGK ve vergi kesintileri, asgari ücret istisnası; toplu bordro ve APHB/e-Bildirge.",
    },
    {
      ikon: "uyum",
      baslik: "MASAK ve mevzuat uyarıları",
      metin: "Nakit ve tevsik sınırı, olağan dışı işlem; resmî kaynaklardan mevzuat değişikliği takibi.",
    },
    {
      ikon: "mukellef",
      baslik: "Çoklu mükellef",
      metin: "Onlarca mükellefi tek panelden yönetin; her birinin dönemi ve durumu bir bakışta.",
    },
    {
      ikon: "cihaz",
      baslik: "Mobil ve masaüstü",
      metin: "Büroda masaüstü, yoldayken telefon — aynı dosya, aynı görünüm, kaldığınız yerden.",
    },
  ],
};

/* --------------------------------------------------------------------------------------- güven */

export type MaliGuvenIcerik = {
  etiket: string;
  baslik: string;
  lede: string;
  maddeler: readonly { baslik: string; metin: string }[];
};

export const MALI_GUVEN: MaliGuvenIcerik = {
  etiket: "Güven",
  baslik: "Mükellef verisi, hak ettiği ciddiyetle korunur.",
  lede: "Mali veri hassastır. Notya bunu bir özellik değil, zemin kabul eder.",
  maddeler: [
    { baslik: "KVKK", metin: "Mükellef verileri KVKK’ya göre saklanır; süresi dolan veri imha edilir." },
    { baslik: "AES-256", metin: "Kimlik ve mali bilgiler şifrelenir; kayıtlar müşavir hesabına kilitlenir." },
    {
      baslik: "Türkiye’de OCR",
      metin:
        "Belge okuma bugün çalışıyor; yurt içinde (TR-resident) çalışan PaddleOCR, kendi sunucumuz devreye girince açılacak — belge görüntüsü Türkiye’den çıkmaz.",
    },
    {
      baslik: "Karar desteği",
      metin: "Notya karar desteğidir; beyan ve mali sorumluluk müşavire aittir. Son söz her zaman sizde.",
    },
  ],
};

/* --------------------------------------------------------------------------------------- fiyat */

export type MaliPlan = {
  ad: string;
  fiyat: string;
  birim: string;
  one?: boolean;
  maddeler: readonly string[];
  href: string;
};

export type MaliFiyatIcerik = {
  etiket: string;
  baslik: string;
  lede: string;
  planlar: readonly MaliPlan[];
  not: string;
  baslaEtiket: string;
  oneCikanEtiket: string;
};

export const MALI_FIYAT: MaliFiyatIcerik = {
  etiket: "Fiyat",
  baslik: "Sade, şeffaf, adil.",
  lede: "İlk 14 gün ücretsiz. Kredi kartı olmadan deneyin, dilediğinizde iptal edin. Fiyatlar USD bazlıdır; TRY karşılığı güncel kura göredir.",
  planlar: [
    {
      ad: "Başlangıç",
      fiyat: "$29",
      birim: "/ ay (≈ 1.480 ₺)",
      maddeler: ["30 aktif mükellef", "Sınırsız belge yükleme", "Beyan takvimi", "Bordro hesaplama", "Fısıltı hatırlatmaları"],
      href: GIRIS,
    },
    {
      ad: "Pro",
      fiyat: "$59",
      birim: "/ ay (≈ 3.010 ₺)",
      one: true,
      maddeler: [
        "Sınırsız mükellef",
        "Sihirli üçlü (Z / fiş / banka)",
        "Bordro + uyum + e-Beyan taslağı",
        "Müşteri portalı",
        "Derya — sesli ve yazılı",
        "Öncelikli destek",
      ],
      href: GIRIS,
    },
    {
      ad: "Büro",
      fiyat: "$239",
      birim: "/ ay (≈ 12.190 ₺) · 5 kullanıcı",
      maddeler: ["5 kullanıcı", "Takım paneli", "Müşteri portalı", "Tüm özellikler", "Büro geçiş desteği", "Ek kullanıcı $49 / ay"],
      href: GIRIS,
    },
  ],
  not: "Fiyatlar USD bazlıdır (KDV hariç). TRY karşılıkları yaklaşık 1 USD = 51 ₺ kuruyla hesaplanmıştır ve güncel kura göre değişebilir. Yıllık ödemede iki ay hediye.",
  baslaEtiket: "Başla",
  oneCikanEtiket: "Öne çıkan",
};

export const MALI_SSS_BASLIK = "Sık sorulan sorular";

/* ------------------------------------------------------------------------------------------ sss */

export type MaliSoru = { soru: string; cevap: string };

export const MALI_SSS: readonly MaliSoru[] = [
  {
    soru: "Notya Mali tam olarak ne yapar?",
    cevap:
      "Mali müşavirler için bir çalışma sistemidir. Z raporunu, fişi ve faturayı okuyup yevmiye taslağına çevirir, banka ekstresini mutabık kılar, beyan takvimini takip eder, bordro hesaplar ve müşteri sorularını yanıtlar. Her işlem müşavirin onayıyla kesinleşir.",
  },
  {
    soru: "Beyanı doğrudan GİB’e gönderir mi?",
    cevap:
      "Hayır. Notya beyan taslağını oluşturur ve GİB formatına göre alanları kontrol eder; gönderimi ve e-imzayı kendi hesabınızla siz yaparsınız.",
  },
  {
    soru: "Muhasebe programına (Orka, Logo…) otomatik fiş yazıyor mu?",
    cevap:
      "Henüz değil, dürüst olalım. Müşteri Dosyası, onay kuyruğu ve kimlik kasası bugün çalışıyor; programa resmî API üzerinden yazma ve arka planda otomatik işleme geliştiriliyor. Bağlantı ve test tamamlanmadan bu özellik canlı diye sunulmaz.",
  },
  {
    soru: "Belge okuma (OCR) ne kadar güvenilir ve veriler nerede?",
    cevap:
      "OCR bugün çalışıyor. Türkiye’de (TR-resident) çalışan PaddleOCR kendi sunucumuz devreye girince açılacak; o zaman belge görüntüsü Türkiye’den çıkmadan işlenir. Bugün de kimlik ve mali bilgiler şifreli saklanır.",
  },
  {
    soru: "Verilerim nasıl korunuyor?",
    cevap:
      "Kimlik ve mali bilgiler AES-256 ile şifreli saklanır, kayıtlar müşavir hesabına kilitlenir ve saklama süresi dolan veri KVKK’ya göre imha edilir. Notya karar desteğidir; mali sorumluluk müşavire aittir.",
  },
  {
    soru: "Ücretsiz deneyebilir miyim?",
    cevap: "Evet. İlk 14 gün ücretsizdir ve denemek için kredi kartı gerekmez. Dilediğinizde iptal edebilirsiniz.",
  },
];

/* ------------------------------------------------------------------------------------- son çağrı */

export type MaliSonCagriIcerik = {
  baslik: string;
  baslikVurgu: string;
  lede: string;
  birincil: MaliBaglanti;
  not: string;
};

export const MALI_SON_CAGRI: MaliSonCagriIcerik = {
  baslik: "Bu akşam defteri daha erken kapatın.",
  baslikVurgu: "İlk 14 gün ücretsiz.",
  lede: "Kredi kartı gerekmez. KVKK uyumlu. Türkçe destek. Büronuza bir meslektaş daha.",
  birincil: { etiket: "Ücretsiz başla", href: GIRIS },
  not: "Kayıt, Notya hesabınızda tamamlanır.",
};

/* --------------------------------------------------------------------------------------- footer */

export type MaliFooterIcerik = {
  logoSrc: string;
  marka: string;
  tagline: string;
  sutunlar: readonly { baslik: string; baglantilar: readonly MaliBaglanti[] }[];
  altNot: string;
};

export const MALI_FOOTER: MaliFooterIcerik = {
  logoSrc: "/mali/notya-mali-logo.png",
  marka: "Notya Mali",
  tagline: "Mali müşavirin yapay zekâ meslektaşı.",
  sutunlar: [
    {
      baslik: "Ürün",
      baglantilar: [
        { etiket: "Sihirli üçlü", href: "#sihirli-uclu" },
        { etiket: "Derya", href: "#derya" },
        { etiket: "Otomasyon", href: "#otomasyon" },
        { etiket: "Fısıltı", href: "#fisilti" },
        { etiket: "Fiyat", href: "#fiyat" },
      ],
    },
    {
      baslik: "Büro",
      baglantilar: [
        { etiket: "Belge ve portal", href: "#ozellikler" },
        { etiket: "Beyan ve e-Beyan", href: "#ozellikler" },
        { etiket: "Bordro ve SGK", href: "#ozellikler" },
        { etiket: "MASAK ve mevzuat", href: "#ozellikler" },
      ],
    },
    {
      baslik: "Notya",
      baglantilar: [
        { etiket: "Doktor", href: "/doktor" },
        { etiket: "Giriş", href: GIRIS },
        { etiket: "Ücretsiz başla", href: GIRIS },
      ],
    },
    {
      baslik: "Yasal",
      baglantilar: [
        { etiket: "KVKK", href: "/kvkk" },
        { etiket: "Kullanım Koşulları", href: "/kullanim-kosullari" },
        { etiket: "Gizlilik", href: "/gizlilik" },
        { etiket: "Tüm yasal metinler", href: "/yasal" },
      ],
    },
  ],
  altNot: "Notya karar desteğidir; beyan ve mali sorumluluk müşavire aittir.",
};
