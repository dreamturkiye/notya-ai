/**
 * SEO-2026-11 — content of /ozellikler and /ozellikler/[slug]. Every statement checked against main (önce doğrula,
 * 2026-11-29). Sources in code for each page are named in the comment above it, so the next editor can re-check.
 * Rules: no "AI" / "yapay zekâ", "muayene notu" never "SOAP", no integration claims, no usage numbers.
 */
import type { SssMaddesi } from "./site";

export type OzellikBolumu = { baslik: string; metin: string; maddeler?: readonly string[] };

export type OzellikSayfasi = {
  slug: string;
  ad: string;
  /** One line for cards and the hub. */
  kisa: string;
  baslik: string;
  aciklama: string;
  h1: string;
  giris: string;
  bolumler: readonly OzellikBolumu[];
  sss?: readonly SssMaddesi[];
  /** Embed the intro video (it shows the takvim → muayene → muayene notu flow). */
  tanitimVideosu?: boolean;
  ilgiliBranslar: readonly string[];
  ilgiliRehber: readonly string[];
};

export const OZELLIK_SAYFALARI: readonly OzellikSayfasi[] = [
  // lib/doktor/soapUret.ts, app/api/sessions/[id]/end, components/doktor-landing/conversation.tsx, MESLEKTAS-V2.
  {
    slug: "muayene-notu",
    ad: "Muayene notu",
    kisa: "Muayeneyi dinler, muayene notunu Türkçe yazar; siz onaylarsınız.",
    baslik: "Muayene Notu: Muayene Biter, Not Hazırdır | Notya",
    aciklama:
      "Notya muayeneyi dinler, konuşmayı Türkçe yazıya döker, muayene notunu branşınızın alanlarıyla hazırlar. Not, siz onaylamadan kesinleşmez. Ücretsiz deneyin.",
    h1: "Muayene notu: muayene biter, not hazırdır",
    giris:
      "Muayeneyi bir kez başlatırsınız; Notya konuşmayı dinler ve Türkçe yazıya döker. Seans biter bitmez muayene notu, branşınızın kendi alanlarıyla önünüzdedir. Düzeltir, onaylarsınız; not ancak o zaman kesinleşir.",
    tanitimVideosu: true,
    bolumler: [
      {
        baslik: "Konuşarak çalışın",
        metin:
          "Bir kez dokunun, asistan dinlemeye başlar; araya girdiğinizde susar. Hasta ile konuşmanız gerçek zamanlı olarak Türkçe yazıya dökülür.",
      },
      {
        baslik: "Branşınızın alanlarıyla",
        metin:
          "Muayene notu Türk tıp geleneğindeki düzenle yazılır: şikâyet, şikâyetin hikâyesi, özgeçmiş, soygeçmiş ve alışkanlıklar; ardından fizik muayene, değerlendirme ve plan. Pediatride ateş, kilo, boy ve gelişim, kardiyolojide EKG ve EF gibi branş alanları kendi yerine yazılır.",
      },
      {
        baslik: "Not gövdesinde yalnız sizin söyledikleriniz",
        metin:
          "Muayene notuna yalnız muayenede söylenenler yazılır. Asistanın önerileri, ayırıcı tanı düşünceleri ve ICD-10 önerileri ayrı bir alanda, yalnız size görünür; hangisini alacağınıza siz karar verirsiniz.",
      },
      {
        baslik: "Muayene sonu tek akışta",
        metin: "Not hazır olduğunda muayene sonu adımları sırayla önünüze gelir; istemediğiniz adımı atlarsınız.",
        maddeler: ["Reçete taslağı", "Rapor taslağı", "Kontrol randevusu", "Hastanın Sağlığım sayfasına ziyaret özeti"],
      },
      {
        baslik: "Tercihlerinizi öğrenir",
        metin:
          "Sık kullandığınız vizit şablonlarını tek dokunuşla uygularsınız. Notya düzeltmelerinizden ve tercihlerinizden öğrenir; aynı şeyi ikinci kez söyletmemeye çalışır.",
      },
    ],
    sss: [
      {
        soru: "Muayene notu hangi dilde yazılıyor?",
        cevap: "Türkçe. Konuşma Türkçe yazıya dökülür, muayene notu Türkçe tıbbi terminolojiyle hazırlanır.",
      },
      {
        soru: "Not, onayım olmadan dosyaya geçer mi?",
        cevap: "Hayır. Muayene notu siz onaylayana kadar taslaktır; düzeltip onayladığınızda kesinleşir.",
      },
      {
        soru: "Notu e-Nabız veya MBYS'ye nasıl aktarırım?",
        cevap:
          "Notya notu e-Nabız ve MBYS alanlarına kopyalamaya hazır hâle getirir; kaydı Bakanlık ekranında kendi hesabınızla siz yaparsınız. Notya bu sistemlere kendiliğinden gönderim yapmaz.",
      },
    ],
    ilgiliBranslar: ["pediatri", "kadin-hastaliklari-dogum", "dermatoloji", "dahiliye"],
    ilgiliRehber: ["muayene-notu-nasil-yazilir", "pediatride-zaman-yonetimi"],
  },
  // lib/asi/ulusalAsiTakvimi.ts, lib/asi/karneOkuma.ts, lib/asi/karnePdf.tsx, lib/asi/onam, lib/portal/moduller.ts (asi-karnesi universal).
  {
    slug: "asi-takibi",
    ad: "Aşı takibi",
    kisa: "SB aşı takvimi, telafi planı, Aşı Karnesi ve aşı hatırlatmaları.",
    baslik: "Aşı Takibi: SB Aşı Takvimi ve Telafi Planı | Notya",
    aciklama:
      "Notya ile aşı takibi: SB Ulusal Aşı Takvimi'ne göre yapıldı, zamanı geldi ve gecikti listesi, telafi planı, kâğıt aşı kartını okuma ve hastaya Aşı Karnesi.",
    h1: "Aşı takibi: SB aşı takvimi, telafi planı ve Aşı Karnesi",
    giris:
      "Aşı sekmesi T.C. Sağlık Bakanlığı Ulusal Aşı Takvimi'nin 6'lı karma dönemini esas alır. Her aşı yapıldı, zamanı geldi ya da gecikti olarak görünür; geciken çocuk için seriyi baştan başlatmayan bir telafi planı hazırlanır.",
    bolumler: [
      {
        baslik: "Takvim, çocuğun yaşına göre",
        metin: "Doğum tarihinden bugün yapılabilecek aşılar ve sıradaki dozlar hesaplanır.",
        maddeler: [
          "Yapıldı · zamanı geldi · gecikti",
          "Seriyi baştan başlatmayan telafi planı",
          "Takvim dışı (özel) aşılar kayıtta ayrı görünür",
        ],
      },
      {
        baslik: "Kâğıt aşı kartı dakikalar içinde dosyada",
        metin:
          "Velinin getirdiği aşı kartının fotoğrafını çekersiniz; satırlar ve tarihler okunur. Kimlik alanları fotoğraf cihazdan çıkmadan önce gizlenir.",
      },
      {
        baslik: "Aşı Karnesi hastanın cebinde",
        metin:
          "Her branşta hastanın Sağlığım sayfasında Aşı Karnesi bölümü vardır; karne PDF olarak da indirilebilir. Pediatride dijital aşı bilgilendirme ve onam akışı ayrıca bulunur.",
      },
      {
        baslik: "Geciken aşı listede kalır",
        metin:
          "Pediatri kohort panelinde aşısı geciken çocuklar listelenir; veliye hatırlatmayı tek dokunuşla gönderirsiniz.",
      },
    ],
    sss: [
      {
        soru: "Notya hangi aşı takvimini kullanıyor?",
        cevap:
          "T.C. Sağlık Bakanlığı Ulusal Aşı Takvimi'ni (Genişletilmiş Bağışıklama Programı, 6'lı karma dönemi). Takvim yılda en az bir kez gözden geçirilir; resmî yazısı doğrulanamayan değişiklikler ekranda not olarak belirtilir.",
      },
      {
        soru: "Aşı Karnesi yalnız pediatride mi var?",
        cevap:
          "Hayır. Aşı Karnesi her branşta hastanın Sağlığım sayfasında bulunur. Dijital aşı bilgilendirme ve onam akışı ise yalnız pediatriye özeldir.",
      },
    ],
    ilgiliBranslar: ["pediatri", "aile-hekimligi", "cocuk-cerrahisi"],
    ilgiliRehber: ["cocuk-asi-takvimi-2026", "pediatride-zaman-yonetimi"],
  },
  // lib/clinical/buyumeEgrisi.ts (Neyzi 2015), lib/clinical/whoBuyumeLms.ts, lib/clinical/hedefBoy.ts, lib/clinical/prematur/duzeltilmisYas.ts.
  {
    slug: "buyume-egrileri",
    ad: "Büyüme eğrileri",
    kisa: "Neyzi ve WHO persentilleri, z-skor, büyüme hızı ve hedef boy.",
    baslik: "Büyüme Eğrileri: Neyzi ve WHO Persentil | Notya",
    aciklama:
      "Türk çocukları için Neyzi ve WHO büyüme eğrileri: kilo, boy, baş çevresi ve VKİ persentili, z-skor, persentil kayması, büyüme hızı ve hedef boy.",
    h1: "Büyüme eğrileri: Neyzi ve WHO persentilleri tek dokunuşla",
    giris:
      "Ölçümü girersiniz; persentil ve z-skor anında hesaplanır, nokta çocuğun eğrisine eklenir. Türk çocukları için Neyzi referans değerleri ile WHO eğrileri arasında tek dokunuşla geçersiniz.",
    bolumler: [
      {
        baslik: "Dört eğri, kız ve erkek ayrı",
        metin: "Kilo, boy, baş çevresi ve 2 yaştan sonra VKİ için persentil ve z-skor.",
        maddeler: ["Neyzi (Türk çocukları, 2015)", "WHO Çocuk Büyüme Standartları (0–5 yaş) ve WHO 2007 (5–19 yaş)"],
      },
      {
        baslik: "Eğilimi görün",
        metin: "Önceki ölçümlerle eğri çizilir; persentil kayması ve yıllık büyüme hızı (cm/yıl) gösterilir.",
      },
      {
        baslik: "Hedef boy ve prematüre bebek",
        metin:
          "Anne ve baba boyundan çocuğun tahmini erişkin boyu hesaplanır. Prematüre bebekte kronolojik ve düzeltilmiş yaşa göre persentil yan yana görünür; term bebek etkilenmez.",
      },
      {
        baslik: "Veli de görür",
        metin:
          "Büyüme eğrisi velinin Sağlığım sayfasında da yer alır; hasta bilgi formunda girilen doğum ölçümleri eğride ilk nokta olur.",
      },
    ],
    sss: [
      {
        soru: "Neyzi ve WHO eğrileri arasındaki fark nedir?",
        cevap:
          "Neyzi referans değerleri Türk çocuklarından elde edilmiştir; WHO eğrileri uluslararası standarttır. Notya ikisini de gösterir ve tek dokunuşla geçiş yapmanızı sağlar; hangisini esas alacağınız klinik kararınızdır.",
      },
      {
        soru: "Persentil hesabını Notya mı yapıyor?",
        cevap:
          "Evet. Persentil ve z-skor, yayımlanmış LMS parametreleriyle hesaplanır; ölçüm girildiği anda sonuç görünür.",
      },
    ],
    ilgiliBranslar: ["pediatri", "aile-hekimligi", "endokrinoloji"],
    ilgiliRehber: ["turk-buyume-egrileri-persentil"],
  },
  // lib/medula/receteHazirla.ts ("Medula için kopyala"), docs/MBYS-YARDIMCI.md, app/doktor-tools/enabiz, lib/doktor/dozHesap.ts.
  {
    slug: "recete-ve-mbys",
    ad: "Reçete ve MBYS'ye kopyalama",
    kisa: "Reçete taslağı ve e-Nabız / MBYS / Medula'ya kopyalamaya hazır metin.",
    baslik: "Reçete Taslağı ve Medula, MBYS'ye Kopyalama | Notya",
    aciklama:
      "Notya reçete taslağını, tanıları ve muayene notunu Medula, e-Nabız ve MBYS ekranlarına kopyalamaya hazırlar. Kaydı ve e-imzayı her zaman siz yaparsınız.",
    h1: "Reçete taslağı ve Medula, e-Nabız, MBYS'ye kopyalama",
    giris:
      "Özel hekimin en sevmediği günlük işlerden biri aynı bilgiyi Bakanlık ve SGK ekranlarına yeniden yazmaktır. Notya o tıktan önceki her şeyi hazırlar; kaydı ve e-imzayı kendi hesabınızla siz yaparsınız.",
    bolumler: [
      {
        baslik: "Medula için kopyala",
        metin:
          "İlaç satırları Medula'nın istediği biçime (doz, periyot, birim, kutu adedi) çevrilir, tanılar ICD-10 olarak sıralanır ve tek parça bir metin olarak kopyalanır. Reçeteyi Medula'da kendi e-imzanızla yazarsınız.",
      },
      {
        baslik: "Reçeteden önce uyarılar",
        metin:
          "İlaç etkileşimi, doz tavanı ve SUT kuralları reçete taslağında sormadan hatırlatılır. Pediatride ve kiloya göre dozlanan ilaçlarda doz hesaplayıcı doz başına mg ve mL'yi gösterir.",
      },
      {
        baslik: "e-Nabız ve MBYS",
        metin:
          "Muayene alanları e-Nabız ve MBYS ekranlarına kopyalamaya hazırlanır. Gün sonu kuyruğunda hangi vizitin hazır, hangisinin eksik olduğunu görürsünüz. Bakanlık ekranındaki her düğmeye siz basarsınız.",
      },
      {
        baslik: "Raporlar",
        metin:
          "Hasta raporları, epikriz ve branşa özel SGK rapor taslakları (ör. biyolojik tedavi, işitme cihazı, analık istirahati) kopyalanabilir metin olarak hazırlanır.",
      },
    ],
    sss: [
      {
        soru: "Notya Medula'ya reçete gönderiyor mu?",
        cevap:
          "Hayır. Notya reçete taslağını Medula biçiminde hazırlar ve kopyalanabilir metin üretir; reçeteyi Medula'da kendi hesabınız ve e-imzanızla siz yazarsınız.",
      },
      {
        soru: "e-Nabız ile entegre mi?",
        cevap:
          "Notya e-Nabız'a doğrudan bağlanmaz. Muayene alanlarını e-Nabız ve MBYS ekranlarına kopyalamaya hazır hâle getirir; kaydı sistemde siz yaparsınız.",
      },
    ],
    ilgiliBranslar: ["pediatri", "dahiliye", "dermatoloji", "kadin-hastaliklari-dogum"],
    ilgiliRehber: ["muayene-notu-nasil-yazilir"],
  },
  // lib/portal/moduller.ts, lib/portal/navSirasi.ts, HASTA-ALANI-MARKA, PORTAL-TABAN-ONCE, RANDEVU-V2.
  {
    slug: "hasta-portali",
    ad: "Hasta portalı (Sağlığım)",
    kisa: "Her hastaya uygulama indirmeden açılan, sizin adınızla gelen sayfa.",
    baslik: "Hasta Portalı Sağlığım: Hastanız İçin Kişisel Sayfa | Notya",
    aciklama:
      "Sağlığım, hastanıza uygulama indirmeden açılan PIN'li sayfa: ziyaret özeti, sonuçlar, ilaçlar, takip planı, mesajlar, randevu ve branşınıza özel bölüm.",
    h1: "Hasta portalı Sağlığım: hastanız muayenehanenizi cebinde taşır",
    giris:
      "Her hastanıza özel, PIN'le açılan bir sayfa. Hasta uygulama indirmez; bağlantıyı açar ve girer. Sayfa sizin adınız ve logonuzla açılır; paylaşılan her bilgi sizin onayınızdan geçer.",
    bolumler: [
      {
        baslik: "Hastanın gördükleri",
        metin: "Sayfanın temel bölümleri her branşta aynıdır:",
        maddeler: ["Ziyaret özeti ve sonuçlar", "İlaçlar ve takip planı", "Mesajlar: hasta size yazabilir", "Aşı Karnesi", "Online randevu (siz açtıysanız)"],
      },
      {
        baslik: "Branşınıza özel bölüm",
        metin:
          "Pediatride büyüme eğrisi, kadın hastalıkları ve doğumda Gebeliğim, dermatolojide Derim, kardiyolojide Kalbim gibi her branşın kendi bölümü yalnız o branşın hastasında açılır.",
      },
      {
        baslik: "Sizin markanızla",
        metin:
          "Sayfanın başlığı, bağlantı önizlemesi ve davet metni sizin adınızla gelir; dilerseniz logonuzu ve renginizi seçersiniz. Notya yalnız alt satırda küçük bir notla görünür.",
      },
      {
        baslik: "Mesaj ve bildirim",
        metin:
          "Hastanın mesajı uygulamada sağ üstteki bildirime düşer. WhatsApp hattınızı bağladıysanız ek bir bildirim de alabilirsiniz.",
      },
    ],
    sss: [
      {
        soru: "Hastanın uygulama indirmesi gerekiyor mu?",
        cevap: "Hayır. Sağlığım telefonda tarayıcıda açılır; hasta isterse ana ekranına ekler.",
      },
      {
        soru: "Hasta her şeyi görebiliyor mu?",
        cevap:
          "Hayır. Hastaya yalnız sizin paylaştığınız ve onayladığınız bilgiler gösterilir; iç notlarınız hastaya görünmez.",
      },
    ],
    ilgiliBranslar: ["pediatri", "kadin-hastaliklari-dogum", "dermatoloji", "kardiyoloji"],
    ilgiliRehber: ["hasta-bilgi-formu", "kvkk-hekim-hasta-verisi"],
  },
  // lib/doktor/konsultasyon*.ts, app/doktor-tools/konsultasyonlar.
  {
    slug: "konsultasyon",
    ad: "Konsültasyon",
    kisa: "Muayeneden çıkmadan istem; yanıt hastanın dosyasına işlenir.",
    baslik: "Konsültasyon: Telefon Trafiği Olmadan İstem | Notya",
    aciklama:
      "Notya ile konsültasyon: muayeneden çıkmadan istem açın, konsültan güvenli bağlantıdan yanıt bıraksın, yanıt hastanın dosyasına işlensin. Hesap gerekmez.",
    h1: "Konsültasyon, telefon trafiği olmadan",
    giris:
      "Muayeneden çıkmadan konsültasyon istemi açarsınız. Konsültan hekim kendisine gelen güvenli bağlantıdan yanıtını bırakır; yanıt hastanın dosyasına işlenir. Konsültanın Notya hesabı açması gerekmez.",
    bolumler: [
      { baslik: "Güvendiğiniz konsültanlar", metin: "Sık çalıştığınız meslektaşlarınız bir defterde durur; istemi birkaç dokunuşla açarsınız." },
      { baslik: "İstem taslağı hazır", metin: "Konsültasyon isteminin metni hastanın dosyasından taslak olarak hazırlanır; gönderilmeden önce siz düzenlersiniz." },
      { baslik: "Yanıt bekleyenler tek listede", metin: "Hangi istemin yanıt beklediğini, hangisinin geldiğini tek listede görürsünüz." },
    ],
    ilgiliBranslar: ["pediatri", "dermatoloji", "dahiliye", "kardiyoloji"],
    ilgiliRehber: ["muayene-notu-nasil-yazilir"],
  },
  // .cursor/skills/belge-otomatik-akis, core/belgeler/deid.ts, lib/gelenBelgeler.
  {
    slug: "belge-ekleme",
    ad: "Belge ekleme",
    kisa: "Tahlil, rapor ve görüntüler muayene notuna kendiliğinden işlenir.",
    baslik: "Belge Ekleme: Tahlil ve Raporlar Muayene Notunda | Notya",
    aciklama:
      "Hastanın getirdiği tahlil, rapor ve görüntüleri ekleyin: Notya kimlik alanlarını cihazda gizler, belgeyi değerlendirir ve muayene notuna işler.",
    h1: "Belge ekleme: tahlil ve raporlar muayene notuna işlenir",
    giris:
      "Muayeneden sonra hastanın getirdiği belgeleri eklersiniz: tahlil sonucu, dış rapor, görüntü ya da PDF. Notya her belgeyi değerlendirir ve muayene notuna işler; belge başına ayrı onay istemez.",
    bolumler: [
      {
        baslik: "Kimlik bilgisi cihazdan çıkmaz",
        metin:
          "Değerlendirmeye giden kopyada ad, T.C. kimlik numarası gibi kimlik alanları cihazınızda gizlenir. Gizleme yapılamazsa belge gönderilmez, Belgeler bölümünde sizin incelemenize kalır. Asıl belge dosyada saklanır.",
      },
      { baslik: "Birden çok belge, tek seferde", metin: "Birçok belgeyi aynı anda seçersiniz; hepsi değerlendirilip nota tek seferde işlenir." },
      { baslik: "Yanlış hasta uyarısı", metin: "Belgedeki ad hastanın adıyla uyuşmuyorsa sizi uyarır; akışı durdurmaz." },
      { baslik: "Gelen belgeler", metin: "Muayenehanenize gelen belgeler ilgili hastanın dosyasına bağlanır." },
    ],
    ilgiliBranslar: ["dahiliye", "kadin-hastaliklari-dogum", "dermatoloji", "pediatri"],
    ilgiliRehber: ["kvkk-hekim-hasta-verisi"],
  },
  // lib/randevu/v2 (merged #549), lib/intake/coreAlanlar.ts + bransSorulari.ts, lib/iletisim/bilgiFormuEposta.
  {
    slug: "randevu-ve-hasta-bilgi-formu",
    ad: "Randevu ve hasta bilgi formu",
    kisa: "Randevu takvimi, hatırlatmalar ve muayene öncesi hasta bilgi formu.",
    baslik: "Randevu Takvimi ve Hasta Bilgi Formu | Notya",
    aciklama:
      "Notya ile randevu takvimi, hatırlatmalar, online randevu talebi ve onayı; hastaya muayeneden önce branşınıza özel hasta bilgi formu, ayrı sekreter hesabı.",
    h1: "Randevu takvimi ve hasta bilgi formu",
    giris:
      "Ön büronuz da aynı sistemde: randevu takvimi, hatırlatmalar ve hasta mesajları tek yerde. Hasta muayeneden önce bilgi formunu telefonundan doldurur; cevaplar dosyasına geçer.",
    bolumler: [
      {
        baslik: "Randevu takvimi",
        metin:
          "Çalışma saatleriniz, randevu türleri ve süreleri, resmî tatiller ve izin günleriyle bir takvim. Aynı saate iki randevu verilmez.",
      },
      {
        baslik: "Online randevu, onayınızla",
        metin:
          "Açarsanız hasta Sağlığım sayfasından üç dokunuşla randevu talep eder; talep siz ya da sekreteriniz onaylayınca kesinleşir. Başka bir saat önerebilirsiniz.",
      },
      {
        baslik: "Hasta bilgi formu",
        metin:
          "Hastaya muayeneden önce bir bağlantı gider. Form her branşta ortak bir çekirdekle (kimlik, iletişim, sağlık geçmişi, ilaçlar, alerjiler, KVKK onayı) başlar ve branşınıza özel sorularla devam eder.",
      },
      {
        baslik: "Sekreter hesabı",
        metin: "Sekreteriniz kendi hesabıyla, ayrı yetkiyle çalışır ve yalnız görmesi gerekeni görür.",
      },
    ],
    ilgiliBranslar: ["pediatri", "kadin-hastaliklari-dogum", "dermatoloji", "aile-hekimligi"],
    ilgiliRehber: ["hasta-bilgi-formu", "pediatride-zaman-yonetimi"],
  },
  // components/elNotu/ElNotuYakala.tsx, lib/elNotu/sunucu.ts, app/api/doktor/el-notu/*.
  {
    slug: "el-notu",
    ad: "El yazısı not",
    kisa: "Kâğıda yazdığınız notun fotoğrafı okunur, dosyaya işlenir.",
    baslik: "El Yazısı Muayene Notunu Dosyaya Aktarma | Notya",
    aciklama:
      "Kâğıda yazmayı sürdürün: el yazısı muayene notunuzun fotoğrafını çekin, Notya okusun ve hastanın dosyasına işlesin. Kimlik alanları cihazınızda gizlenir.",
    h1: "El yazısı not: kâğıda yazın, Notya dosyaya aktarsın",
    giris:
      "Mikrofonla değil kalemle çalışan hekim için: kâğıda yazdığınız muayene notunun fotoğrafını çekersiniz ya da taranmış PDF'i yüklersiniz. Notya sayfaları okur ve metni hastanın dosyasına işler.",
    bolumler: [
      {
        baslik: "Çok sayfa, kamera veya PDF",
        metin: "Birden çok sayfayı arka arkaya çekebilir, dosya ya da tarayıcı PDF'i yükleyebilirsiniz. Bulanık sayfa için yeniden çekmeniz istenir.",
      },
      {
        baslik: "Kimlik alanları cihazda gizlenir",
        metin: "Sayfa cihazınızdan çıkmadan önce kimlik bölgeleri karartılır; okumaya yalnız maskelenmiş görüntü gider.",
      },
      {
        baslik: "İsterseniz sekreteriniz hazırlasın",
        metin:
          "El notlarınızı sekreterinizin hazırlamasını seçebilirsiniz. Hekim onayı açık kaldıkça taslak sizin onay kuyruğunuza düşer.",
      },
    ],
    ilgiliBranslar: ["pediatri", "dahiliye", "kulak-burun-bogaz"],
    ilgiliRehber: ["muayene-notu-nasil-yazilir"],
  },
  // app/kvkk/page.tsx, lib/vault/crypto.ts (AES-256-GCM), core/belgeler/deid.ts, lib/security/hasta-izolasyon, lib/doktor/personelYetki.ts.
  {
    slug: "kvkk-ve-guvenlik",
    ad: "KVKK ve güvenlik",
    kisa: "Şifreleme, hekim hesabına kilitli kayıtlar, kimliksizleştirme.",
    baslik: "KVKK ve Güvenlik: Hasta Verisi Nasıl Korunur | Notya",
    aciklama:
      "Notya'da hasta verisi: kimlik bilgileri ve belgeler şifrelenir, kayıtlar hekim hesabına kilitlidir, dış hizmetlere giden metinden kimlik önce çıkarılır.",
    h1: "KVKK ve güvenlik: hasta verisi nasıl korunur",
    giris:
      "Hasta verisi en hassas veridir. Notya'da her kayıt onu oluşturan hekimin hesabına kilitlidir; kimlik bilgileri ve belgeler şifreli saklanır. Altyapı sağlayıcıları ve aktarım koşulları KVKK aydınlatma metninde tek tek listelenir.",
    bolumler: [
      {
        baslik: "Şifreleme",
        metin: "Hasta kimlik bilgileri ve yüklenen belgeler AES-256-GCM ile şifrelenerek saklanır.",
      },
      {
        baslik: "Kayıtlar hekim hesabına kilitli",
        metin:
          "Bir hekimin hastası başka bir hekimin hesabından görülemez. Sekreter hesabı ayrı yetkiyle çalışır; e-reçete gibi yalnız hekime ait işlemlere erişemez.",
      },
      {
        baslik: "Kimliksizleştirme",
        metin:
          "Metin işleme için yurt dışındaki hizmet sağlayıcılara giden içerikten ad-soyad, T.C. kimlik numarası, telefon ve e-posta önceden çıkarılır; metinde T.C. kimlik numarası tespit edilirse istek hiç gönderilmez. Belge ve fotoğraflarda kimlik alanları cihazınızda gizlenir.",
      },
      {
        baslik: "Saklama ve imha",
        metin:
          "Hasta kayıtları sağlık mevzuatındaki süre boyunca saklanır; süre dolan veriler silinir, yok edilir veya anonim hâle getirilir.",
      },
      {
        baslik: "Veri sorumlusu kim?",
        metin:
          "Hastanızın verisinin sorumlusu sizsiniz; Notya veri işleyen olarak çalışır. Hastadan açık rızanın alınması hekimin sorumluluğundadır; hasta bilgi formunda KVKK onayı alanı bulunur.",
      },
    ],
    sss: [
      {
        soru: "Hasta verileri nerede tutuluyor?",
        cevap:
          "Hizmetin bazı işlemleri yurt dışında yerleşik altyapı sağlayıcılarında, KVKK madde 9'a uygun standart sözleşmelerle yürütülür. Sağlayıcıların listesi KVKK aydınlatma metnindedir.",
      },
      {
        soru: "Hasta verileri model eğitiminde kullanılıyor mu?",
        cevap:
          "Hayır. Metin işleme sağlayıcılarıyla verilerin model eğitiminde kullanılmamasını öngören sözleşmeler yapılır; bu sağlayıcılara yalnız kimliksizleştirilmiş klinik metin gider.",
      },
    ],
    ilgiliBranslar: ["pediatri", "psikiyatri", "klinik-psikoloji"],
    ilgiliRehber: ["kvkk-hekim-hasta-verisi", "hasta-bilgi-formu"],
  },
];

export function ozellikSayfasi(slug: string): OzellikSayfasi | undefined {
  return OZELLIK_SAYFALARI.find((o) => o.slug === slug);
}

export const OZELLIKLER_HUB = {
  yol: "/ozellikler",
  baslik: "Özellikler: Muayene Notundan Hasta Portalına | Notya",
  aciklama:
    "Notya'nın özellikleri: muayene notu, aşı takibi, büyüme eğrileri, reçete ve MBYS'ye kopyalama, hasta portalı, konsültasyon, belge ekleme, randevu ve KVKK.",
  h1: "Muayeneden takibe, muayenehanenin bütün işi",
} as const;
