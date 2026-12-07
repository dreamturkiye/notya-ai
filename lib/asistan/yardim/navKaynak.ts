/**
 * NOTYA-YARDIM-01 — sol menü hedefleri ve temel akışlar (nasıl yapılır) için KÜRATE kaynak.
 * Bu dosya uydurulmaz: her `rota` gerçek bir app/** sayfasına işaret eder ve kapsam testi
 * (lib/asistan/yardim/kapsam.test.ts) bunu rota ağacına karşı doğrular — rota yeniden adlandırılır
 * ya da silinirse build kırılır. Araçlar OTOMATİK gelir (doktorAraclari kataloğu); burada yalnız
 * menü hedefleri + Araçlar'ın altında olmayan temel akışlar vardır. Adımlar UYGULAMA_REHBERI ile
 * (lib/asistan/uygulamaRehberi.ts) tutarlıdır.
 */
import type { YardimMeslek, YardimTur } from './tipler'

export interface NavTohumu {
  tur: Extract<YardimTur, 'nav' | 'akis'>
  anahtar: string
  baslik: string
  rota: string
  menuYolu: string
  nasil: string[]
  ozet: string
  anahtarlar: string[]
}

/** DOKTOR — sol menü hedefleri (DoktorChrome navItems ile aynı rotalar). */
export const DOKTOR_NAV: NavTohumu[] = [
  {
    tur: 'nav', anahtar: 'asistan', baslik: 'Asistana sor (Ayşe)', rota: '/asistan',
    menuYolu: 'Sol menü → Asistan',
    nasil: [
      'Sol menüden Asistan’a dokunun.',
      'Mikrofona dokunup konuşun ya da alttan yazılı sohbeti kullanın.',
      'Üstteki şeritten başka bir uzmana geçebilir, soldaki Branş seçimiyle listeyi daraltabilirsiniz.',
    ],
    ozet: 'Ayşe ile sesli veya yazılı çalışma ekranı — hasta sorar, muayene anlatır, uygulamayı sorarsınız.',
    anahtarlar: ['asistan', 'ayşe', 'ayse', 'sesli', 'konuş', 'mikrofon', 'sohbet', 'yazılı'],
  },
  {
    tur: 'nav', anahtar: 'anasayfa', baslik: 'Ana Sayfa', rota: '/dashboard/doktor',
    menuYolu: 'Sol menü → Ana Sayfa',
    nasil: [
      'Sol menüden Ana Sayfa’ya dokunun.',
      'Bugünkü randevuları, onay bekleyen notları ve hatırlatmaları bir bakışta görürsünüz.',
    ],
    ozet: 'Güne bakış: bugünkü randevular, onay bekleyen notlar, hatırlatmalar.',
    anahtarlar: ['ana sayfa', 'anasayfa', 'gün', 'bugün', 'özet', 'dashboard', 'hatırlatma'],
  },
  {
    tur: 'nav', anahtar: 'randevular', baslik: 'Randevular', rota: '/dashboard/doktor/randevular',
    menuYolu: 'Sol menü → Randevular',
    nasil: [
      'Sol menüden Randevular’a dokunun.',
      'Takvimde günü seçin; randevu oluşturmak, düzenlemek veya iptal etmek için ilgili saate dokunun.',
    ],
    ozet: 'Randevu takvimi — oluşturma, düzenleme, hatırlatma.',
    anahtarlar: ['randevu', 'takvim', 'appointment', 'saat', 'gün'],
  },
  {
    tur: 'nav', anahtar: 'hastalar', baslik: 'Hastalar', rota: '/dashboard/doktor/hastalar',
    menuYolu: 'Sol menü → Hastalar',
    nasil: [
      'Sol menüden Hastalar’a dokunun.',
      'Listeden hastayı seçin; dosyada kimlik, Hasta Bilgi Formu, alerjiler, kronik hastalıklar, Kullandığı İlaçlar, aşı karnesi, ölçümler, geçmiş muayeneler ve belgeler bulunur.',
    ],
    ozet: 'Hasta listesi ve hasta dosyası.',
    anahtarlar: ['hasta', 'hastalar', 'dosya', 'liste', 'kimlik', 'alerji', 'arşiv'],
  },
  {
    tur: 'nav', anahtar: 'mesajlar', baslik: 'Mesajlar', rota: '/dashboard/doktor/mesajlar',
    menuYolu: 'Sol menü → Mesajlar',
    nasil: [
      'Sol menüden Mesajlar’a dokunun.',
      'Hastaya e-posta veya WhatsApp gönderin; gönderim sizin kendi hesabınızdan yapılır.',
      'Otomatik gönderim yalnız sizin onayınızla çıkar.',
    ],
    ozet: 'Hastayla e-posta / WhatsApp yazışması, doktorun kendi hesabından.',
    anahtarlar: ['mesaj', 'e-posta', 'eposta', 'email', 'whatsapp', 'gönder', 'yazış'],
  },
  {
    tur: 'nav', anahtar: 'gelen-belgeler', baslik: 'Gelen Belgeler', rota: '/dashboard/doktor/gelen-belgeler',
    menuYolu: 'Sol menü → Gelen Belgeler',
    nasil: [
      'Sol menüden Gelen Belgeler’e dokunun.',
      'Hastalardan gelen belgeleri görün; her belgeyi doğru hastanın dosyasına dosyalayın.',
      'Kenar çubuğundaki rozet bekleyen belge sayısını gösterir.',
    ],
    ozet: 'Hastalardan gelen belgelerin kutusu.',
    anahtarlar: ['gelen belge', 'belge', 'kutu', 'inbox', 'dosyala', 'rozet'],
  },
  {
    tur: 'nav', anahtar: 'el-notlari', baslik: 'El Notları', rota: '/dashboard/doktor/el-notlari',
    menuYolu: 'Sol menü → El Notları',
    nasil: [
      'Sol menüden El Notları’na dokunun.',
      'El yazısı sayfanızın fotoğrafını ekleyin; Notya onu düzenli bir muayene notu taslağına çevirir.',
      'Taslağı gözden geçirip onaylayın.',
    ],
    ozet: 'El yazısı sayfaları → muayene notu taslağı (kâğıt-kalem çalışma alanı).',
    anahtarlar: ['el notu', 'el notları', 'el yazısı', 'kağıt', 'fotoğraf', 'yazı'],
  },
  {
    tur: 'nav', anahtar: 'raporlar', baslik: 'Raporlar', rota: '/dashboard/doktor/raporlar',
    menuYolu: 'Sol menü → Raporlar',
    nasil: [
      'Sol menüden Raporlar’a dokunun.',
      'Muayene sayısı, süre, yakınma ve tanı özetlerini görürsünüz.',
    ],
    ozet: 'Pratiğinizin özet raporları.',
    anahtarlar: ['rapor', 'raporlar', 'istatistik', 'özet', 'sayı', 'süre'],
  },
  {
    tur: 'nav', anahtar: 'enabiz-nav', baslik: 'e-Nabız', rota: '/doktor-tools/enabiz',
    menuYolu: 'Sol menü → e-Nabız',
    nasil: [
      'Sol menüden e-Nabız’a dokunun.',
      'e-Nabız / MBYS’ye girişi siz yaparsınız; Notya alanları kopyalamaya hazırlar.',
    ],
    ozet: 'e-Nabız / MBYS giriş yardımcısı — alanları kopyalamaya hazırlar.',
    anahtarlar: ['e-nabız', 'enabiz', 'mbys', 'kopyala', 'devlet'],
  },
  {
    tur: 'nav', anahtar: 'araclar-nav', baslik: 'Araçlar', rota: '/doktor-tools',
    menuYolu: 'Sol menü → Araçlar',
    nasil: [
      'Sol menüden Araçlar’a dokunun.',
      'Branşınıza göre doz hesaplama, epikriz, SGK raporu, e-Reçete, konsültasyon gibi araçlar burada toplanır.',
    ],
    ozet: 'Branşınızın tüm araçlarının toplandığı sayfa.',
    anahtarlar: ['araç', 'araçlar', 'tool', 'araç menüsü'],
  },
  {
    tur: 'nav', anahtar: 'kaynaklar', baslik: 'Kaynak kütüphanesi', rota: '/dashboard/doktor/kaynaklar',
    menuYolu: 'Sol menü → Kaynak kütüphanesi',
    nasil: [
      'Sol menüden Kaynak kütüphanesi’ne dokunun.',
      'Branşınızın resmi Türk protokol ve kılavuzlarını, baskı/yıl ve resmi bağlantılarıyla görürsünüz.',
    ],
    ozet: 'Branşa göre resmi Türk protokol / kılavuz kütüphanesi.',
    anahtarlar: ['kaynak', 'kütüphane', 'protokol', 'kılavuz', 'rehber', 'referans'],
  },
  {
    tur: 'nav', anahtar: 'ayarlar', baslik: 'Ayarlar', rota: '/dashboard/doktor/ayarlar',
    menuYolu: 'Sol menü → Ayarlar',
    nasil: [
      'Sol menüden Ayarlar’a dokunun.',
      'Hesap, iletişim (e-posta/WhatsApp), bildirimler, ses profili, personel ve görünüm tercihlerini buradan yönetirsiniz.',
    ],
    ozet: 'Hesap, iletişim, bildirim, ses profili ve görünüm tercihleri.',
    anahtarlar: ['ayar', 'ayarlar', 'hesap', 'tercih', 'bildirim', 'ses profili', 'personel', 'iletişim ayarı'],
  },
]

/** DOKTOR — temel akışlar (nasıl yapılır). Araçlar'ın altında DEĞİL; birden çok ekrana yayılır. */
export const DOKTOR_AKIS: NavTohumu[] = [
  {
    tur: 'akis', anahtar: 'muayene', baslik: 'Muayene başlatma', rota: '/dashboard/doktor/hastalar',
    menuYolu: 'Hastalar → hasta seç → Asistana sor',
    nasil: [
      'Hastalar’dan hastayı seçin (ya da Asistana sor’da adını söyleyin — Ayşe dosyayı açar).',
      'Muayeneyi Ayşe’ye anlatın veya yazın; Ayşe düzenli bir not taslağı hazırlar.',
      'Taslağı İnceleme ekranında gözden geçirip ONAYLAYIN.',
      'Onay anında otomatikler çalışır: ilaçlar Kullandığı İlaçlar’a aktarılır, kesilen ilaçlar Geri al seçeneğiyle sonlandırılır, aşı kartları işlenir. Onaylanmadan hiçbir şey dosyaya yazılmaz.',
    ],
    ozet: 'Hasta seç → anlat → Ayşe taslak hazırlar → doktor onaylar.',
    anahtarlar: ['muayene', 'başlat', 'yeni muayene', 'muayeneye başla', 'vizit', 'soap'],
  },
  {
    tur: 'akis', anahtar: 'not-onay', baslik: 'Not onaylama', rota: '/dashboard/doktor/inceleme',
    menuYolu: 'Sol menü → İnceleme (veya Toplu onay)',
    nasil: [
      'İnceleme ekranını açın; onay bekleyen not taslaklarını görürsünüz.',
      'Taslağı okuyun, gerekirse düzenleyin ve Onayla’ya dokunun.',
      'Birden çok notu birlikte onaylamak için Toplu onay ekranını kullanın.',
      'Onaydan önce taslak dosyaya yazılmaz; “Kaydedildi” demem için sistemin bunu bildirmesi gerekir.',
    ],
    ozet: 'Taslak notu İnceleme’de okuyup onaylarsınız; onaysız dosyaya yazılmaz.',
    anahtarlar: ['onay', 'onayla', 'inceleme', 'toplu onay', 'kaydet', 'not onayı'],
  },
  {
    tur: 'akis', anahtar: 'hasta-ekle', baslik: 'Yeni hasta ekleme', rota: '/dashboard/doktor/hasta-ekle',
    menuYolu: 'Hastalar → Hasta ekle',
    nasil: [
      'Hastalar’ı açın ve Hasta ekle’ye dokunun.',
      'Kimlik ve iletişim bilgilerini girin; cep telefonu istenirse WhatsApp onay kutusunu işaretleyebilirsiniz.',
      'Kaydedin — hasta artık listenizde ve dosyası açıktır.',
    ],
    ozet: 'Hastalar → Hasta ekle → kimlik/iletişim → kaydet.',
    anahtarlar: ['hasta ekle', 'yeni hasta', 'kayıt', 'hasta kaydı', 'ekleme'],
  },
  {
    tur: 'akis', anahtar: 'randevu-olustur', baslik: 'Randevu oluşturma', rota: '/dashboard/doktor/randevular',
    menuYolu: 'Randevular → Yeni randevu',
    nasil: [
      'Randevular’ı açın.',
      'Günü ve saati seçip Yeni randevu’ya dokunun; hastayı ve saati girin.',
      'WhatsApp açıksa randevu ve hatırlatma mesajı hastaya gönderilebilir.',
    ],
    ozet: 'Randevular → gün/saat seç → Yeni randevu.',
    anahtarlar: ['randevu oluştur', 'randevu ver', 'yeni randevu', 'randevu ekle', 'appointment'],
  },
  {
    tur: 'akis', anahtar: 'hasta-portali', baslik: 'Hasta portalını (Sağlığım) hastaya verme', rota: '/doktor-tools/hasta-portali',
    menuYolu: 'Araçlar → Hasta Portalı',
    nasil: [
      'Araçlar → Hasta Portalı’nı açın.',
      'Hastayı seçin; sistem güvenli bir bağlantı ve PIN üretir.',
      'Bağlantı + PIN’i hastaya iletin (mesajdan gönderebilirsiniz) — hasta Sağlığım sayfasına oradan girer.',
    ],
    ozet: 'Araçlar → Hasta Portalı → bağlantı + PIN’i hastaya verin.',
    anahtarlar: ['portal', 'hasta portalı', 'sağlığım', 'pin', 'link', 'bağlantı', 'hastaya ver'],
  },
  {
    tur: 'akis', anahtar: 'recete', baslik: 'e-Reçete yazma', rota: '/doktor-tools/erecete',
    menuYolu: 'Araçlar → e-Reçete Asistanı',
    nasil: [
      'Araçlar → e-Reçete Asistanı’nı açın (ya da muayene sonunda reçete adımını kullanın).',
      'İlaçları ekleyin; etkileşim ve SGK uyarılarını gözden geçirin.',
      'e-Reçete’yi tamamlayın — son onay sizde.',
    ],
    ozet: 'Araçlar → e-Reçete Asistanı → ilaçları ekle → tamamla.',
    anahtarlar: ['reçete', 'e-reçete', 'erecete', 'ilaç yaz', 'reçete yaz'],
  },
]

/**
 * MALİ MÜŞAVİRLİK — sol menü hedefleri (MaliChrome navItems ile BİREBİR aynı rotalar) + Ayarlar
 * hub'ının tüm alt sayfaları. Her `rota` gerçek bir app/** sayfasına işaret eder (kapsam-mali testi
 * bunu MaliChrome navItems'a ve app rota ağacına karşı doğrular). Mali Türkiye'ye özeldir
 * (docs/ULKE-TASIMA-KUYRUGU.md) — ülke sürümlerine taşınmaz.
 */
export const MALI_NAV: NavTohumu[] = [
  {
    tur: 'nav', anahtar: 'mali-asistan', baslik: 'Uzman Derya (Sesli Asistan)', rota: '/asistan/mali',
    menuYolu: 'Sol menü → Uzman Derya’ya sor',
    nasil: [
      'Sol menüden Uzman Derya’ya sor’a dokunun.',
      'Mikrofona dokunup konuşun; Derya beyan takvimi, mevzuat ve mükellef soruları için sesli yanıt verir.',
      'Bir işlemi onay kartıyla yaptırmak isterseniz Derya ile yazış ekranını kullanın (sesli yüzeyde kart gösterilmez).',
    ],
    ozet: 'Uzman Derya ile sesli çalışma ekranı.',
    anahtarlar: ['derya', 'asistan', 'sesli', 'mikrofon', 'danış', 'konuş'],
  },
  {
    tur: 'nav', anahtar: 'mali-sohbet', baslik: 'Derya ile yazış', rota: '/dashboard/mali/sohbet',
    menuYolu: 'Sol menü → Derya ile yazış',
    nasil: [
      'Sol menüden Derya ile yazış’a dokunun.',
      'Üstten aktif mükellefi seçin; sonra bir iş isteyin ya da soru sorun.',
      'Derya bir iş önerdiğinde onay kartını hazırlar — siz Kaydet’e dokununca kaydedilir (beyan gönderimi her zaman sizde kalır).',
    ],
    ozet: 'Derya ile yazılı, işlem kartlı sohbet ekranı.',
    anahtarlar: ['yazış', 'yazılı', 'sohbet', 'derya ile yazış', 'onay kartı', 'işlem'],
  },
  {
    tur: 'nav', anahtar: 'mali-anasayfa', baslik: 'Ana Sayfa', rota: '/dashboard/mali',
    menuYolu: 'Sol menü → Ana Sayfa',
    nasil: [
      'Sol menüden Ana Sayfa’ya dokunun.',
      'Yaklaşan beyan tarihlerini, bekleyen görevleri ve bir bakışta büro özetini görürsünüz.',
    ],
    ozet: 'Büroya bakış: yaklaşan beyanlar, görevler, özet.',
    anahtarlar: ['ana sayfa', 'anasayfa', 'özet', 'gösterge', 'dashboard', 'bugün'],
  },
  {
    tur: 'nav', anahtar: 'mali-musteriler', baslik: 'Müşteriler', rota: '/dashboard/mali/musteriler',
    menuYolu: 'Sol menü → Müşteriler',
    nasil: [
      'Sol menüden Müşteriler’e dokunun.',
      'Listeden bir müşteriyi (mükellefi) seçince dosyası açılır: kimlik/vergi bilgileri, belgeler, beyan geçmişi ve görevler.',
      'Yeni müşteri için Müşteri ekle’yi kullanın.',
    ],
    ozet: 'Müşteri (mükellef) listesi ve müşteri dosyaları.',
    anahtarlar: ['müşteri', 'müşteriler', 'mükellef', 'liste', 'dosya', 'müşteri dosyası'],
  },
  {
    tur: 'nav', anahtar: 'mali-musteri-ekle', baslik: 'Müşteri ekle', rota: '/dashboard/mali/musteri-ekle',
    menuYolu: 'Sol menü → Müşteri ekle',
    nasil: [
      'Sol menüden Müşteri ekle’ye dokunun.',
      'Unvan, vergi no, şirket türü ve iletişim bilgilerini girin.',
      'Kaydedin — mükellef artık listenizde ve dosyası açıktır.',
    ],
    ozet: 'Yeni müşteri (mükellef) kaydı açma.',
    anahtarlar: ['müşteri ekle', 'yeni müşteri', 'mükellef ekle', 'kayıt', 'vergi no'],
  },
  {
    tur: 'nav', anahtar: 'mali-gorusme', baslik: 'Görüşme', rota: '/session/mali',
    menuYolu: 'Sol menü → Görüşme',
    nasil: [
      'Sol menüden Görüşme’ye dokunun.',
      'Mükellef görüşmesi/çalışma oturumunu burada yürütürsünüz; Derya anlattıklarınızı düzenli bir çıktıya çevirir.',
    ],
    ozet: 'Mükellef görüşme / çalışma oturumu alanı.',
    anahtarlar: ['görüşme', 'oturum', 'session', 'çalışma'],
  },
  {
    tur: 'nav', anahtar: 'mali-belge', baslik: 'Belge Yükle', rota: '/dashboard/mali/ingestion',
    menuYolu: 'Sol menü → Belge Yükle',
    nasil: [
      'Sol menüden Belge Yükle’ye dokunun.',
      'Müşteri fiş, fatura, Z raporu veya banka ekstresini yükleyin.',
      'Sistem belgeyi okur ve İnceleme kuyruğuna taslak olarak hazırlar.',
    ],
    ozet: 'Müşteri belgelerini (fiş/fatura/ekstre) yükleme.',
    anahtarlar: ['belge', 'yükle', 'fiş', 'fatura', 'ekstre', 'ingestion', 'belge yükle'],
  },
  {
    tur: 'nav', anahtar: 'mali-takvim', baslik: 'Takvim', rota: '/dashboard/mali/takvim',
    menuYolu: 'Sol menü → Takvim',
    nasil: [
      'Sol menüden Takvim’e dokunun.',
      'Tüm mükellefler için yaklaşan beyan ve bildirim tarihlerini takvim panosunda görürsünüz.',
    ],
    ozet: 'Büro takvim panosu — yaklaşan beyan ve görev tarihleri.',
    anahtarlar: ['takvim', 'beyan takvimi', 'tarih', 'pano', 'son gün'],
  },
  {
    tur: 'nav', anahtar: 'mali-gorevler', baslik: 'Görevler', rota: '/dashboard/mali/gorevler',
    menuYolu: 'Sol menü → Görevler',
    nasil: [
      'Sol menüden Görevler’e dokunun.',
      'Açık, biten ve mükellefe bağlı görevleri listeler; yeni görev ekleyebilir, durumlarını güncelleyebilirsiniz.',
    ],
    ozet: 'Büro görev listesi (mükellef bazlı iş takibi).',
    anahtarlar: ['görev', 'görevler', 'iş', 'yapılacak', 'takip'],
  },
  {
    tur: 'nav', anahtar: 'mali-hatirlatma', baslik: 'Hatırlatma', rota: '/dashboard/mali/hatirlatma',
    menuYolu: 'Sol menü → Hatırlatma',
    nasil: [
      'Sol menüden Hatırlatma’ya dokunun.',
      'Beyan son günü, ödeme veya mükellef işi için hatırlatma kurun; zamanı gelince uyarılırsınız.',
    ],
    ozet: 'Beyan/iş hatırlatmalarını kurma ve görme.',
    anahtarlar: ['hatırlatma', 'hatırlat', 'uyarı', 'son gün', 'anımsat'],
  },
  {
    tur: 'nav', anahtar: 'mali-rapor', baslik: 'Rapor', rota: '/dashboard/mali/aylik-rapor',
    menuYolu: 'Sol menü → Rapor',
    nasil: [
      'Sol menüden Rapor’a dokunun.',
      'Aylık büro özetini, mükellef hareketlerini ve beyan durumlarını görürsünüz.',
    ],
    ozet: 'Aylık mali/büro özet raporları.',
    anahtarlar: ['rapor', 'aylık rapor', 'özet', 'rapor al'],
  },
  {
    tur: 'nav', anahtar: 'mali-araclar', baslik: 'Araçlar', rota: '/mali-tools',
    menuYolu: 'Sol menü → Araçlar',
    nasil: [
      'Sol menüden Araçlar’a dokunun.',
      'Beyan takvimi, KDV/e-Beyan, bordro, MASAK, enflasyon muhasebesi, vergi cezası ve müşteri portalı gibi araçlar burada toplanır.',
    ],
    ozet: 'Mali müşavirlik araçlarının toplandığı sayfa.',
    anahtarlar: ['araç', 'araçlar', 'tool', 'araç menüsü'],
  },
  {
    tur: 'nav', anahtar: 'mali-arsiv', baslik: 'Arşiv', rota: '/dashboard/mali/belgeler',
    menuYolu: 'Sol menü → Arşiv',
    nasil: [
      'Sol menüden Arşiv’e dokunun.',
      'Yüklenmiş ve işlenmiş tüm belgeleri (Belge Arşivi) mükellefe ve tarihe göre arayıp görüntülersiniz.',
    ],
    ozet: 'İşlenmiş belgelerin arşivi (Belge Arşivi).',
    anahtarlar: ['arşiv', 'belge arşivi', 'belgeler', 'geçmiş belge'],
  },
  {
    tur: 'nav', anahtar: 'mali-inceleme', baslik: 'İnceleme', rota: '/dashboard/mali/review',
    menuYolu: 'Sol menü → İnceleme',
    nasil: [
      'Sol menüden İnceleme’ye dokunun.',
      'Yüklenen belgelerden çıkan taslakları (İnceleme Kuyruğu) okuyup onaylar ya da düzeltirsiniz; onaysız kayda geçmez.',
    ],
    ozet: 'Belge taslaklarının onay kuyruğu (İnceleme Kuyruğu).',
    anahtarlar: ['inceleme', 'inceleme kuyruğu', 'onay', 'taslak', 'kontrol'],
  },
  {
    tur: 'nav', anahtar: 'mali-mutabakat', baslik: 'Mutabakat', rota: '/dashboard/mali/mutabakat',
    menuYolu: 'Sol menü → Mutabakat',
    nasil: [
      'Sol menüden Mutabakat’a dokunun.',
      'Banka/POS ekstresi satırlarını Z raporu, fatura ve fişlerle eşleştirir; farkları görürsünüz.',
    ],
    ozet: 'Banka/POS mutabakatı — ekstre ile belge eşleştirme.',
    anahtarlar: ['mutabakat', 'banka', 'ekstre', 'eşleştir', 'pos'],
  },
  {
    tur: 'nav', anahtar: 'mali-sihirli-uclu', baslik: 'Sihirli Üçlü', rota: '/dashboard/mali/sihirli-uclu',
    menuYolu: 'Sol menü → Araçlar → Z Raporu & Fiş',
    nasil: [
      'Z Raporu, gider fişi ve banka ekstresini yükleyin.',
      'Sistem dip-toplamı doğrular ve otomatik fiş/yevmiye taslağı ile banka eşleştirmesi hazırlar.',
      'Taslakları İnceleme’de onaylarsınız.',
    ],
    ozet: 'Z Raporu · Fiş · Banka — tek akışta işleme.',
    anahtarlar: ['sihirli üçlü', 'z raporu', 'fiş', 'banka', 'yevmiye'],
  },
  {
    tur: 'nav', anahtar: 'mali-ayarlar', baslik: 'Ayarlar', rota: '/dashboard/mali/ayarlar',
    menuYolu: 'Sol menü → Ayarlar',
    nasil: [
      'Sol menüden Ayarlar’a dokunun.',
      'Hesap, Derya asistanı, bildirimler, iletişim, bağlantılar/kimlik kasası, ekip, plan ve KVKK ayarlarını buradan açarsınız.',
    ],
    ozet: 'Kurulum/idare kapısı: hesap, asistan, bildirim, iletişim, ekip, plan, KVKK.',
    anahtarlar: ['ayar', 'ayarlar', 'kurulum', 'tercih'],
  },
  {
    tur: 'nav', anahtar: 'mali-ayarlar-hesap', baslik: 'Hesabım', rota: '/dashboard/mali/ayarlar/hesap',
    menuYolu: 'Sol menü → Ayarlar → Hesabım',
    nasil: ['Ayarlar’ı açın, Hesabım’a gidin.', 'Ad, unvan, oda bilgisi ve profil fotoğrafınızı düzenlersiniz.'],
    ozet: 'Müşavir hesap ve profil bilgileri.',
    anahtarlar: ['hesap', 'hesabım', 'profil', 'ad', 'unvan'],
  },
  {
    tur: 'nav', anahtar: 'mali-ayarlar-profil', baslik: 'Profil', rota: '/dashboard/mali/ayarlar/profil',
    menuYolu: 'Sol menü → Ayarlar → Profil',
    nasil: ['Ayarlar’ı açın, Profil’e gidin.', 'Büro/müşavir profil detaylarını düzenlersiniz.'],
    ozet: 'Büro/müşavir profil detayları.',
    anahtarlar: ['profil', 'büro bilgisi', 'müşavir profili'],
  },
  {
    tur: 'nav', anahtar: 'mali-ayarlar-asistan', baslik: 'Derya ayarları', rota: '/dashboard/mali/ayarlar/asistan',
    menuYolu: 'Sol menü → Ayarlar → Derya',
    nasil: ['Ayarlar’ı açın, Derya’ya gidin.', 'Asistan tercihlerini (hitap, çalışma biçimi) ayarlarsınız.'],
    ozet: 'Uzman Derya asistan tercihleri.',
    anahtarlar: ['derya ayarı', 'asistan ayarı', 'hitap', 'tercih'],
  },
  {
    tur: 'nav', anahtar: 'mali-ayarlar-ogrenme', baslik: 'Derya öğrenme & hafıza', rota: '/dashboard/mali/ayarlar/ogrenme',
    menuYolu: 'Sol menü → Ayarlar → Derya öğrenme & hafıza',
    nasil: ['Ayarlar’ı açın, Derya öğrenme & hafıza’ya gidin.', 'Derya’nın sizden öğrendiklerini görür ve yönetirsiniz.'],
    ozet: 'Derya’nın öğrenme/hafıza kayıtları.',
    anahtarlar: ['öğrenme', 'hafıza', 'derya hafıza', 'öğrendikleri'],
  },
  {
    tur: 'nav', anahtar: 'mali-ayarlar-bildirimler', baslik: 'Bildirimler', rota: '/dashboard/mali/ayarlar/bildirimler',
    menuYolu: 'Sol menü → Ayarlar → Bildirimler',
    nasil: ['Ayarlar’ı açın, Bildirimler’e gidin.', 'Hangi hatırlatma ve uyarıların size geleceğini seçersiniz.'],
    ozet: 'Bildirim/hatırlatma tercihleri.',
    anahtarlar: ['bildirim', 'bildirimler', 'uyarı tercihi'],
  },
  {
    tur: 'nav', anahtar: 'mali-ayarlar-iletisim', baslik: 'İletişim', rota: '/dashboard/mali/ayarlar/iletisim',
    menuYolu: 'Sol menü → Ayarlar → İletişim',
    nasil: ['Ayarlar’ı açın, İletişim’e gidin.', 'Müşterilere gidecek e-posta/WhatsApp gönderim ayarlarını yönetirsiniz.'],
    ozet: 'Müşteri iletişimi (e-posta/WhatsApp) ayarları.',
    anahtarlar: ['iletişim', 'e-posta', 'whatsapp', 'gönderim'],
  },
  {
    tur: 'nav', anahtar: 'mali-ayarlar-baglantilar', baslik: 'Bağlantılar (Kimlik Kasası)', rota: '/dashboard/mali/ayarlar/baglantilar',
    menuYolu: 'Sol menü → Ayarlar → Bağlantılar',
    nasil: [
      'Ayarlar’ı açın, Bağlantılar’a gidin.',
      'GİB, e-Devlet, SGK gibi dış servis bağlantılarını ve kimlik/erişim bilgilerini (Kimlik Kasası) güvenle saklarsınız.',
    ],
    ozet: 'Dış servis bağlantıları ve Kimlik Kasası.',
    anahtarlar: ['bağlantı', 'bağlantılar', 'kimlik kasası', 'entegrasyon', 'gib', 'e-devlet'],
  },
  {
    tur: 'nav', anahtar: 'mali-ayarlar-ekip', baslik: 'Ekip (Büro kullanıcıları)', rota: '/dashboard/mali/ayarlar/ekip',
    menuYolu: 'Sol menü → Ayarlar → Ekip',
    nasil: ['Ayarlar’ı açın, Ekip’e gidin.', 'Büro kullanıcılarını ve rollerini yönetir, yeni kullanıcı eklersiniz.'],
    ozet: 'Büro kullanıcıları ve roller.',
    anahtarlar: ['ekip', 'kullanıcı', 'rol', 'büro kullanıcısı', 'personel'],
  },
  {
    tur: 'nav', anahtar: 'mali-ayarlar-davet', baslik: 'Davet', rota: '/dashboard/mali/ayarlar/davet',
    menuYolu: 'Sol menü → Ayarlar → Davet',
    nasil: ['Ayarlar’ı açın, Davet’e gidin.', 'Büroya yeni bir kullanıcıyı davet bağlantısıyla çağırırsınız.'],
    ozet: 'Büroya kullanıcı daveti.',
    anahtarlar: ['davet', 'davet et', 'kullanıcı davet'],
  },
  {
    tur: 'nav', anahtar: 'mali-ayarlar-plan', baslik: 'Plan', rota: '/dashboard/mali/ayarlar/plan',
    menuYolu: 'Sol menü → Ayarlar → Plan',
    nasil: ['Ayarlar’ı açın, Plan’a gidin.', 'Aboneliğinizi ve plan detaylarını görürsünüz.'],
    ozet: 'Abonelik/plan bilgisi.',
    anahtarlar: ['plan', 'abonelik', 'paket'],
  },
  {
    tur: 'nav', anahtar: 'mali-ayarlar-veri-kvkk', baslik: 'Veri & KVKK', rota: '/dashboard/mali/ayarlar/veri-kvkk',
    menuYolu: 'Sol menü → Ayarlar → Veri & KVKK',
    nasil: ['Ayarlar’ı açın, Veri & KVKK’ya gidin.', 'KVKK/veri tercihlerini ve veri işleme ayarlarını yönetirsiniz.'],
    ozet: 'Veri ve KVKK ayarları.',
    anahtarlar: ['kvkk', 'veri', 'gizlilik', 'veri işleme'],
  },
  {
    tur: 'nav', anahtar: 'mali-ayarlar-disa-aktar', baslik: 'Dışa Aktar', rota: '/dashboard/mali/ayarlar/disa-aktar',
    menuYolu: 'Sol menü → Ayarlar → Dışa Aktar',
    nasil: ['Ayarlar’ı açın, Dışa Aktar’a gidin.', 'Büro/mükellef verilerini dışa aktarırsınız.'],
    ozet: 'Veri dışa aktarma.',
    anahtarlar: ['dışa aktar', 'export', 'veri aktar', 'indir'],
  },
]

/** MALİ MÜŞAVİRLİK — temel akışlar (nasıl yapılır). Araçlar/menü hedefinden farklı: birden çok ekrana yayılır. */
export const MALI_AKIS: NavTohumu[] = [
  {
    tur: 'akis', anahtar: 'musteri-ekle', baslik: 'Yeni müşteri (mükellef) ekleme', rota: '/dashboard/mali/musteri-ekle',
    menuYolu: 'Sol menü → Müşteri ekle',
    nasil: [
      'Sol menüden Müşteri ekle’ye dokunun.',
      'Unvan, vergi no, şirket türü ve iletişim bilgilerini girin.',
      'Kaydedin — ya da Derya ile yazış’ta “yeni mükellef ekle…” deyin, Derya onay kartını hazırlasın.',
    ],
    ozet: 'Müşteri ekle ekranından ya da Derya’ya söyleyerek yeni mükellef açma.',
    anahtarlar: ['müşteri ekle', 'mükellef ekle', 'yeni müşteri', 'yeni mükellef', 'müşteri kaydı', 'mükellef aç'],
  },
  {
    tur: 'akis', anahtar: 'musteri-dosyasi', baslik: 'Müşteri dosyasını açma', rota: '/dashboard/mali/musteriler',
    menuYolu: 'Sol menü → Müşteriler → müşteri seç',
    nasil: [
      'Sol menüden Müşteriler’e dokunun.',
      'Listeden mükellefi seçin; dosyası açılır (kimlik/vergi, belgeler, beyan geçmişi, görevler).',
    ],
    ozet: 'Müşteriler listesinden bir mükellefin dosyasını açma.',
    anahtarlar: ['müşteri dosyası', 'mükellef dosyası', 'dosya aç', 'müşteri aç', 'müşteri bul'],
  },
  {
    tur: 'akis', anahtar: 'belge-yukle', baslik: 'Belge yükleme', rota: '/dashboard/mali/ingestion',
    menuYolu: 'Sol menü → Belge Yükle',
    nasil: [
      'Sol menüden Belge Yükle’ye dokunun.',
      'Fiş, fatura, Z raporu ya da banka ekstresini yükleyin.',
      'Belge okunup İnceleme kuyruğuna taslak olarak düşer; oradan onaylarsınız.',
    ],
    ozet: 'Belge Yükle → İnceleme kuyruğunda onay.',
    anahtarlar: ['belge yükle', 'fiş yükle', 'fatura yükle', 'ekstre yükle', 'belge ekle'],
  },
  {
    tur: 'akis', anahtar: 'portal-ver', baslik: 'Müşteri portalını (PIN/OTP) mükellefe verme', rota: '/mali-tools/portal',
    menuYolu: 'Sol menü → Araçlar → Müşteri Portalı',
    nasil: [
      'Araçlar → Müşteri Portalı’nı açın.',
      'Mükellefi seçin; isterseniz erişim için bir PIN belirleyin.',
      'Portal bağlantısını mükellefe iletin — mükellef PIN ve e-posta OTP ile güvenle girer, Uzman Derya’ya 7/24 soru sorar.',
    ],
    ozet: 'Araçlar → Müşteri Portalı → mükellefe bağlantı + PIN/OTP erişimi.',
    anahtarlar: ['müşteri portalı', 'portal ver', 'portal', 'pin', 'otp', 'müşteriye portal', 'müşteri erişimi'],
  },
  {
    tur: 'akis', anahtar: 'hatirlatma-kur', baslik: 'Hatırlatma kurma', rota: '/dashboard/mali/hatirlatma',
    menuYolu: 'Sol menü → Hatırlatma',
    nasil: [
      'Sol menüden Hatırlatma’ya dokunun.',
      'Beyan son günü, ödeme ya da mükellef işi için tarih ve not girip hatırlatma kurun.',
      'Ya da Derya ile yazış’ta “… için … tarihinde hatırlat” deyin; Derya onay kartını hazırlar.',
    ],
    ozet: 'Hatırlatma ekranından ya da Derya’ya söyleyerek hatırlatma kurma.',
    anahtarlar: ['hatırlatma kur', 'hatırlat', 'anımsat', 'son gün hatırlat', 'uyarı kur'],
  },
  {
    tur: 'akis', anahtar: 'mutabakat-yap', baslik: 'Banka mutabakatı (eşleştirme)', rota: '/dashboard/mali/mutabakat',
    menuYolu: 'Sol menü → Mutabakat',
    nasil: [
      'Sol menüden Mutabakat’a dokunun.',
      'Banka/POS ekstresini yükleyin; sistem satırları Z raporu, fatura ve fişlerle eşleştirir.',
      'Eşleşmeyen farkları gözden geçirip düzeltirsiniz.',
    ],
    ozet: 'Ekstre satırlarını belgelerle eşleştirip farkları görme.',
    anahtarlar: ['mutabakat yap', 'banka eşleştir', 'ekstre eşleştir', 'pos eşleştir', 'banka mutabakatı'],
  },
  {
    tur: 'akis', anahtar: 'gorev-olustur', baslik: 'Görev oluşturma', rota: '/dashboard/mali/gorevler',
    menuYolu: 'Sol menü → Görevler',
    nasil: [
      'Sol menüden Görevler’e dokunun.',
      'Yeni görev ekleyin: mükellef, iş ve son tarih; durumunu takip edin.',
    ],
    ozet: 'Büro görevini oluşturma ve takip.',
    anahtarlar: ['görev oluştur', 'görev ekle', 'iş ekle', 'yapılacak ekle'],
  },
  {
    tur: 'akis', anahtar: 'derya-is', baslik: 'Derya’ya iş yaptırma (onay kartı)', rota: '/dashboard/mali/sohbet',
    menuYolu: 'Sol menü → Derya ile yazış',
    nasil: [
      'Sol menüden Derya ile yazış’a dokunun.',
      'Aktif mükellefi seçip bir iş isteyin (örn. mükellef kaydı, bilgi güncelleme, hatırlatma, fiş/banka eşleştirme).',
      'Derya onay kartını hazırlar; Kaydet’e dokununca işlenir — beyan gönderimi ve e-imza her zaman sizde kalır.',
    ],
    ozet: 'Derya ile yazış’ta iş isteyip onay kartıyla kaydetme.',
    anahtarlar: ['derya iş', 'derya yaptır', 'onay kartı', 'iş yaptır', 'derya ile yaptır'],
  },
  {
    tur: 'akis', anahtar: 'ekip-davet', baslik: 'Büroya kullanıcı davet etme', rota: '/dashboard/mali/ayarlar/ekip',
    menuYolu: 'Sol menü → Ayarlar → Ekip',
    nasil: [
      'Ayarlar → Ekip’i açın.',
      'Yeni kullanıcı ekleyip rolünü seçin; davet bağlantısı Davet ekranından gider.',
    ],
    ozet: 'Ekip ekranından büro kullanıcısı ekleme/davet.',
    anahtarlar: ['kullanıcı ekle', 'ekip ekle', 'büroya davet', 'kullanıcı davet', 'rol ver'],
  },
]

/** AVUKAT — sol menü (app/avukat). UI henüz sadeyse en az gerçek hedefler. */
export const AVUKAT_NAV: NavTohumu[] = [
  {
    tur: 'nav', anahtar: 'avukat-asistan', baslik: 'Avukat Asistanı', rota: '/avukat',
    menuYolu: 'Menü → Asistan',
    nasil: ['Menüden Asistan’a dokunun.', 'Süre takibi, dilekçe oluşturma ve müvekkil soruları için uzman avukatlarla konuşun.'],
    ozet: 'Hukuk asistanı ile sesli/yazılı çalışma.',
    anahtarlar: ['avukat', 'asistan', 'dilekçe', 'süre', 'müvekkil', 'danış'],
  },
]

/**
 * MALİ ARAÇ SÖZLÜĞÜ — mali-tools/<slug> sayfaları için KÜRATE başlık/özet/adım/anahtar. Üreteç
 * (uret.ts 4. adım) bir slug'ı app/mali-tools rota ağacında bulduğunda, burada bir karşılığı varsa onu
 * kullanır; yoksa slug'dan türetir (kendini kurar: yeni araç sayfası geldiği gün yine listelenir).
 * Başlıklar app/mali-tools/page.tsx tile kataloğundaki gerçek adlardır — uydurma yok.
 */
export interface MaliAracTohumu {
  baslik: string
  ozet: string
  nasil?: string[]
  anahtarlar?: string[]
}
export const MALI_ARAC_SOZLUK: Record<string, MaliAracTohumu> = {
  'takvim': {
    baslik: 'Beyan Takvimi',
    ozet: 'Tüm mükellefler için yaklaşan KDV, Muhtasar ve kurumlar vergisi tarihleri.',
    anahtarlar: ['beyan takvimi', 'takvim', 'kdv', 'muhtasar', 'son gün', 'beyan tarihi'],
  },
  'bordro': {
    baslik: 'Bordro Hesaplayıcı',
    ozet: '2026 parametreleriyle net maaş, SGK, kıdem ve işveren maliyeti hesabı.',
    anahtarlar: ['bordro', 'maaş', 'sgk', 'kıdem', 'işveren maliyeti', 'net maaş'],
  },
  'ebeyan': {
    baslik: 'GİB e-Beyan',
    ozet: 'KDV hesaplama, iade tespiti ve GİB e-beyan sistemi entegrasyon rehberi.',
    anahtarlar: ['e-beyan', 'ebeyan', 'gib', 'kdv hesaplama', 'beyan'],
  },
  'edevlet': {
    baslik: 'e-Devlet Rehberi',
    ozet: 'Vergi borcu, SGK prim, KOSGEB belgesi ve ticaret sicil sorgulama adım adım.',
    anahtarlar: ['e-devlet', 'edevlet', 'vergi borcu', 'sgk prim', 'ticaret sicil', 'sorgula'],
  },
  'masak': {
    baslik: 'MASAK Analiz',
    ozet: '30.000 TL nakit sınırı ve şüpheli işlem uyumluluk kontrolü, anlık risk analizi.',
    anahtarlar: ['masak', 'şüpheli işlem', 'nakit sınırı', 'uyum', 'risk analizi'],
  },
  'kdv-iade': {
    baslik: 'KDV İade Takibi',
    ozet: 'KDV iade sürecini ve tutar tespitini takip etme.',
    anahtarlar: ['kdv iade', 'iade', 'kdv iadesi', 'iade takibi'],
  },
  'enflasyon': {
    baslik: 'Enflasyon Muhasebesi',
    ozet: 'VUK 555 TÜFE bazlı enflasyon düzeltme hesabı.',
    anahtarlar: ['enflasyon', 'enflasyon muhasebesi', 'vuk 555', 'tüfe', 'düzeltme'],
  },
  'kkeg': {
    baslik: 'Binek Araç KKEG',
    ozet: 'Binek otomobil giderinde %70 indirim / %30 KKEG ayrımı (7194 s.K.); KKEG kısmına düşen KDV dâhil.',
    anahtarlar: ['kkeg', 'binek araç', 'araç gideri', '7194', 'gider kısıtı'],
  },
  'vergi-cezasi': {
    baslik: 'Vergi Cezası Hesaplayıcı',
    ozet: 'Gecikme faizi, vergi ziyaı cezası ve usulsüzlük (2026 oranları).',
    anahtarlar: ['vergi cezası', 'gecikme faizi', 'vergi ziyaı', 'usulsüzlük', 'ceza hesapla'],
  },
  'vergi-ceza': {
    baslik: 'Vergi / Ceza',
    ozet: 'Vergi ve ceza hesap aracı.',
    anahtarlar: ['vergi ceza', 'ceza', 'vergi'],
  },
  'portal': {
    baslik: 'Müşteri Portalı',
    ozet: 'Müşterilerinize özel Uzman Derya Yılmaz — 7/24 soru-cevap; PIN ve e-posta OTP ile güvenli erişim.',
    nasil: [
      'Sol menüden Araçlar’a dokunun.',
      'Müşteri Portalı aracını açın.',
      'Mükellefi seçip isterseniz PIN belirleyin; portal bağlantısını mükellefe iletin (PIN + e-posta OTP ile girer).',
    ],
    anahtarlar: ['müşteri portalı', 'portal', 'pin', 'otp', 'müşteri erişimi', '7/24'],
  },
}

export const NAV_TOHUMLARI: Record<YardimMeslek, NavTohumu[]> = {
  doktor: [...DOKTOR_NAV, ...DOKTOR_AKIS],
  mali_musavirlik: [...MALI_NAV, ...MALI_AKIS],
  avukat: AVUKAT_NAV,
}
