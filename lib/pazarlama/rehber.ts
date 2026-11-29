/**
 * SEO-2026-11 — /rehber articles for physicians.
 *
 * EDITORIAL GATE (Kaan, 2026-11-29): no doctor has reviewed these texts yet. Each article carries
 * `inceleme.durum: 'bekliyor'` until a doctor's review is recorded here (name, date) — while pending the page is
 * `robots: noindex`, stays out of the sitemap and shows a visible "hekim incelemesi bekleniyor" note. Do NOT put
 * Dr. Gökhan Mamur (or any doctor) as author or reviewer until that doctor has actually reviewed the article.
 * Open item: docs/OPEN-COMMITMENTS.md SEO-2026-11-REHBER-INCELEME (waits on Kaan / Dr. Gökhan).
 *
 * Clinical facts come from sources already confirmed in the product (lib/kaynaklar/protokolKutuphanesi,
 * lib/asi/ulusalAsiTakvimi.ts, lib/clinical/buyumeEgrisi.ts, docs/kaynak/TIBBI-BRANS-PAKETI-ARASTIRMA.md).
 * Turkish official sources first (standing rule 2026-11-26). Rules: no "AI" / "yapay zekâ", no "SOAP".
 */
export type RehberKaynagi = { ad: string; yayinci: string; surum?: string; url?: string };

export type RehberBolumu = {
  baslik: string;
  paragraflar: readonly string[];
  maddeler?: readonly string[];
  /** A table rendered from product data (single source of truth). */
  tablo?: "ulusal-asi-takvimi";
};

export type RehberYazisi = {
  slug: string;
  baslik: string;
  aciklama: string;
  h1: string;
  ozet: string;
  yayinTarihi: string;
  guncellemeTarihi: string;
  inceleme: { durum: "bekliyor" } | { durum: "tamam"; hekim: string; tarih: string };
  bolumler: readonly RehberBolumu[];
  kaynaklar: readonly RehberKaynagi[];
  ilgiliOzellikler: readonly string[];
  ilgiliBranslar: readonly string[];
};

const BEKLIYOR = { durum: "bekliyor" } as const;
const T = "2026-11-29";

export const REHBER_YAZILARI: readonly RehberYazisi[] = [
  {
    slug: "muayene-notu-nasil-yazilir",
    baslik: "Muayene Notu Nasıl Yazılır? Anamnezden Plana | Notya",
    aciklama:
      "Muayene notu nasıl yazılır: şikâyet, hikâye, özgeçmiş, soygeçmiş, fizik muayene, değerlendirme ve plan. Türk tıp geleneğindeki düzen ve sık hatalar.",
    h1: "Muayene notu nasıl yazılır? Anamnezden plana adım adım",
    ozet:
      "İyi bir muayene notu bir sonraki hekimin, hastanın ve hukukun okuyacağı bir belgedir. Bu yazı, Türk tıp fakültelerinde öğretilen anamnez düzenini ve not yazarken en sık yapılan hataları özetler.",
    yayinTarihi: T,
    guncellemeTarihi: T,
    inceleme: BEKLIYOR,
    bolumler: [
      {
        baslik: "Notun omurgası: Türk tıp geleneğindeki düzen",
        paragraflar: [
          "Türkiye'de muayene notu çoğunlukla tıp fakültesinde öğrenilen sırayla yazılır: önce anamnez, sonra fizik muayene, ardından laboratuvar ve görüntüleme, en son tanı ve tedavi. Bu sıranın gücü, notu okuyan herkesin aradığı bilgiyi aynı yerde bulmasıdır.",
        ],
        maddeler: [
          "Şikâyet: hastanın (veya velinin) kendi ifadesiyle ana yakınma ve süresi",
          "Şikâyetin hikâyesi: başlangıç, seyir, eşlik eden belirtiler, denenmiş tedaviler",
          "Özgeçmiş: geçirilmiş hastalık ve ameliyatlar, alerjiler, sürekli ilaçlar, aşı durumu; pediatride prenatal, natal ve postnatal öykü",
          "Soygeçmiş: ailede benzer veya önemli hastalıklar, akrabalık",
          "Alışkanlıklar: beslenme; erişkinde sigara ve alkol",
          "Fizik muayene: genel durumla başlayıp yalnız muayene edilen sistemler; vital bulgular",
          "Değerlendirme: hekimin koyduğu tanılar, numaralı problem listesi ve ICD-10 kodları",
          "Plan: tedavi, istenen tetkikler ve kontrol zamanı, her biri ayrı satırda",
        ],
      },
      {
        baslik: "Yalnız söyleneni ve bulunanı yazın",
        paragraflar: [
          "Notun gövdesi muayenede gerçekten sorulan, söylenen ve bulunan şeylerden oluşmalıdır. Sorulmayan bir sistemi “doğal” diye yazmak, notu okuyan kişiye yapılmamış bir muayeneyi yapılmış gibi gösterir.",
          "Ayırıcı tanı düşünceleri, dışlanan tanılar ve “şu da olabilir” yorumları değerlendirme kısmında açıkça belirtilmeli; kesinleşmiş tanı ile olasılık birbirine karıştırılmamalıdır. Pediatride bilginin veli beyanı olduğu belirtilmelidir.",
        ],
      },
      {
        baslik: "Sık yapılan hatalar",
        paragraflar: ["Muayene notlarında en sık görülen sorunlar, notun kısa olmasından çok düzensiz olmasıyla ilgilidir:"],
        maddeler: [
          "Plan maddelerini tek satırda sıralamak: ilaç, tetkik ve kontrol ayrı satırlarda olmalı",
          "İlacı yalnız ticari adla, dozsuz ya da süresiz yazmak",
          "Önceki vizitin planının akıbetini (yapıldı mı, etkisi ne oldu) not etmemek",
          "Kilo, boy, ateş gibi değerleri birimsiz yazmak",
          "Hastaya söylenen uyarıları ve kontrol önerisini kayda geçirmemek",
        ],
      },
      {
        baslik: "Kayıt, hasta hakları ve kişisel veri",
        paragraflar: [
          "Hasta Hakları Yönetmeliği hastaya sağlık kayıtlarını inceleme ve suretini alma hakkı tanır; bu nedenle not, hastanın da okuyabileceği bir dille ve özenle yazılmalıdır. Muayene notu bir sağlık verisidir ve Kişisel Verilerin Korunması Kanunu ile Kişisel Sağlık Verileri Hakkında Yönetmelik kapsamında korunur.",
        ],
      },
      {
        baslik: "Notu hızlandırmak",
        paragraflar: [
          "Muayene sırasında konuşmayı yazıya döken ve notu bu düzende hazırlayan araçlar, hekimi klavyeden kurtarır; ancak notun doğruluğundan hekim sorumludur. Notya'da muayene notu siz onaylamadan kesinleşmez ve not gövdesine yalnız muayenede söylenenler yazılır.",
        ],
      },
    ],
    kaynaklar: [
      { ad: "Hasta Hakları Yönetmeliği", yayinci: "T.C. Sağlık Bakanlığı", surum: "Resmî Gazete, 01.08.1998, sayı 23420 (güncel hâli)" },
      { ad: "6698 sayılı Kişisel Verilerin Korunması Kanunu", yayinci: "T.C. Resmî Gazete", surum: "07.04.2016, sayı 29677 (güncel hâli)", url: "https://www.kvkk.gov.tr" },
      { ad: "Kişisel Sağlık Verileri Hakkında Yönetmelik", yayinci: "T.C. Sağlık Bakanlığı", surum: "Resmî Gazete, 21.06.2019, sayı 30808" },
    ],
    ilgiliOzellikler: ["muayene-notu", "el-notu", "recete-ve-mbys"],
    ilgiliBranslar: ["pediatri", "dahiliye", "kadin-hastaliklari-dogum"],
  },
  {
    slug: "cocuk-asi-takvimi-2026",
    baslik: "Çocuk Aşı Takvimi 2026: SB Ulusal Aşı Takvimi | Notya",
    aciklama:
      "2026 Sağlık Bakanlığı çocukluk dönemi aşı takvimi: doğumdan 13 yaşa kadar aşılar ve dozlar, 6'lı karma aşıya geçiş, hekimin dikkat etmesi gereken notlar.",
    h1: "Çocuk aşı takvimi 2026: Sağlık Bakanlığı Ulusal Aşı Takvimi",
    ozet:
      "Sağlık Bakanlığı 2025'te Genişletilmiş Bağışıklama Programı'nda 5'li karma ve ayrı Hepatit B düzeninden 6'lı karma aşıya geçti. Aşağıdaki tablo 2026'da uygulanan takvimi, Notya'nın aşı modülünün kullandığı veriyle gösterir.",
    yayinTarihi: T,
    guncellemeTarihi: T,
    inceleme: BEKLIYOR,
    bolumler: [
      {
        baslik: "2025 değişikliği: 6'lı karma aşı",
        paragraflar: [
          "6'lı karma aşı (DaBT-İPA-Hib-HepB) 2., 4. ve 6. ayın sonunda ve 18. ayda rapel olarak uygulanır. Bu değişiklikle 1. aydaki tekil Hepatit B dozu takvimden çıktı; Hepatit B artık doğum dozundan sonra karma aşının içinde verilir.",
        ],
      },
      {
        baslik: "Takvim",
        paragraflar: ["Dönemler ve dozlar, Notya'nın aşı modülündeki ulusal takvim verisinden üretilmiştir:"],
        tablo: "ulusal-asi-takvimi",
      },
      {
        baslik: "Hekimin dikkat etmesi gereken notlar",
        paragraflar: ["Takvim tek başına her bebeğe uymaz. Özellikle şu durumlarda kayıt ve plan ayrıca gözden geçirilmelidir:"],
        maddeler: [
          "Annesi HBsAg pozitif ya da durumu bilinmeyen bebeğe doğumdaki Hepatit B aşısıyla birlikte ilk 12 saatte HBIG uygulanır.",
          "2000 g altındaki bebekte doğum dozu seriye sayılmaz; 1. ayda tekli Hepatit B, ardından 6'lı karma uygulanır.",
          "Aşılar kronolojik yaşa göre uygulanır; prematüre bebekte düzeltilmiş yaş kullanılmaz.",
          "48. ayda suçiçeği 2. dozunun Eylül 2026'da başladığı bildirilmiştir; resmî yazısı doğrulanana kadar güncel durumu Bakanlık kaynağından teyit edin.",
          "Takvim dışı (özel) aşılar Genişletilmiş Bağışıklama Programı kapsamında değildir ve kayıtta ayrı tutulmalıdır.",
        ],
      },
      {
        baslik: "Geciken aşıda telafi",
        paragraflar: [
          "Geciken bir aşı serisi genellikle baştan başlatılmaz; kalan dozlar uygun aralıklarla tamamlanır. Telafi planını çocuğun yaşına ve önceki dozlarına göre güncel Bakanlık takvimini esas alarak hekim belirler.",
          "Notya'nın aşı sekmesi her aşıyı yapıldı, zamanı geldi veya gecikti olarak gösterir ve seriyi baştan başlatmayan bir telafi planı taslağı hazırlar; karar hekimindir.",
        ],
      },
    ],
    kaynaklar: [
      { ad: "Aşı takvimi ve son güncellemeler (6'lı karma aşıya geçiş, 2025)", yayinci: "T.C. Sağlık Bakanlığı", url: "https://asi.saglik.gov.tr" },
      { ad: "Genişletilmiş Bağışıklama Programı ve aşı takvimi", yayinci: "T.C. Sağlık Bakanlığı Halk Sağlığı Genel Müdürlüğü", url: "https://hsgm.saglik.gov.tr" },
    ],
    ilgiliOzellikler: ["asi-takibi", "hasta-portali"],
    ilgiliBranslar: ["pediatri", "aile-hekimligi"],
  },
  {
    slug: "turk-buyume-egrileri-persentil",
    baslik: "Türk Büyüme Eğrileri ve Persentil Hesabı | Notya",
    aciklama:
      "Türk çocukları için Neyzi büyüme eğrileri ile WHO eğrileri arasındaki fark, persentil ve z-skor nedir, persentil kayması nasıl izlenir ve hedef boy hesabı.",
    h1: "Türk büyüme eğrileri: persentil, z-skor ve hedef boy",
    ozet:
      "Bir çocuğun büyümesini değerlendirmek için tek bir ölçümden çok, ölçümlerin eğri üzerindeki seyri önemlidir. Bu yazı Türk çocukları için kullanılan Neyzi referanslarını, WHO eğrilerini ve persentil hesabının temellerini özetler.",
    yayinTarihi: T,
    guncellemeTarihi: T,
    inceleme: BEKLIYOR,
    bolumler: [
      {
        baslik: "Neyzi referans değerleri",
        paragraflar: [
          "Türk çocukları için kilo, boy, baş çevresi ve VKİ referans değerleri Neyzi ve arkadaşları tarafından 2015'te Journal of Clinical Research in Pediatric Endocrinology'de yayımlanmıştır. Değerler LMS yöntemiyle verilir; kız ve erkek çocuklar için ayrı eğriler vardır.",
        ],
      },
      {
        baslik: "WHO eğrileri",
        paragraflar: [
          "WHO Çocuk Büyüme Standartları (2006) 0–5 yaşı, WHO 2007 büyüme referansı 5–19 yaşı kapsar. 2 yaşın altında boy yatarak, 2 yaştan sonra ayakta ölçülür; eğri seçimi bu ölçüm biçimine uygun olmalıdır.",
          "Hangi eğrinin esas alınacağı klinik bir karardır; aynı çocuğu her vizitte aynı referansla izlemek, kaymaları doğru görmek için önemlidir.",
        ],
      },
      {
        baslik: "Persentil ve z-skor",
        paragraflar: [
          "Persentil, çocuğun aynı yaş ve cinsiyetteki referans topluluk içindeki sırasını gösterir: 25. persentil, çocukların yüzde 25'inin bu değerin altında olduğu anlamına gelir. Z-skor ise ölçümün ortancadan kaç standart sapma uzakta olduğunu gösterir ve uç değerlerde persentilden daha ayırt edicidir.",
        ],
      },
      {
        baslik: "Tek ölçüm değil, seyir",
        paragraflar: [
          "Büyümede asıl bilgi seyirdedir. Ana persentil çizgilerini aşağı ya da yukarı kesen bir değişim, yıllık büyüme hızındaki yavaşlama ve kilo ile boy arasındaki açılma, pediatri pratiğinde ayrıca değerlendirilmesi gereken işaretlerdir.",
          "2 yaştan sonra VKİ persentilinde 85–94. persentil fazla kilolu, 95. persentil ve üzeri obez olarak sınıflanır.",
        ],
      },
      {
        baslik: "Hedef boy",
        paragraflar: [
          "Anne ve baba boyuna göre hedef boy (Tanner yöntemi) erkek çocukta (anne boyu + baba boyu + 13) / 2, kız çocukta (anne boyu + baba boyu − 13) / 2 olarak hesaplanır; yaklaşık ±8,5 cm'lik bir aralık kabul edilir. Bu bir tahmindir, erişkin boyunu garanti etmez.",
        ],
      },
      {
        baslik: "Prematüre bebek",
        paragraflar: [
          "37. haftadan önce doğan bebeklerde büyüme persentili en az kronolojik 24. aya kadar düzeltilmiş yaşa göre de değerlendirilir. Düzeltilmiş yaş, kronolojik yaştan (40 hafta − doğumdaki gestasyon haftası) çıkarılarak bulunur.",
        ],
      },
    ],
    kaynaklar: [
      {
        ad: "Neyzi O, Bundak R, Gökçay G, ve ark. Reference Values for Weight, Height, Head Circumference, and Body Mass Index in Turkish Children",
        yayinci: "J Clin Res Pediatr Endocrinol",
        surum: "2015;7(4):280-293, doi:10.4274/jcrpe.2183",
        url: "https://doi.org/10.4274/jcrpe.2183",
      },
      { ad: "WHO Child Growth Standards", yayinci: "Dünya Sağlık Örgütü", surum: "2006", url: "https://www.who.int/tools/child-growth-standards" },
      { ad: "WHO Growth Reference 5–19 years", yayinci: "Dünya Sağlık Örgütü", surum: "2007", url: "https://www.who.int/tools/growth-reference-data-for-5to19-years" },
      { ad: "Engle WA. Age terminology during the perinatal period", yayinci: "Pediatrics", surum: "2004;114(5):1362-1364" },
    ],
    ilgiliOzellikler: ["buyume-egrileri", "hasta-portali"],
    ilgiliBranslar: ["pediatri", "endokrinoloji", "aile-hekimligi"],
  },
  {
    slug: "hasta-bilgi-formu",
    baslik: "Hasta Bilgi Formu: Neler Sorulmalı, KVKK | Notya",
    aciklama:
      "Muayenehane için hasta bilgi formu: hangi bilgiler sorulmalı, branşa özel sorular, KVKK aydınlatma ve açık rıza, formu muayeneden önce dijital doldurtmak.",
    h1: "Hasta bilgi formu: neler sorulmalı ve KVKK'ya nasıl uyulur",
    ozet:
      "İyi hazırlanmış bir hasta bilgi formu, muayenenin ilk dakikalarını hastayı tanımaya değil sorununu konuşmaya ayırmanızı sağlar. Bu yazı formun içeriğini ve kişisel veri tarafını özetler.",
    yayinTarihi: T,
    guncellemeTarihi: T,
    inceleme: BEKLIYOR,
    bolumler: [
      {
        baslik: "Her branşta ortak çekirdek",
        paragraflar: ["Branş ne olursa olsun formun omurgası aynıdır:"],
        maddeler: [
          "Kimlik ve iletişim bilgileri",
          "Sigorta bilgisi",
          "Sürekli kullanılan ilaçlar ve alerjiler",
          "Geçirilmiş hastalık ve ameliyatlar, aile öyküsü",
          "KVKK aydınlatma metni ve gerekli onaylar",
        ],
      },
      {
        baslik: "İlk soru: bugün neden geldiniz?",
        paragraflar: [
          "Formun ilk sorusu başvuru nedeni olmalıdır. Hekimin hastayı kısa sürede anlaması için en değerli alan budur ve birçok formda atlanır.",
          "Ardından branşa özel sorular gelir: pediatride doğum ağırlığı, boyu ve baş çevresi ile gelişim öyküsü; kadın hastalıkları ve doğumda son adet tarihi ve obstetrik öykü gibi.",
        ],
      },
      {
        baslik: "Kısa ve işaretlemeli",
        paragraflar: [
          "Form telefonda birkaç dakikada doldurulabilmelidir. Uzun serbest metin yerine evet/hayır ve işaretlemeli seçenekler hem hastanın işini kolaylaştırır hem de cevapları düzenli tutar.",
        ],
      },
      {
        baslik: "KVKK: aydınlatma ve açık rıza",
        paragraflar: [
          "Sağlık verisi, 6698 sayılı Kanun'da özel nitelikli kişisel veri olarak düzenlenir. Formda hastaya verinin kim tarafından, hangi amaçla ve hangi hukuki sebeple işlendiğini, kimlere aktarılabileceğini ve haklarını anlatan bir aydınlatma metni sunulmalıdır.",
          "Açık rıza; belirli bir konuya ilişkin, bilgilendirmeye dayanan ve özgür iradeyle verilen rızadır. Aydınlatma metni ile açık rıza metni ayrı tutulmalı, rıza bir hizmetin ön şartı gibi sunulmamalıdır. Hangi işlem için açık rıza gerektiğini hukuk danışmanınızla belirleyin.",
        ],
      },
      {
        baslik: "Muayeneden önce, dijital olarak",
        paragraflar: [
          "Formu randevudan önce bir bağlantıyla göndermek, bekleme salonunda kâğıt doldurmanın yerini alır ve cevapların doğrudan hastanın dosyasına geçmesini sağlar. Notya'da hasta bilgi formu her branşta ortak bir çekirdek ve branşa özel sorularla gelir; KVKK onayı formun içindedir.",
        ],
      },
    ],
    kaynaklar: [
      { ad: "6698 sayılı Kişisel Verilerin Korunması Kanunu", yayinci: "T.C. Resmî Gazete", surum: "07.04.2016, sayı 29677 (güncel hâli)", url: "https://www.kvkk.gov.tr" },
      { ad: "Aydınlatma Yükümlülüğünün Yerine Getirilmesinde Uyulacak Usul ve Esaslar Hakkında Tebliğ", yayinci: "Kişisel Verileri Koruma Kurumu", surum: "Resmî Gazete, 10.03.2018, sayı 30356" },
      { ad: "Kişisel Sağlık Verileri Hakkında Yönetmelik", yayinci: "T.C. Sağlık Bakanlığı", surum: "Resmî Gazete, 21.06.2019, sayı 30808" },
    ],
    ilgiliOzellikler: ["randevu-ve-hasta-bilgi-formu", "kvkk-ve-guvenlik"],
    ilgiliBranslar: ["pediatri", "kadin-hastaliklari-dogum", "dermatoloji"],
  },
  {
    slug: "kvkk-hekim-hasta-verisi",
    baslik: "KVKK ve Hekim: Hasta Verisini Korumak | Notya",
    aciklama:
      "Muayenehane hekimi için KVKK: veri sorumlusu olmak, sağlık verisinin özel niteliği, yurt dışına aktarım, veri ihlali bildirimi ve kısa bir kontrol listesi.",
    h1: "KVKK ve hekim: hasta verisini korumak için bilmeniz gerekenler",
    ozet:
      "Muayenehanesinde hasta kaydı tutan hekim, bu verilerin veri sorumlusudur. Bu yazı Kişisel Verilerin Korunması Kanunu'nun hekimi en çok ilgilendiren başlıklarını sade bir dille özetler; hukuki danışmanlığın yerini tutmaz.",
    yayinTarihi: T,
    guncellemeTarihi: T,
    inceleme: BEKLIYOR,
    bolumler: [
      {
        baslik: "Veri sorumlusu sizsiniz",
        paragraflar: [
          "Hastanızın verisini hangi amaçla ve hangi araçlarla işleyeceğinize siz karar verirsiniz; bu nedenle KVKK'daki veri sorumlusu sizsiniz. Kullandığınız yazılım ya da bulut hizmeti, sizin adınıza veri işleyen konumundadır ve aranızdaki ilişki yazılı olarak düzenlenmelidir.",
        ],
      },
      {
        baslik: "Sağlık verisi özel nitelikli veridir",
        paragraflar: [
          "Kanun'un 6. maddesi sağlık verilerini özel nitelikli kişisel veri sayar ve işlenme şartlarını ayrıca düzenler. Kanun, tıbbi teşhis ve tedavi hizmetlerinin yürütülmesi amacıyla sır saklama yükümlülüğü altındaki kişilerce işlenmeye ilişkin bir işleme şartı içerir; hangi işlem için hangi hukuki sebebe dayanacağınızı ve açık rıza alıp almayacağınızı hukuk danışmanınızla belirleyin.",
          "Kişisel Verileri Koruma Kurulu'nun özel nitelikli kişisel veriler için aldığı yeterli önlemler kararı; erişim yetkilerinin sınırlandırılması, şifreleme ve kayıtların tutulması gibi teknik ve idari tedbirleri sayar.",
        ],
      },
      {
        baslik: "Yurt dışına aktarım: 2024 değişikliği",
        paragraflar: [
          "7499 sayılı Kanun'la Kanun'un 6. ve 9. maddeleri değişti ve yeni düzen 1 Haziran 2024'te yürürlüğe girdi. Yurt dışına aktarım artık yeterlilik kararı, standart sözleşme gibi uygun güvenceler ya da sınırlı istisnalarla yapılır. Standart sözleşmeyle aktarımda, sözleşmenin imzalanmasından itibaren beş iş günü içinde Kurum'a bildirim yapılması gerekir.",
          "Bulut tabanlı bir yazılım kullanıyorsanız verinin hangi ülkede işlendiğini ve hangi güvenceyle aktarıldığını sağlayıcınızın aydınlatma metninden öğrenin.",
        ],
      },
      {
        baslik: "Veri ihlali olursa",
        paragraflar: [
          "Kişisel veriler kanuna aykırı olarak başkalarınca elde edilirse, veri sorumlusu durumu en kısa sürede ilgili kişiye ve Kurul'a bildirir. Kurul bu süreyi, ihlalin öğrenilmesinden itibaren en geç 72 saat olarak yorumlamaktadır.",
        ],
      },
      {
        baslik: "Muayenehane için kısa kontrol listesi",
        paragraflar: ["Aşağıdaki maddeler, hukuki incelemenin yerini tutmaz; nereden başlayacağınızı gösterir:"],
        maddeler: [
          "Hastaya sunduğunuz bir aydınlatma metni var mı?",
          "Açık rıza aldığınız işlemler ayrı bir metinde mi?",
          "Hasta kayıtlarına kimler, hangi yetkiyle erişiyor? Sekreterin erişimi sınırlı mı?",
          "Kullandığınız yazılım verileri şifreliyor mu, hangi ülkede işliyor?",
          "VERBİS kayıt yükümlülüğünüzü Kurum'un güncel muafiyet kararlarına göre kontrol ettiniz mi?",
          "Saklama süresi dolan kayıtlar için bir imha yönteminiz var mı?",
        ],
      },
    ],
    kaynaklar: [
      { ad: "6698 sayılı Kişisel Verilerin Korunması Kanunu", yayinci: "T.C. Resmî Gazete", surum: "07.04.2016, sayı 29677 (güncel hâli)", url: "https://www.kvkk.gov.tr" },
      { ad: "7499 sayılı Ceza Muhakemesi Kanunu ile Bazı Kanunlarda Değişiklik Yapılmasına Dair Kanun", yayinci: "T.C. Resmî Gazete", surum: "12.03.2024, sayı 32487" },
      { ad: "Özel Nitelikli Kişisel Verilerin İşlenmesinde Veri Sorumlularınca Alınması Gereken Yeterli Önlemler", yayinci: "Kişisel Verileri Koruma Kurulu", surum: "Karar 2018/10, 31.01.2018" },
      { ad: "Kişisel Sağlık Verileri Hakkında Yönetmelik", yayinci: "T.C. Sağlık Bakanlığı", surum: "Resmî Gazete, 21.06.2019, sayı 30808" },
    ],
    ilgiliOzellikler: ["kvkk-ve-guvenlik", "belge-ekleme"],
    ilgiliBranslar: ["psikiyatri", "pediatri", "klinik-psikoloji"],
  },
  {
    slug: "pediatride-zaman-yonetimi",
    baslik: "Pediatri Muayenehanesinde Zaman Yönetimi | Notya",
    aciklama:
      "Pediatri muayenehanesinde zaman yönetimi: izlem vizitlerini planlamak, formu önceden doldurtmak, vizit şablonları, aşı ve izlem hatırlatmaları.",
    h1: "Pediatri muayenehanesinde zaman yönetimi",
    ozet:
      "Pediatride günün büyük kısmı tekrarlayan işlere gider: izlem vizitleri, aşı kontrolü, büyüme ölçümü ve velinin soruları. Bu yazı, bu işleri hasta başında geçen zamandan çalmadan düzenlemenin yollarını derler.",
    yayinTarihi: T,
    guncellemeTarihi: T,
    inceleme: BEKLIYOR,
    bolumler: [
      {
        baslik: "İzlem vizitlerini takvime göre planlayın",
        paragraflar: [
          "Sağlıklı çocuk izlemlerinin zamanlaması Sağlık Bakanlığı'nın Bebek, Çocuk, Ergen İzlem Protokolleri'nde tanımlıdır. İzlem ve aşı zamanlarını kontrol randevusunu verirken birlikte planlamak, aynı aileyle iki ayrı randevu yerine tek vizit demektir.",
        ],
      },
      {
        baslik: "Bilgileri muayeneden önce toplayın",
        paragraflar: [
          "Doğum öyküsü, beslenme, aşı durumu ve başvuru nedeni muayeneden önce bir formla toplandığında, muayenenin ilk dakikaları soru-cevaba değil çocuğa ayrılır.",
        ],
      },
      {
        baslik: "Tekrarlayan işleri şablona çevirin",
        paragraflar: ["Sık gördüğünüz tablolar için kendi şablonlarınızı hazırlayın:"],
        maddeler: [
          "Sık konulan tanı ve reçete taslağı",
          "Yaşa göre tarama maddeleri (işitme, görme, gelişim, D vitamini ve demir)",
          "Standart kontrol aralıkları",
          "Veliye verilen yazılı bilgiler",
        ],
      },
      {
        baslik: "Hatırlatmayı sisteme bırakın",
        paragraflar: [
          "Aşısı geciken, izlemi kaçan ya da persentili kayan çocukları hafızadan değil listeden takip etmek hem zaman kazandırır hem de takipten düşen çocuk sayısını azaltır. Hatırlatmanın toplu ve tek dokunuşla gönderilebilmesi, sekreterin telefon başında geçirdiği zamanı da kısaltır.",
        ],
      },
      {
        baslik: "Velinin sorularına yazılı cevap",
        paragraflar: [
          "Büyüme eğrisi, aşı karnesi ve ziyaret özeti velinin elinde olduğunda, aynı soruların telefonla tekrar sorulma ihtimali azalır. Paylaşılan her bilginin hekim onayından geçmesi ise iletişimin kontrolünü hekimde tutar.",
        ],
      },
      {
        baslik: "Notu muayene biterken bitirin",
        paragraflar: [
          "Gün sonuna kalan notlar, muayenehanenin en büyük zaman kayıplarından biridir. Notya muayeneyi dinler ve muayene notunu seans biter bitmez hazırlar; siz düzeltip onaylarsınız. Not yazmaya giden saatler size kalsın.",
        ],
      },
    ],
    kaynaklar: [
      { ad: "Bebek, Çocuk, Ergen İzlem Protokolleri", yayinci: "T.C. Sağlık Bakanlığı Halk Sağlığı Genel Müdürlüğü, Çocuk ve Ergen Sağlığı Dairesi Başkanlığı", surum: "Ankara 2018" },
      { ad: "Ulusal Aşı Takvimi", yayinci: "T.C. Sağlık Bakanlığı", url: "https://asi.saglik.gov.tr" },
    ],
    ilgiliOzellikler: ["muayene-notu", "asi-takibi", "randevu-ve-hasta-bilgi-formu"],
    ilgiliBranslar: ["pediatri"],
  },
  {
    slug: "gebelik-izlemi-dobyr-2026",
    baslik: "Gebelik İzlemi 2026: SB Doğum Öncesi Bakım Rehberi | Notya",
    aciklama:
      "Sağlık Bakanlığı Doğum Öncesi Bakım Yönetim Rehberi 2026: dört izlemin zamanlaması, tarama haftaları, diyabet ve Rh taraması, tehlike işaretleri.",
    h1: "Gebelik izlemi 2026: Doğum Öncesi Bakım Yönetim Rehberi'nin özeti",
    ozet:
      "Sağlık Bakanlığı Halk Sağlığı Genel Müdürlüğü, Doğum Öncesi Bakım Yönetim Rehberi'nin 2026 baskısını yayımladı (Yayın No 1402). Bu yazı izlem zamanlamasını ve tarama haftalarını rehberin metnine göre özetler.",
    yayinTarihi: T,
    guncellemeTarihi: T,
    inceleme: BEKLIYOR,
    bolumler: [
      {
        baslik: "En az dört nitelikli izlem",
        paragraflar: ["Rehber her gebenin en az dört kez nitelikli olarak izlenmesini hedefler:"],
        maddeler: ["1. izlem: gebeliğin ilk 14 haftası içinde", "2. izlem: 18–24. haftalar", "3. izlem: 28–32. haftalar", "4. izlem: 36–38. haftalar"],
      },
      {
        baslik: "Tarama haftaları",
        paragraflar: ["Rehberde yer alan başlıca tarama zamanları:"],
        maddeler: [
          "11–14. haftalar: ultrasonografi ile ense saydamlığı ve kombine test",
          "16–20. haftalar: üçlü / dörtlü test",
          "18–24. haftalar: ultrasonografi ile fetal anomali taraması",
          "Yüksek risk grubunda olmayan tüm gebelere 24–28. haftalar arasında 50 g glukoz taraması; risk grubunda erken tarama",
          "Rh negatif ve indirekt Coombs negatif gebede 28. haftada tekrar; 28. haftadan itibaren anti-D",
        ],
      },
      {
        baslik: "Diğer başlıklar",
        paragraflar: [
          "Rehber demir desteğine 16. haftada başlanmasını, Tdab aşısının 18–24. haftalarda yapılmasını ve 32. haftadan itibaren evde haftalık tansiyon ölçümünü, değer 130/80 mmHg'nin üstündeyse doktora başvurulmasını önerir. Gebe okulu ve doğum sonrası yöntem danışmanlığı da izlemlerin parçasıdır.",
        ],
      },
      {
        baslik: "Gebeye anlatılacak tehlike işaretleri",
        paragraflar: ["Rehberde sayılan tehlike işaretleri:"],
        maddeler: [
          "Şiddetli bulantı ve kusma",
          "Vajinal kanama veya su gelmesi",
          "Konvülziyon, şiddetli baş ağrısı, görmede bulanıklık",
          "Ateş, karın ağrısı, solunum güçlüğü veya sık solunum",
          "Yüz, el ve bacaklarda şişme",
          "Bebek hareketlerinde azalma",
          "Nedeni açıklanamayan cilt kaşıntısı",
          "Günlük aktiviteleri yerine getirememe",
        ],
      },
      {
        baslik: "İzlemi takip etmek",
        paragraflar: [
          "Dört izlemin ve tarama pencerelerinin her gebe için ayrı ayrı izlenmesi, kaçan bir taramanın zamanında fark edilmesini sağlar. Notya'nın gebelik takviminde her pencere açık, kapanmak üzere ya da kaçırıldı olarak görünür; gebe de kendi izlem takvimini Sağlığım sayfasındaki Gebeliğim bölümünde görür.",
        ],
      },
    ],
    kaynaklar: [
      {
        ad: "Doğum Öncesi Bakım Yönetim Rehberi",
        yayinci: "T.C. Sağlık Bakanlığı Halk Sağlığı Genel Müdürlüğü, Kadın ve Üreme Sağlığı Dairesi Başkanlığı",
        surum: "1. Baskı, Ankara 2026, Yayın No 1402, ISBN 978-625-93191-7-9",
        url: "https://hsgm.saglik.gov.tr",
      },
      {
        ad: "Riskli Gebelikler Yönetim Rehberi",
        yayinci: "T.C. Sağlık Bakanlığı Halk Sağlığı Genel Müdürlüğü, Kadın ve Üreme Sağlığı Dairesi Başkanlığı",
        surum: "1. Baskı, Ankara 2026, Yayın No 1414",
      },
    ],
    ilgiliOzellikler: ["hasta-portali", "muayene-notu"],
    ilgiliBranslar: ["kadin-hastaliklari-dogum", "aile-hekimligi"],
  },
];

export function rehberYazisi(slug: string): RehberYazisi | undefined {
  return REHBER_YAZILARI.find((r) => r.slug === slug);
}

/** An article is indexable only after a doctor's review is recorded. */
export function rehberDizinlenir(r: RehberYazisi): boolean {
  return r.inceleme.durum === "tamam";
}

export const REHBER_HUB = {
  yol: "/rehber",
  baslik: "Hekim Rehberi: Muayene, Aşı, Büyüme, KVKK | Notya",
  aciklama:
    "Hekimler için kaynaklı rehber yazıları: muayene notu yazımı, SB çocuk aşı takvimi, Türk büyüme eğrileri, gebelik izlemi, hasta bilgi formu ve KVKK.",
  h1: "Hekim rehberi",
} as const;
