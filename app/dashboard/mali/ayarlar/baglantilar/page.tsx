'use client'
export const dynamic = 'force-dynamic'
/** MALI-AYARLAR-01 — bağlantılar & kimlik kasası (Müşteri Dosyası’na bağlı). */
import { MaliAyarBilgi } from '@/components/mali/MaliAyarBilgi'

export default function MaliBaglantilarAyar() {
  return (
    <MaliAyarBilgi
      baslik="Bağlantılar & Kimlik Kasası"
      aciklama="e-belge/entegratör, banka ve Orka gibi bağlantılar ile mükellef kimlik kasası, her mükellefin kendi Müşteri Dosyası içinde yönetilir — bir mükellefin kimliği/erişimi asla başka mükellefe taşınmaz."
      paragraflar={[
        'Derya’nın otomasyon işlerini (fatura çekimi, Z raporu, banka eşleştirme) çalıştırabilmesi için ilgili mükellefin muhasebe sistemi tanımlı ve otomasyon izni (rıza) verilmiş olmalıdır. Bu yüzden bağlantılar ve kimlik kasası mükellef bazında tutulur.',
        'Bir mükellefin dosyasını açın; oradan muhasebe sistemi, entegratör/banka bağlantısı ve kimlik kasası ile KVKK/rıza kayıtlarını yönetebilirsiniz.',
      ]}
      baglantilar={[
        { etiket: 'Müşteriler', aciklama: 'Bir mükellef seçin ve dosyasından bağlantıları & kimlik kasasını yönetin', rota: '/dashboard/mali/musteriler', ikon: '📁' },
      ]}
    />
  )
}
