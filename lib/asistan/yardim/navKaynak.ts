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

/** MALİ MÜŞAVİRLİK — sol menü (MaliNav ile aynı rotalar). */
export const MALI_NAV: NavTohumu[] = [
  {
    tur: 'nav', anahtar: 'mali-asistan', baslik: 'Uzman Derya (Asistan)', rota: '/asistan/mali',
    menuYolu: 'Menü → Uzman Derya',
    nasil: ['Menüden Uzman Derya’ya dokunun.', 'Beyan takvimi, mevzuat arama ve müşteri soruları için sesli veya yazılı konuşun.'],
    ozet: 'Mali müşavirlik asistanı ile sesli/yazılı çalışma.',
    anahtarlar: ['derya', 'asistan', 'danış', 'sesli', 'sohbet'],
  },
  {
    tur: 'nav', anahtar: 'mali-araclar', baslik: 'Araçlar', rota: '/mali-tools',
    menuYolu: 'Menü → Araçlar',
    nasil: ['Menüden Araçlar’a dokunun.', 'Beyan takvimi, KDV iade, bordro, e-beyan gibi araçlar burada toplanır.'],
    ozet: 'Mali müşavirlik araçları.',
    anahtarlar: ['araç', 'araçlar', 'kdv', 'bordro', 'beyan', 'e-beyan'],
  },
  {
    tur: 'nav', anahtar: 'mali-musteriler', baslik: 'Müşteriler', rota: '/dashboard/mali/musteriler',
    menuYolu: 'Menü → Müşteriler',
    nasil: ['Menüden Müşteriler’e dokunun.', 'Müşteri listesini ve dosyalarını yönetin; yeni müşteri için + Müşteri’yi kullanın.'],
    ozet: 'Müşteri listesi ve dosyaları.',
    anahtarlar: ['müşteri', 'müşteriler', 'mükellef', 'liste'],
  },
  {
    tur: 'nav', anahtar: 'mali-rapor', baslik: 'Aylık Rapor', rota: '/dashboard/mali/aylik-rapor',
    menuYolu: 'Menü → Rapor',
    nasil: ['Menüden Rapor’a dokunun.', 'Aylık özet raporlarını görüntüleyin.'],
    ozet: 'Aylık mali raporlar.',
    anahtarlar: ['rapor', 'aylık', 'özet'],
  },
  {
    tur: 'nav', anahtar: 'mali-belge', baslik: 'Belge Yükle', rota: '/dashboard/mali/ingestion',
    menuYolu: 'Menü → Belge Yükle',
    nasil: ['Menüden Belge Yükle’ye dokunun.', 'Müşteri belgelerini yükleyin; sistem işlemeye hazırlar.'],
    ozet: 'Müşteri belgelerini yükleme.',
    anahtarlar: ['belge', 'yükle', 'fiş', 'fatura', 'ingestion'],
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

export const NAV_TOHUMLARI: Record<YardimMeslek, NavTohumu[]> = {
  doktor: [...DOKTOR_NAV, ...DOKTOR_AKIS],
  mali_musavirlik: MALI_NAV,
  avukat: AVUKAT_NAV,
}
