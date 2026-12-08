'use client'
export const dynamic = 'force-dynamic'
/**
 * MALI-AYARLAR-01 — müşavir Ayarlar kapısı (doktor Ayarlar hub'ına paralel; görünüm paritesi).
 * Kurulum/idare işleri günlük akışı kalabalıklaştırmasın diye burada toplanır. Türkiye only.
 */
import { CHROME_RENK as R, CHROME_FONT } from '@/lib/doktor/chromeTheme'

const BOLUMLER = [
  { baslik: 'Veri Yönetimi', aciklama: 'Ayşe ile Excel auto-mapping ve dışa aktarma', rota: '/dashboard/mali/ayarlar/veri-yonetimi', ikon: '📂' },
  { baslik: 'Hesabım', aciklama: 'Profil fotoğrafı, e-posta ve şifre', rota: '/dashboard/mali/ayarlar/hesap', ikon: '🔑' },
  { baslik: 'Müşavir profili', aciklama: 'Ünvan, SMMM/YMM, büro bilgileri, oda ve ruhsat', rota: '/dashboard/mali/ayarlar/profil', ikon: '🪪' },
  { baslik: 'Derya / asistan ayarları', aciklama: 'Ses aç/kapa, tek beyin, proaktif fısıltı', rota: '/dashboard/mali/ayarlar/asistan', ikon: '✦' },
  { baslik: 'Derya öğrenme & hafıza', aciklama: 'Öğrenmeyi aç/kapat, meslektaş durumu, Derya’nın öğrendikleri — görünür, unutulur', rota: '/dashboard/mali/ayarlar/ogrenme', ikon: '✦' },
  { baslik: 'Bildirim ve hatırlatma', aciklama: 'Beyan son günü hatırlatma aralığı, kanal, günlük özet', rota: '/dashboard/mali/ayarlar/bildirimler', ikon: '🔔' },
  { baslik: 'İletişim', aciklama: 'Mükelleflerinize WhatsApp ve e-posta ile ulaşın', rota: '/dashboard/mali/ayarlar/iletisim', ikon: '💬' },
  { baslik: 'Bağlantılar & Kimlik Kasası', aciklama: 'e-belge/entegratör/banka/Orka bağlantıları ve mükellef kimlik kasası — Müşteri Dosyası’na bağlı', rota: '/dashboard/mali/ayarlar/baglantilar', ikon: '🔌' },
  { baslik: 'Orka Bağlantısı', aciklama: 'Yerel Orka (Agent) veya Resmi Orka API — nasıl kullanıyorsanız ona göre kurulum', rota: '/dashboard/mali/ayarlar/orka', ikon: '🔄' },
  { baslik: 'Veri & KVKK', aciklama: 'Veri saklama, aydınlatma metni onayı ve mükellef verisinin korunması', rota: '/dashboard/mali/ayarlar/veri-kvkk', ikon: '🛡️' },
  { baslik: 'Büro kullanıcıları (ekip)', aciklama: 'Büro çalışanlarının hesapları ve erişim yetkileri', rota: '/dashboard/mali/ayarlar/ekip', ikon: '👥' },
  { baslik: 'Mükellef kaydını dışa aktar', aciklama: 'Bir mükellefin belgelerini ve kayıtlarını dışa aktarın', rota: '/dashboard/mali/ayarlar/disa-aktar', ikon: '📦' },
  { baslik: 'Müşavir davet programı', aciklama: 'Bir meslektaşınızı davet edin', rota: '/dashboard/mali/ayarlar/davet', ikon: '🤝' },
  { baslik: 'Plan & abonelik', aciklama: 'Notya Mali aboneliğiniz ve faturalandırma', rota: '/dashboard/mali/ayarlar/plan', ikon: '💳' },
  { baslik: 'Yasal metinler', aciklama: 'Kullanım koşulları, gizlilik, KVKK, iade ve iptal', rota: '/yasal', ikon: '📜' },
]

export default function MaliAyarlarPage() {
  return (
    <div style={{ fontFamily: CHROME_FONT.sans, color: R.ink }}>
      <div style={{ fontFamily: CHROME_FONT.serif, fontStyle: 'italic', fontSize: 15, color: '#6d6055', marginBottom: 4 }}>Mali</div>
      <h1 style={{ fontFamily: CHROME_FONT.serif, fontWeight: 500, fontSize: 32, margin: '0 0 6px', color: '#2e251d', letterSpacing: '-0.02em' }}>Ayarlar</h1>
      <p style={{ fontSize: 14, color: R.muted, marginBottom: 22 }}>Kurulum ve yönetim işlemleri — günlük akışınızı kalabalıklaştırmasın diye burada.</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 640 }}>
        {BOLUMLER.map((b) => (
          <a key={b.rota} href={b.rota} style={{ display: 'flex', alignItems: 'center', gap: 14, background: '#FFFFFF', border: `1px solid ${R.border}`, borderRadius: 16, padding: '16px 18px', textDecoration: 'none', color: R.ink, boxShadow: '0 8px 18px rgba(58,44,34,0.045)' }}>
            <span style={{ fontSize: 22 }}>{b.ikon}</span>
            <span style={{ flex: 1 }}>
              <span style={{ display: 'block', fontSize: 15, fontWeight: 700 }}>{b.baslik}</span>
              <span style={{ display: 'block', fontSize: 12, color: R.muted, marginTop: 2 }}>{b.aciklama}</span>
            </span>
            <span style={{ color: '#C9BEA9', fontSize: 18 }}>›</span>
          </a>
        ))}
      </div>
    </div>
  )
}
