/**
 * SEO-2026-11 — content of /branslar and /branslar/[slug]: 30 medical branşlar (lib/doktor/specialties.ts) and the
 * 10 Özel Branşlar (lib/specialties/klinikDikey.ts). Names come from those registries; the branş tool list on each
 * page is read from the product's own tool catalogs (lib/doktor/doktorAraclari.ts, lib/klinik/klinikAraclari.ts),
 * so the page can never list a tool the app does not have. The assistant's name comes from
 * lib/asistan/bransAsistanPersonasi.ts (Ayşe Kaya only in Pediatri).
 *
 * Every sentence here was checked against the code on main (önce doğrula, 2026-11-29). Rules: no "AI" /
 * "yapay zekâ", "muayene notu" never "SOAP", no integration claims (Notya PREPARES text for e-Nabız / MBYS /
 * Medula; the doctor enters it there), no usage numbers, no diagnosis claims.
 */
import { SPECIALTIES } from "@/lib/doktor/specialties";
import { KLINIK_ETIKET, KLINIK_YENI_SLUGS, type KlinikYeniSlug } from "@/lib/specialties/klinikDikey";
import type { SssMaddesi } from "./site";

export type BransBolumu = { baslik: string; metin: string; maddeler?: readonly string[]; ozellik?: string };

export type BransSayfasi = {
  slug: string;
  /** Product key: SPECIALTIES[].key or a KlinikYeniSlug. */
  anahtar: string;
  ad: string;
  grup: "tip" | "ozel";
  /** Who uses it, for the copy: "hekim", "fizyoterapist" … */
  kullanici: string;
  baslik: string;
  aciklama: string;
  h1: string;
  giris: string;
  /** Name of this branş's own section on the patient's Sağlığım page. */
  portal?: string;
  derin?: boolean;
  bolumler?: readonly BransBolumu[];
  sss?: readonly SssMaddesi[];
  /** Embed the intro video (it shows a pediatri visit). */
  tanitimVideosu?: boolean;
  ilgiliOzellikler: readonly string[];
  ilgiliRehber: readonly string[];
};

const ORTAK_OZELLIK = ["muayene-notu", "recete-ve-mbys", "hasta-portali", "randevu-ve-hasta-bilgi-formu"] as const;

// ───────────────────────── Deep pages: Notya's first market ─────────────────────────

const PEDIATRI: BransSayfasi = {
  slug: "pediatri",
  anahtar: "pediatri",
  ad: "Pediatri",
  grup: "tip",
  kullanici: "hekim",
  derin: true,
  tanitimVideosu: true,
  baslik: "Pediatri için Muayene Notu, Aşı ve Büyüme Takibi | Notya",
  aciklama:
    "Çocuk hekimleri için Notya: muayene notu, SB aşı takvimi ve telafi planı, Neyzi büyüme eğrileri, gelişim ve tarama paneli, veliye özel Sağlığım sayfası.",
  h1: "Pediatri için Notya: muayene notu, aşı ve büyüme takibi tek yerde",
  giris:
    "Pediatri muayenehanesinin günü aynı soruların etrafında döner: aşısı tam mı, büyümesi yolunda mı, bu yaşta hangi tarama yapılmalı? Notya muayeneyi dinler, muayene notunu yazar ve bu soruların cevabını çocuğun dosyasında hazır tutar. Pediatri asistanının adı Ayşe Kaya'dır.",
  portal: "Büyüme eğrisi, Aşı Karnesi ve Aşı Bilgilendirme",
  bolumler: [
    {
      baslik: "Muayene notu, muayene biter bitmez",
      metin:
        "Muayene sırasında konuşmanız Türkçe yazıya dökülür; seans bitince muayene notu ateş, kilo, boy ve gelişim gibi pediatri alanlarıyla birlikte hazır olur. Not, siz onaylayınca kesinleşir. 18 yaş altındaki her hastada metinler veliye hitap eder.",
      ozellik: "muayene-notu",
    },
    {
      baslik: "SB aşı takvimi ve telafi planı",
      metin:
        "Aşı sekmesi T.C. Sağlık Bakanlığı Ulusal Aşı Takvimi'ni (6'lı karma dönemi) esas alır ve her aşıyı yapıldı, zamanı geldi ya da gecikti olarak gösterir.",
      maddeler: [
        "Bugün yapılabilecek aşılar ve seriyi baştan başlatmayan telafi planı",
        "Takvim dışı (özel) aşılar kayıtta ayrı görünür",
        "Kâğıt aşı kartının fotoğrafı okunur; kimlik alanları gönderilmeden önce cihazda gizlenir",
        "Aşı Karnesi velinin Sağlığım sayfasında ve PDF olarak",
        "Dijital aşı bilgilendirme ve onam akışı (yalnız Pediatri)",
      ],
      ozellik: "asi-takibi",
    },
    {
      baslik: "Türk çocukları için büyüme eğrileri",
      metin:
        "Kilo, boy, baş çevresi ve VKİ için Neyzi (Türk çocukları referansı) ve WHO eğrileri arasında tek dokunuşla geçersiniz; persentil ve z-skor anında hesaplanır.",
      maddeler: [
        "Persentil kayması ve büyüme hızı (cm/yıl)",
        "Anne-baba boyuna göre hedef boy",
        "Prematüre bebekte düzeltilmiş yaşla yan yana persentil",
        "Hasta bilgi formundaki doğum ölçümleri eğride ilk nokta olarak görünür",
      ],
      ozellik: "buyume-egrileri",
    },
    {
      baslik: "Gelişim ve tarama paneli",
      metin:
        "Bu vizitte hangi tarama yapılmalı sorusunun cevabı tek ekranda: işitme, görme, gelişim (GİDR), M-CHAT-R/F, D vitamini ve demir. İşaretlediğiniz madde muayene formuna eklenir. Prematüre bebekler için ROP, kraniyal USG, işitme, demir ve RSV takip kalemlerini içeren bir plan da hazırdır.",
    },
    {
      baslik: "Kiloya göre doz ve reçete",
      metin:
        "Doz hesaplayıcı girdiğiniz mg/kg ve konsantrasyonla doz başına mg ve mL'yi, günlük toplamı ve tavan uyarısını gösterir. Reçete taslağı Medula'ya kopyalamaya hazır metin olarak çıkar; reçeteyi Medula'da kendi e-imzanızla siz yazarsınız.",
      ozellik: "recete-ve-mbys",
    },
    {
      baslik: "Takipten düşen çocuk kalmasın",
      metin:
        "Pediatri kohort paneli aşısı geciken, izlemi kaçan, persentili kayan ve taraması geciken çocukları listeler; veliye hatırlatmayı tek dokunuşla gönderirsiniz.",
    },
    {
      baslik: "Velinin cebinde: Sağlığım",
      metin:
        "Her çocuğa uygulama indirmeden açılan, PIN'li bir sayfa: büyüme eğrisi, Aşı Karnesi, ziyaret özeti, ilaçlar, mesajlar ve (açtıysanız) online randevu. Sayfa sizin adınızla açılır; paylaşılan her bilgi sizin onayınızdan geçer.",
      ozellik: "hasta-portali",
    },
  ],
  sss: [
    {
      soru: "Notya Türk çocuklarının büyüme eğrilerini kullanıyor mu?",
      cevap:
        "Evet. Büyüme sekmesi Neyzi ve arkadaşlarının 2015'te yayımlanan Türk çocukları referans değerlerini kullanır; isterseniz tek dokunuşla WHO eğrilerine geçebilirsiniz. Persentil ve z-skor ölçüm girildiği anda hesaplanır.",
    },
    {
      soru: "Aşı takvimi güncel mi?",
      cevap:
        "Aşı sekmesi Sağlık Bakanlığı Ulusal Aşı Takvimi'nin 6'lı karma dönemini esas alır ve takvim yılda en az bir kez gözden geçirilir. Resmî yazısı henüz doğrulanamayan değişiklikler ekranda not olarak belirtilir; son karar her zaman hekimindir.",
    },
    {
      soru: "Notya tanı koyar veya tedaviye karar verir mi?",
      cevap:
        "Hayır. Notya kayıt ve karar destek aracıdır: notu, hesapları ve taslakları hazırlar, uyarır. Tanı ve tedavi kararı hekime aittir; hiçbir not ya da reçete sizin onayınız olmadan kesinleşmez.",
    },
    {
      soru: "Notya e-Nabız veya Medula'ya kendiliğinden gönderim yapar mı?",
      cevap:
        "Hayır. Notya muayene notunu, tanıyı ve reçete taslağını e-Nabız, MBYS ve Medula ekranlarına kopyalamaya hazır hâle getirir; kaydı ilgili sistemde kendi hesabınızla siz yaparsınız.",
    },
    {
      soru: "Velilerin bir uygulama indirmesi gerekiyor mu?",
      cevap:
        "Hayır. Veli, size ait bağlantıyı açıp PIN'iyle girer; Sağlığım sayfası telefonda tarayıcıda çalışır. İsterse ana ekrana ekleyebilir.",
    },
  ],
  ilgiliOzellikler: ["asi-takibi", "buyume-egrileri", "muayene-notu", "hasta-portali", "randevu-ve-hasta-bilgi-formu"],
  ilgiliRehber: ["cocuk-asi-takvimi-2026", "turk-buyume-egrileri-persentil", "pediatride-zaman-yonetimi"],
};

const KADIN_DOGUM: BransSayfasi = {
  slug: "kadin-hastaliklari-dogum",
  anahtar: "kadin-hastaliklari-dogum",
  ad: "Kadın Hastalıkları ve Doğum",
  grup: "tip",
  kullanici: "hekim",
  derin: true,
  baslik: "Kadın Hastalıkları ve Doğum: Gebelik Takibi | Notya",
  aciklama:
    "Kadın hastalıkları ve doğum hekimleri için Notya: gebelik haftası ve DÖBYR izlem pencereleri, riskli gebelik araçları, jinekoloji tarama vadeleri, onam.",
  h1: "Kadın Hastalıkları ve Doğum için Notya: gebelik ve jinekoloji takibi",
  giris:
    "Gebelik takibi tarih penceresi demektir: hangi tarama açık, hangisi kapanmak üzere, hangisi kaçtı? Notya muayene notunu yazarken bu pencereleri sizin yerinize sayar ve jinekoloji tarama vadelerini her kadın hastada hazır tutar. Bu branşta asistanın adı Fatma Çelik'tir.",
  portal: "Gebeliğim ve jinekoloji hatırlatmaları",
  bolumler: [
    {
      baslik: "Muayene notu, jinekolojik öyküsüyle",
      metin:
        "Muayene sırasında konuşmanız yazıya dökülür; muayene notu jinekolojik anamnez alanlarıyla birlikte hazırlanır ve sizin onayınızla kesinleşir.",
      ozellik: "muayene-notu",
    },
    {
      baslik: "Gebelik takvimi: açık, kapanmak üzere, kaçırıldı",
      metin:
        "Son adet tarihi, USG ya da CRL'den gebelik haftası ve tahmini doğum tarihi hesaplanır. Sağlık Bakanlığı Doğum Öncesi Bakım Yönetim Rehberi'ndeki izlemler ve tarama pencereleri haftasıyla birlikte listelenir.",
      maddeler: [
        "Tarama pencereleri hafta ve gün düzeyinde (ör. 11+0 – 13+6)",
        "Rh negatif, GBS ve OGTT gibi koşula bağlı görevler",
        "Kaçan bir tarama için yazılı alternatif önerisi",
      ],
    },
    {
      baslik: "Riskli gebelikte karar desteği",
      metin:
        "Obstetrik risk aracı preeklampside aspirin penceresini, gestasyonel diyabet riskini ve SSVD alanlarını bir arada gösterir; sezaryen endikasyon notunu hekim kilitler. Erken doğum risk panelinde serviks uzunluğu günlüğü ve trendi, önceki erken doğum, PPROM ve antenatal steroid kürleri izlenir.",
    },
    {
      baslik: "Doğum ve analık raporu",
      metin:
        "Tahmini doğum tarihinden SGK analık istirahati tarihleri hesaplanır; erken ya da geç doğumda yeniden hesaplanır ve istirahat raporu taslağı hazırlanır.",
    },
    {
      baslik: "Jinekoloji: tarama vadeleri ve sınıflamalar",
      metin:
        "Gebe olsun olmasın her kadın hastada smear, HPV-DNA, mamografi ve RİA kontrol vadeleri hesaplanır. Sınıflama ve skorlamalar tek yerde:",
      maddeler: [
        "Kontrasepsiyonda yöntem başına WHO MEC 1–4 ve gerekçesi",
        "Adneksiyal kitlede IOTA Basit Kurallar ve O-RADS US girdileri",
        "FIGO PALM-COEIN, myom tipleri ve endometriozis evrelemesi",
        "Bishop, Robson ve kanama izlemi için doğumhane hesapları",
      ],
    },
    {
      baslik: "Onam formları ve kohort paneli",
      metin:
        "16 işlem için işleme özgü bilgilendirilmiş onam formu belge numarasıyla yazdırılır. Kohort paneli lohusa 1. ve 6. hafta izlemlerini, kapanan tarama pencerelerini, OGTT, anti-D ve GBS gibi bekleyen işleri listeler.",
    },
    {
      baslik: "Hastanın cebinde: Gebeliğim",
      metin:
        "Aktif gebeliği olan hasta Sağlığım sayfasında gebelik haftasını ve izlem takvimini görür; tehlike işaretlerinde 112 ve doğumhane yönlendirmesi yazılıdır. Jinekoloji hatırlatmaları bilgilendirme amaçlıdır; sonuç ve plan hekimdedir.",
      ozellik: "hasta-portali",
    },
  ],
  sss: [
    {
      soru: "Gebelik haftası ve tarama pencereleri neye göre hesaplanıyor?",
      cevap:
        "Gebelik haftası son adet tarihi, USG veya CRL ölçümünden hesaplanır. İzlem ve tarama pencereleri Sağlık Bakanlığı Doğum Öncesi Bakım Yönetim Rehberi esas alınarak listelenir; her pencere açık, kapanmak üzere veya kaçırıldı olarak işaretlenir.",
    },
    {
      soru: "Notya sezaryen endikasyonuna karar verir mi?",
      cevap:
        "Hayır. Endikasyonu hekim seçer ve kilitler; Notya yalnızca notu ve zaman kaydını hazırlar. Risk araçları karar desteğidir, tanı değildir.",
    },
    {
      soru: "Hastam gebelik takibini telefonundan görebilir mi?",
      cevap:
        "Evet. Aktif gebeliği olan hasta Sağlığım sayfasında Gebeliğim bölümünü görür: gebelik haftası, izlem takvimi ve tehlike işaretlerinde ne yapacağı. Uygulama indirmek gerekmez.",
    },
    {
      soru: "Analık istirahati raporunu Notya SGK'ya gönderir mi?",
      cevap:
        "Hayır. Notya tarihleri hesaplar ve rapor taslağını hazırlar; raporu ilgili sistemde siz düzenlersiniz.",
    },
  ],
  ilgiliOzellikler: ["muayene-notu", "hasta-portali", "recete-ve-mbys", "randevu-ve-hasta-bilgi-formu", "belge-ekleme"],
  ilgiliRehber: ["gebelik-izlemi-dobyr-2026", "muayene-notu-nasil-yazilir", "hasta-bilgi-formu"],
};

const DERMATOLOJI: BransSayfasi = {
  slug: "dermatoloji",
  anahtar: "dermatoloji",
  ad: "Dermatoloji",
  grup: "tip",
  kullanici: "hekim",
  derin: true,
  baslik: "Dermatoloji için Muayene Notu ve Lezyon Takibi | Notya",
  aciklama:
    "Dermatologlar için Notya: lezyon ve foto serisi, PASI/EASI skorları, izotretinoin kontrolleri, fototerapi defteri, yama testi takvimi ve hasta sayfası.",
  h1: "Dermatoloji için Notya: lezyon, skor ve tedavi takibi",
  giris:
    "Dermatolojide takip görüntü ve tarih demektir: aynı lezyon üç ay önce nasıldı, β-hCG ne zaman, fototerapide kümülatif doz kaç? Notya muayene notunu yazar ve bu soruların cevabını hastanın dosyasında düzenli tutar. Bu branşta asistanın adı Selin Aksoy'dur.",
  portal: "Derim",
  bolumler: [
    {
      baslik: "Muayene notu ve lezyon kaydı",
      metin:
        "Muayene notu lezyon ve efloresans alanlarıyla hazırlanır. Lezyonlar vücut haritasında işaretlenir; aynı lezyonun fotoğrafları tarih sırasıyla bir seride toplanır, dermoskopi görüntüleri ayrı galeride durur.",
      maddeler: [
        "ABCDE bulguları, dermoskopi notu ve çirkin ördek işareti",
        "Şüpheli bulguda acil bayrağı ve sevk görevi — karar sizindir",
        "Biyopsi işlem notu; patoloji sonucu aynı lezyona bağlanır",
      ],
      ozellik: "muayene-notu",
    },
    {
      baslik: "Skorlar vizitten vizite",
      metin:
        "PASI ve EASI bölge skorları, toplam ve şiddet bandı tek ekranda hesaplanır; DLQI gibi skorlar önceki ölçümle yan yana görünür.",
    },
    {
      baslik: "İzotretinoin kontrolleri",
      metin:
        "Gebelik önleme programı için β-hCG, kontrasepsiyon, siklus günü ve reçete süresi tek kontrol ekranında izlenir; eksik madde varsa reçeteden önce görürsünüz.",
    },
    {
      baslik: "Fototerapi defteri ve yama testi",
      metin:
        "Fototerapide cihaz, J/cm², kümülatif doz ve MED kaydı tutulur; yanık bayrağı işaretlenir. Yama testinde uygulama günü D2 ve D4 okuma takvimine dönüşür; Avrupa baz serisi antijenleri listelidir.",
    },
    {
      baslik: "Biyolojik tedavi için SUT taslağı",
      metin:
        "PASI / DLQI, tarama ve önceki tedavi basamakları kopyalanabilir bir rapor taslağında toplanır. Raporu ilgili sistemde siz düzenlersiniz.",
      ozellik: "recete-ve-mbys",
    },
    {
      baslik: "Kohort paneli",
      metin:
        "Tüm vücut cilt muayenesi zamanı gelen, yama okuması ya da fototerapi seansı bekleyen, β-hCG veya lab kontrolü geciken hastalar tek listede; hatırlatma tek dokunuşla gider.",
    },
    {
      baslik: "Hastanın cebinde: Derim",
      metin:
        "Hasta Sağlığım sayfasındaki Derim bölümünde aylık β-hCG vadesini, fototerapi seansını, yama okuma günlerini, yara ve dikiş kontrollerini ve kontrol fotoğrafı hatırlatmalarını görür. İçerik hatırlatmadır; tanı dili kullanılmaz.",
      ozellik: "hasta-portali",
    },
  ],
  sss: [
    {
      soru: "Notya lezyon fotoğrafından tanı koyar mı?",
      cevap:
        "Hayır. Fotoğraflar ve dermoskopi görüntüleri kayıt ve karşılaştırma içindir; şüpheli bulgu işaretleri karar desteğidir. Tanı, biyopsi ve sevk kararı hekime aittir.",
    },
    {
      soru: "İzotretinoin hastalarında aylık kontrolleri nasıl takip ederim?",
      cevap:
        "İzotretinoin kontrol ekranında β-hCG, kontrasepsiyon, siklus günü ve reçete süresi birlikte izlenir; kohort paneli geciken β-hCG kontrolünü listeler, hasta da vadesini kendi Sağlığım sayfasında görür.",
    },
    {
      soru: "Aynı lezyonu zaman içinde karşılaştırabilir miyim?",
      cevap:
        "Evet. Aynı lezyona ait fotoğraflar tarih sırasıyla tek seride toplanır; patoloji sonucu da aynı lezyon kaydına bağlanır.",
    },
    {
      soru: "Estetik dermatoloji kliniğim için ayrı bir sayfa var mı?",
      cevap:
        "Evet. Lazer, akne bakımı ve seans takibi yapan merkezler için Notya Klinik altındaki Dermatoloji Merkezi çalışma alanı ayrı kurulur.",
    },
  ],
  ilgiliOzellikler: ["muayene-notu", "belge-ekleme", "hasta-portali", "recete-ve-mbys", "konsultasyon"],
  ilgiliRehber: ["muayene-notu-nasil-yazilir", "kvkk-hekim-hasta-verisi"],
};

// ───────────────────────── Other medical branşlar (short, branş-specific) ─────────────────────────

type KisaTip = Pick<BransSayfasi, "anahtar" | "baslik" | "aciklama" | "giris" | "portal"> & {
  ilgiliOzellikler?: readonly string[];
  ilgiliRehber?: readonly string[];
};

const KISA_TIP: readonly KisaTip[] = [
  {
    anahtar: "kardiyoloji",
    baslik: "Kardiyoloji için Muayene Notu ve KV Risk | Notya",
    aciklama:
      "Kardiyologlar için Notya: muayene notu, SCORE2 ile kardiyovasküler risk, hipertansiyon ve kalp yetersizliği izlemi, SGK rapor taslağı ve hasta sayfası.",
    giris:
      "Kardiyoloji muayenesinde EKG, EF ve NYHA alanları muayene notuna yerleşir. SCORE2 ile 10 yıllık risk, hipertansiyon ve kalp yetersizliği izlem özeti ve kontrolü geciken hastalar aynı çalışma alanındadır.",
    portal: "Kalbim",
  },
  {
    anahtar: "noroloji",
    baslik: "Nöroloji için Muayene Notu ve İzlem | Notya",
    aciklama:
      "Nörologlar için Notya: nörolojik muayene alanlı muayene notu, inme/TIA kırmızı bayrakları, migren günlüğü ve MIDAS, antiepileptik izlem takvimi.",
    giris:
      "Nörolojik muayene, GKS ve kraniyal sinir bulguları muayene notunda kendi alanlarına yazılır. İnme ve TIA bayrakları, MIDAS ile migren engellilik günleri ve antiepileptik ilaçların lab izlem görevleri hazırdır.",
    portal: "Nörolojim",
  },
  {
    anahtar: "dahiliye",
    baslik: "Dahiliye için Muayene Notu ve Kronik İzlem | Notya",
    aciklama:
      "Dahiliye uzmanları için Notya: muayene notu, HbA1c, KB ve LDL hedef takibi, KDIGO ile KBH evreleme, polifarmasi taraması ve SGK ilaç raporu taslağı.",
    giris:
      "Kronik hastanın takibi sayılarla yürür. Notya HbA1c, kan basıncı, LDL ve eGFR'si hedef dışına çıkan hastaları listeler; KDIGO evrelemesi, SCORE2, ≥65 yaşta STOPP/START taraması ve SGK ilaç raporu taslağı aynı yerdedir.",
    portal: "Takibim ve ön anket",
    ilgiliRehber: ["muayene-notu-nasil-yazilir"],
  },
  {
    anahtar: "psikiyatri",
    baslik: "Psikiyatri için Muayene Notu ve İzlem | Notya",
    aciklama:
      "Psikiyatristler için Notya: mental durum alanlı muayene notu, PHQ-9 ve GAD-7, güvenlik ve kriz triyajı, psikotrop lab izlem takvimi ve rapor taslağı.",
    giris:
      "Mental durum muayenesi notta kendi alanına yazılır. PHQ-9 ve GAD-7 vizitten vizite karşılaştırılır; özkıyım ve şiddet riski bayrakları acil yönlendirmeyle birlikte görünür; lityum ve valproat gibi ilaçların lab vadeleri takip edilir.",
    portal: "Ruh Sağlığım",
  },
  {
    anahtar: "genel-cerrahi",
    baslik: "Genel Cerrahi için Muayene Notu ve Takip | Notya",
    aciklama:
      "Genel cerrahlar için Notya: muayene notu, WHO cerrahi güvenlik kontrol listesi, Caprini ve ASA, pre-op hazırlık, yara/dren izlemi ve patoloji takibi.",
    giris:
      "Ameliyat öncesi ve sonrası takip kontrol listesiyle yürür. WHO Cerrahi Güvenlik Kontrol Listesi, Caprini VTE skoru ve ASA sınıfı, pre-op hazırlık, yara-dren-dikiş tarihleri ve patoloji raporunun gelip gelmediği aynı yerde izlenir.",
    portal: "Ameliyatım",
  },
  {
    anahtar: "ortopedi",
    baslik: "Ortopedi için Muayene Notu ve Kırık Takibi | Notya",
    aciklama:
      "Ortopedistler için Notya: travma ve ROM alanlı muayene notu, kırık/alçı-ortez takibi, VAS ve fonksiyon skoru, ameliyat sonrası protokol ve hasta sayfası.",
    giris:
      "Travma, eklem hareket açıklığı ve grafi bulguları muayene notunda kendi alanlarındadır. Alçı alma ve yük verme tarihleri, VAS ve fonksiyon skoru ile ameliyat sonrası dikiş ve görüntüleme kilometre taşları takip edilir.",
    portal: "Eklemlerim",
  },
  {
    anahtar: "kulak-burun-bogaz",
    baslik: "KBB için Muayene Notu, Odyometri ve Takip | Notya",
    aciklama:
      "KBB hekimleri için Notya: otoskopi ve kulak zarı notu, odyometri özeti ve asimetri uyarısı, Dix-Hallpike notu, SGK işitme raporu taslağı ve hasta sayfası.",
    giris:
      "Sağ-sol dış kulak ve kulak zarı görünümü işaretlenerek düzenli bir muayene notuna dönüşür. Odyometri eşiklerinden ortalama ve asimetri uyarısı, vertigo muayenesi notu ve işitme cihazı raporu taslağı hazırdır.",
    portal: "Kulaklarım",
  },
  {
    anahtar: "goz-hastaliklari",
    baslik: "Göz Hastalıkları için Muayene Notu ve Takip | Notya",
    aciklama:
      "Göz hekimleri için Notya: görme keskinliği ve logMAR, anti-VEGF için SUT kontrolü, GİL kodları, enjeksiyon ve tarama takibi ile hastanın Gözlerim sayfası.",
    giris:
      "Ondalık, Snellen ve parmak sayma değerleri logMAR'a çevrilir; iki vizit arasındaki fark sağ ve sol göz için ayrı görünür. Anti-VEGF enjeksiyonlarında SUT maddeleri, rapor taslağı ve göz içi lens kodları da aynı yerdedir.",
    portal: "Gözlerim",
  },
  {
    anahtar: "uroloji",
    baslik: "Üroloji için Muayene Notu, IPSS ve PSA | Notya",
    aciklama:
      "Ürologlar için Notya: ürolojik muayene alanlı muayene notu, IPSS semptom skoru, PSA değeri ve hızı izlemi, hematüri ve taşta acil triyaj, hasta sayfası.",
    giris:
      "IPSS semptom skoru ve yaşam kalitesi sorusu vizitten vizite izlenir; PSA değeri ve hızı karar desteği olarak gösterilir. Makroskopik hematüri, retansiyon ve torsiyon gibi acil durumlar için triyaj listesi hazırdır.",
    portal: "Ürolojim",
  },
  {
    anahtar: "radyoloji",
    baslik: "Radyoloji için Rapor Taslağı ve Tetkik Kuyruğu | Notya",
    aciklama:
      "Radyologlar için Notya: modalite ve önceliğe göre tetkik kuyruğu, yapılandırılmış rapor taslağı, kritik bulgu bildirimi kontrol listesi ve hasta sayfası.",
    giris:
      "Tetkikler modalite, öncelik ve duruma göre bir kuyrukta durur. Yapılandırılmış rapor taslağında kategoriyi hekim seçer; kritik bulguda bildirim kontrol listesi ve klinisyene ulaşma adımları kayda geçer.",
    portal: "Tetkiklerim",
  },
  {
    anahtar: "anestezi",
    baslik: "Anestezi için Pre-op Değerlendirme ve Not | Notya",
    aciklama:
      "Anestezi uzmanları için Notya: ASA ve pre-op kontrol listesi, Mallampati ve zor hava yolu notu, post-op ağrı izlemi ve Anestezi Öncesi hasta sayfası.",
    giris:
      "Ameliyat öncesi değerlendirmede ASA sınıfı, alerji ve ilaç sorgusu, Mallampati ve zor hava yolu bayrakları kayda geçer. Ameliyat sonrası ağrı skoru tarihleriyle izlenir.",
    portal: "Anestezi Öncesi",
  },
  {
    anahtar: "acil-tip",
    baslik: "Acil Tıp için Triyaj ve Muayene Notu | Notya",
    aciklama:
      "Acil tıp hekimleri için Notya: ESI 1–5 triyaj, STEMI, inme, travma ve sepsis için kritik yol kontrol listesi, sevk ve yatış taslağı, acil sonrası takip.",
    giris:
      "ESI triyaj seviyesi ve kaynak bayrakları kayda geçer. STEMI, inme, travma, sepsis ve hava yolu için kritik yol kontrol listeleri; yatış, sevk ve taburculuk maddeleri taslak olarak hazırlanır.",
    portal: "Acil sonrası takip",
  },
  {
    anahtar: "fizik-tedavi",
    baslik: "Fizik Tedavi için Seans Planı ve Ölçekler | Notya",
    aciklama:
      "FTR hekimleri için Notya: bölge ve modaliteye göre seans planı, VAS ve Oswestry ölçekleri, ev egzersiz programı, kohort paneli ve hastanın FTR sayfası.",
    giris:
      "Seans planı bölge, modalite, seans sayısı ve haftalık sıklıkla hazırlanır. VAS ve Oswestry (ODI) ölçekleri vizitten vizite izlenir; hastaya set ve tekrar içeren bir ev egzersiz programı verilir.",
    portal: "FTR'm",
  },
  {
    anahtar: "enfeksiyon-hastaliklari",
    baslik: "Enfeksiyon Hastalıkları: Antibiyotik ve İzlem Takibi | Notya",
    aciklama:
      "Enfeksiyon hastalıkları uzmanları için Notya: antibiyotik süre sayacı, izolasyon ve bildirim hatırlatması, HIV ve viral izlem vadeleri, kohort paneli.",
    giris:
      "Antibiyotiğin başlangıç günü ve süresi, bitiş ve kontrol tarihine dönüşür. İzolasyon tipi ve bildirim tarihi, HIV ve viral hepatit izlem vadeleri aynı listede takip edilir.",
    portal: "Enfeksiyon Takibim",
  },
  {
    anahtar: "endokrinoloji",
    baslik: "Endokrinoloji için HbA1c ve Tiroid İzlemi | Notya",
    aciklama:
      "Endokrinologlar için Notya: HbA1c, TSH ve FT4 izlem döngüsü, osteoporoz ve DXA hatırlatması, rejim kartında kontrol tarihleri ve Hormonlarım hasta sayfası.",
    giris:
      "HbA1c, TSH ve FT4 değerleri önerilen izlem aralığına dönüşür; son DXA tarihinden tekrar zamanı hesaplanır. İnsülin ve tiroid tedavisinde başlangıç ve kontrol tarihleri bir kartta durur.",
    portal: "Hormonlarım",
  },
  {
    anahtar: "gastroenteroloji",
    baslik: "Gastroenteroloji için Muayene Notu ve İzlem | Notya",
    aciklama:
      "Gastroenterologlar için Notya: IBD ve IBS aktivite skorları, endoskopi belge takibi, HBV ve HCV izlem vadeleri, kohort paneli ve Sindirimim hasta sayfası.",
    giris:
      "Mayo kısmi skoru, HBI ve IBS-SSS ile hastalık aktivitesi izlenir. Endoskopi işlemi tarihi ve belgesi dosyaya bağlanır; hepatit B ve C hastalarında kontrol vadeleri hesaplanır.",
    portal: "Sindirimim",
  },
  {
    anahtar: "nefroloji",
    baslik: "Nefroloji için eGFR, KDIGO ve Diyaliz Takibi | Notya",
    aciklama:
      "Nefrologlar için Notya: eGFR ve albüminüriye göre KDIGO şeridi, diyaliz seans takibi, anemi izlemi, SGK rapor taslağı ve Böbreklerim hasta sayfası.",
    giris:
      "eGFR ve albüminüri birlikte KDIGO ısı haritasında gösterilir ve izlem aralığı önerilir. Diyaliz modalitesi ve seans tarihleri, anemi izlemi ve SGK rapor taslağı aynı çalışma alanındadır.",
    portal: "Böbreklerim",
  },
  {
    anahtar: "romatoloji",
    baslik: "Romatoloji için DAS28, BASDAI ve SUT Takibi | Notya",
    aciklama:
      "Romatologlar için Notya: DAS28 ve BASDAI aktivite skoru, 28 eklem haritası ve lab izlemi, biyolojik tedavi için SUT kontrol listesi ve Romatizmam sayfası.",
    giris:
      "DAS28 ve BASDAI ile hastalık aktivitesi, 28 eklemde hassas ve şiş eklem sayısı ve CRP, sedimantasyon, RF izlenir. Biyolojik tedavi öncesi tarama ve basamak beyanı bir kontrol listesindedir.",
    portal: "Romatizmam",
  },
  {
    anahtar: "onkoloji",
    baslik: "Onkoloji için Kür ve Toksisite Takibi | Notya",
    aciklama:
      "Onkologlar için Notya: kür numarası ve tarihleri, yan etki kontrol listesi, SUT rapor taslağı, görüntüleme zaman çizelgesi ve hastanın Tedavim sayfası.",
    giris:
      "Tedavi döngüsünde kür numarası, tarihleri ve protokol etiketi izlenir; yan etki maddeleri izlem tarihiyle kayda geçer. SUT endikasyon taslağı ve görüntüleme zaman çizelgesi aynı dosyadadır.",
    portal: "Tedavim",
  },
  {
    anahtar: "gogus-hastaliklari",
    baslik: "Göğüs Hastalıkları için Astım ve KOAH Takibi | Notya",
    aciklama:
      "Göğüs hastalıkları uzmanları için Notya: CAT ve mMRC skorları, astım-KOAH yazılı eylem planı, inhaler teknik kontrolü, SGK solunum raporu taslağı.",
    giris:
      "CAT ve mMRC skorları alevlenme öyküsüyle birlikte değerlendirilir. Hastaya yeşil-sarı-kırmızı yazılı eylem planı ve inhaler teknik kontrol listesi verilir; spirometri ve kontrolü geciken hastalar listelenir.",
    portal: "Akciğerlerim",
  },
  {
    anahtar: "gogus-cerrahisi",
    baslik: "Göğüs Cerrahisi için Pre-op ve Tüp Takibi | Notya",
    aciklama:
      "Göğüs cerrahları için Notya: solunum fonksiyonu ve görüntülemeli pre-op kontrol listesi, toraks tüpü ve yara izlemi, patoloji takibi ve hasta sayfası.",
    giris:
      "Ameliyat öncesinde solunum fonksiyon testi, görüntüleme, anestezi ve onam maddeleri tek listededir. Toraks tüpü, dren ve yara durumu sonraki kontrol tarihiyle izlenir; patoloji raporunun durumu takip edilir.",
    portal: "Göğüs Cerrahisi takibi",
  },
  {
    anahtar: "plastik-cerrahi",
    baslik: "Plastik, Rekonstrüktif ve Estetik Cerrahi | Notya",
    aciklama:
      "Plastik cerrahlar için Notya: klinik fotoğraf zaman çizgisi, yara ve greft izlemi, onam kontrol listesi, kohort paneli ve hastanın Yaram sayfası.",
    giris:
      "Klinik fotoğraflar tarih ve etiketle bir zaman çizgisinde durur. Yara ve greft bölgesinde pansuman ve dikiş alma tarihleri izlenir; bilgilendirilmiş onam maddeleri bir kontrol listesindedir.",
    portal: "Yaram",
  },
  {
    anahtar: "beyin-cerrahisi",
    baslik: "Beyin Cerrahisi için Post-op ve Görüntü Takibi | Notya",
    aciklama:
      "Beyin cerrahları için Notya: ameliyat sonrası nörolojik kontrol listesi, BT/MR belge ve kontrol tarihleri, nöbet ve bilinç izlemi, kohort ve hasta sayfası.",
    giris:
      "Ameliyat sonrası yara, nörolojik muayene, ağrı ve DVT hatırlatmaları bir kontrol listesindedir. BT ve MR belgeleri kontrol tarihiyle dosyaya bağlanır; nöbet ve bilinç bayrakları tarihleriyle izlenir.",
    portal: "Beyin Cerrahisi takibi",
  },
  {
    anahtar: "kalp-damar-cerrahisi",
    baslik: "Kalp Damar Cerrahisi: Pre-op, Greft ve Yara Takibi | Notya",
    aciklama:
      "Kalp damar cerrahları için Notya: pre-op risk kontrol listesi, greft, bypass ve yara izlemi, antikoagülan kontrol vadeleri, kohort paneli ve hasta sayfası.",
    giris:
      "Ameliyat öncesinde görüntüleme, anestezi, lab ve onam maddeleri ile antikoagülan sorgusu bir listededir. Greft, bypass ve yara durumu sonraki kontrolle izlenir; antikoagülan kontrol ve lab vadeleri hatırlatılır.",
    portal: "Damar Cerrahisi takibi",
  },
  {
    anahtar: "cocuk-cerrahisi",
    baslik: "Çocuk Cerrahisi için Muayene Notu ve Takip | Notya",
    aciklama:
      "Çocuk cerrahları için Notya: ameliyat öncesi ve sonrası izlem listesi, yara ve dren takibi, yaşa göre veli onam maddeleri ve velinin Sağlığım sayfası.",
    giris:
      "Ameliyat öncesi ve sonrası maddeler tarihleriyle izlenir; yara, dren ve dikiş kontrolleri hatırlatılır. Onam kontrol listesi çocuğun yaşına göre veli maddelerini içerir ve metinler veliye hitap eder.",
    portal: "Çocuğumun Cerrahisi",
  },
  {
    anahtar: "aile-hekimligi",
    baslik: "Aile Hekimliği için Aşı, Tarama ve Kronik İzlem | Notya",
    aciklama:
      "Aile hekimleri için Notya: ulusal aşı takvimi, kanser tarama vadeleri, diyabet ve hipertansiyon izlem paketi, sevk ve acil triyaj, Sağlık Paketim sayfası.",
    giris:
      "Ulusal aşı takvimi, grip, pnömokok ve HPV aşıları ile kolon, meme ve serviks tarama vadeleri bir pakette izlenir. Diyabet, hipertansiyon ve lipid izlem vadeleri; göğüs ağrısı, inme ve anafilaksi için sevk triyajı hazırdır.",
    portal: "Sağlık Paketim",
    ilgiliRehber: ["cocuk-asi-takvimi-2026", "hasta-bilgi-formu"],
  },
  {
    anahtar: "spor-hekimligi",
    baslik: "Spor Hekimliği için Sakatlık ve Spora Dönüş | Notya",
    aciklama:
      "Spor hekimleri için Notya: sakatlık günlüğü, bölge ve mekanizma kaydı, spora dönüş (RTP) basamakları ve kontrol takvimi, kohort paneli ve Sporum sayfası.",
    giris:
      "Sakatlıklar bölge, mekanizma ve şiddet bandıyla kayda geçer. Spora dönüş 0–5 basamakta izlenir ve her basamağın kontrol tarihi hatırlatılır; karar her zaman hekimindir.",
    portal: "Sporum",
  },
];

// ───────────────────────── Özel Branşlar (Notya Klinik) ─────────────────────────

type KisaOzel = Pick<BransSayfasi, "baslik" | "aciklama" | "h1" | "giris" | "kullanici"> & {
  anahtar: KlinikYeniSlug;
  slug: string;
};

const KISA_OZEL: readonly KisaOzel[] = [
  {
    anahtar: "sac-ekimi",
    slug: "sac-ekimi",
    kullanici: "hekim",
    baslik: "Saç Ekimi Klinikleri için Takip Sistemi | Notya",
    aciklama:
      "Saç ekimi klinikleri için Notya: donör alanından greft bandı, yıkama takvimi, saç çizgisi ve foto seri günleri, cerrahi güvenlik listesi ve hasta sayfası.",
    h1: "Saç Ekimi için Notya",
    giris:
      "Donör alanı ve yoğunluktan greft bandı karar desteği olarak hesaplanır; nihai sayıyı uzman belirler. Ameliyat gününden 1., 3., 10. ve 14. gün bakım vadeleri ve fotoğraf serisi günleri hastanın sayfasına düşer.",
  },
  {
    anahtar: "estetik-cerrahi",
    slug: "estetik-cerrahi",
    kullanici: "hekim",
    baslik: "Estetik Cerrahi Merkezleri için Takip Sistemi | Notya",
    aciklama:
      "Estetik cerrahi merkezleri için Notya: ameliyat öncesi soğuma kaydı, iki nüsha rıza, cerrahi güvenlik listesi, ameliyat sonrası 1-7-14-42. gün takvimi.",
    h1: "Estetik Cerrahi Merkezleri için Notya",
    giris:
      "Elektif ameliyat öncesi soğuma süresi ve iki nüsha rıza kayda geçer. WHO cerrahi güvenlik listesi, Caprini ve ASA; ameliyat sonrası 1., 7., 14. ve 42. gün pansuman ve izlem takvimi hastayla paylaşılır.",
  },
  {
    anahtar: "medikal-estetik",
    slug: "medikal-estetik",
    kullanici: "hekim",
    baslik: "Medikal Estetik Klinikleri için Takip Sistemi | Notya",
    aciklama:
      "Medikal estetik klinikleri için Notya: işlem öncesi onam ve soğuma kaydı, ürün lot kaydı, bakım takvimi, vasküler acil bandı ve hastaya özel sayfa.",
    h1: "Medikal Estetik için Notya",
    giris:
      "İşlem öncesi onam ve soğuma süresi kayda geçer; kullanılan ürünün lot bilgisi işleme bağlanır. İşlem sonrası bakım takvimi hastanın sayfasındadır; vasküler komplikasyon belirtilerinde 112 yönlendirmesi yazılıdır.",
  },
  {
    anahtar: "klinik-dermatoloji",
    slug: "dermatoloji-merkezi",
    kullanici: "hekim",
    baslik: "Dermatoloji Merkezleri için Lazer ve Seans Takibi | Notya",
    aciklama:
      "Dermatoloji ve lazer merkezleri için Notya: lazer seans vadeleri, akne bakım takvimi, güneş ve bakım ritmi, acil bandı, kohort paneli ve hasta sayfası.",
    h1: "Dermatoloji Merkezleri için Notya",
    giris:
      "Lazer seanslarının vadesi, akne bakım takvimi ve güneşten korunma ritmi hastanın sayfasında hatırlatılır. Seansı geciken hastalar kohort panelinde listelenir. Muayenehane dermatoloğu için ayrıca Dermatoloji sayfasına bakın.",
  },
  {
    anahtar: "longevity",
    slug: "longevity",
    kullanici: "hekim",
    baslik: "Longevity ve Wellness Klinikleri için Takip | Notya",
    aciklama:
      "Longevity ve wellness klinikleri için Notya: seans vadesi, IV uygulama güvenlik kaydı ve reaksiyon bandı, izlem sınıfı, kohort paneli ve hasta sayfası.",
    h1: "Longevity & Wellness için Notya",
    giris:
      "Her hastanın izlem sınıfı ve sonraki seans vadesi takip edilir. IV uygulamalarda güvenlik kaydı tutulur; reaksiyon belirtilerinde ne yapılacağı yazılıdır.",
  },
  {
    anahtar: "fizyoterapi",
    slug: "fizyoterapi",
    kullanici: "fizyoterapist",
    baslik: "Fizyoterapistler için Seans Notu ve Ev Programı | Notya",
    aciklama:
      "Fizyoterapistler için Notya: ICF çerçevesinde seans özeti, seans vadesi, ev egzersiz programı, kırmızı bayrak listesi ve hekime yönlendirme, hasta sayfası.",
    h1: "Fizyoterapistler için Notya",
    giris:
      "Seans özeti ICF çerçevesinde yazılır ve yapılan uygulamayı belgeler. Ev programı hastanın sayfasına düşer; kırmızı bayrak görüldüğünde hekime yönlendirme adımı hazırdır.",
  },
  {
    anahtar: "klinik-psikolog",
    slug: "klinik-psikoloji",
    kullanici: "klinik psikolog",
    baslik: "Klinik Psikologlar için Seans Notu ve Takip | Notya",
    aciklama:
      "Klinik psikologlar için Notya: seans çerçevesi ve sıklığı, seans vadesi, kriz bandı ve acil yönlendirme, kohort paneli ve danışana özel şifreli sayfa.",
    h1: "Klinik Psikologlar için Notya",
    giris:
      "Seans çerçevesi ve sıklığı kayda geçer; sonraki seans vadesi danışanın sayfasında görünür. Kriz belirtilerinde acil yönlendirme adımları yazılıdır.",
  },
  {
    anahtar: "diyetisyen",
    slug: "diyetisyen",
    kullanici: "diyetisyen",
    baslik: "Diyetisyenler için Beslenme Takip Sistemi | Notya",
    aciklama:
      "Diyetisyenler için Notya: makro bandı, öğün iskeleti, tanıya bağlı beslenme şablonları, ölçüm paneli, tahlil izlemi, ilaç-besin notları, danışan sayfası.",
    h1: "Diyetisyenler için Notya",
    giris:
      "Makro bandı ve öğün iskeleti, tanıya bağlı beslenme şablonları ve ölçüm paneli tek yerde. Tahlil sonuçları eğri olarak izlenir; ilaç ve besin zamanlaması notları hazırdır. Danışanın sayfasında haftalık plan ve TÜBER gruplarına göre alışveriş listesi yer alır.",
  },
  {
    anahtar: "ergoterapi",
    slug: "ergoterapi",
    kullanici: "ergoterapist",
    baslik: "Ergoterapistler için Seans ve Günlük Program | Notya",
    aciklama:
      "Ergoterapistler için Notya: günlük yaşam aktiviteleri özeti, seans vadesi, günlük program, düşme riski bandı, kohort paneli ve hastaya özel şifreli sayfa.",
    h1: "Ergoterapistler için Notya",
    giris:
      "Günlük yaşam aktiviteleri (GYA) özeti ve seans vadesi kayda geçer. Hastaya günlük program verilir; düşme riski belirtilerinde ne yapılacağı yazılıdır.",
  },
  {
    anahtar: "odyoloji",
    slug: "odyoloji",
    kullanici: "odyolog",
    baslik: "Odyologlar için Eşik Kaydı ve Cihaz İzlemi | Notya",
    aciklama:
      "Odyologlar için Notya: işitme eşiği kaydı, sessiz oda kaydı, işitme cihazı izlemi, ani işitme kaybında yönlendirme bandı, kohort paneli ve hasta sayfası.",
    h1: "Odyologlar için Notya",
    giris:
      "İşitme eşikleri ve sessiz oda koşulları kayda geçer; işitme cihazı kontrol vadeleri takip edilir. Ani işitme kaybı belirtilerinde hekime yönlendirme adımı hazırdır.",
  },
];

function tipSayfasi(k: KisaTip): BransSayfasi {
  const s = SPECIALTIES.find((x) => x.key === k.anahtar);
  if (!s) throw new Error(`Unknown specialty ${k.anahtar}`);
  return {
    ...k,
    slug: s.key,
    ad: s.label,
    h1: `${s.label} için Notya: muayene notu ve hasta takibi`,
    grup: "tip",
    kullanici: "hekim",
    ilgiliOzellikler: k.ilgiliOzellikler ?? ORTAK_OZELLIK,
    ilgiliRehber: k.ilgiliRehber ?? ["muayene-notu-nasil-yazilir"],
  };
}

function ozelSayfa(k: KisaOzel): BransSayfasi {
  return {
    ...k,
    ad: KLINIK_ETIKET[k.anahtar],
    grup: "ozel",
    portal: "Hasta alanı paketi",
    ilgiliOzellikler: ["hasta-portali", "randevu-ve-hasta-bilgi-formu", "kvkk-ve-guvenlik"],
    ilgiliRehber: ["hasta-bilgi-formu", "kvkk-hekim-hasta-verisi"],
  };
}

const DERIN: Record<string, BransSayfasi> = {
  pediatri: PEDIATRI,
  "kadin-hastaliklari-dogum": KADIN_DOGUM,
  dermatoloji: DERMATOLOJI,
};

/** All 40, medical branşlar in the registry's order, then the Özel Branşlar in klinikDikey's order. */
export const BRANS_SAYFALARI: readonly BransSayfasi[] = [
  ...SPECIALTIES.map((s) => DERIN[s.key] ?? tipSayfasi(KISA_TIP.find((k) => k.anahtar === s.key) ?? missing(s.key))),
  ...KLINIK_YENI_SLUGS.map((slug) => ozelSayfa(KISA_OZEL.find((k) => k.anahtar === slug) ?? missing(slug))),
];

function missing(key: string): never {
  throw new Error(`SEO-2026-11: no branş page content for "${key}" — add it to lib/pazarlama/branslar.ts`);
}

export function bransSayfasi(slug: string): BransSayfasi | undefined {
  return BRANS_SAYFALARI.find((b) => b.slug === slug);
}

export const BRANSLAR_HUB = {
  yol: "/branslar",
  baslik: "Branşlar: 30 Tıp Branşı ve 10 Özel Branş | Notya",
  aciklama:
    "Notya her branşta o branşın işine göre kurulur: 30 tıp branşı ve 10 özel branş için muayene notu, branşa özel araçlar ve hastaya özel Sağlığım sayfası.",
  h1: "Branşınıza göre kurulan muayenehane sistemi",
} as const;
