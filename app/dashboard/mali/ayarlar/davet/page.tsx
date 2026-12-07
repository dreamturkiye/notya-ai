'use client'
export const dynamic = 'force-dynamic'
/** MALI-AYARLAR-PARITE-01 — Müşavir davet programı (doktor Ayarlar › davet programının mali karşılığı). */
import { MaliAyarBilgi } from '@/components/mali/MaliAyarBilgi'

export default function MaliDavetAyar() {
  return (
    <MaliAyarBilgi
      baslik="Müşavir davet programı"
      aciklama="Bir meslektaşınızı Notya Mali'ye davet edin."
      paragraflar={[
        'Davet ettiğiniz mali müşavir kaydolup ilk ücretli ayını tamamladığında, programa göre ikinize de bir ay ücretsiz kullanım tanımlanması planlanıyor. Ücretsiz deneme için kart ya da kod gerekmez.',
        'Kişisel davet kodunuz ve bağlantınız, program devreye alındığında buradan görünecektir. Notya Mali şu an erken erişim aşamasındadır.',
      ]}
      baglantilar={[{ etiket: 'Plan & abonelik', aciklama: 'Aboneliğiniz ve faturalandırma', rota: '/dashboard/mali/ayarlar/plan', ikon: '💳' }]}
    />
  )
}
