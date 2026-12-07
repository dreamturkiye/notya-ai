'use client'
export const dynamic = 'force-dynamic'
/** MALI-AYARLAR-01 — plan & abonelik. */
import { MaliAyarBilgi } from '@/components/mali/MaliAyarBilgi'

export default function MaliPlanAyar() {
  return (
    <MaliAyarBilgi
      baslik="Plan & abonelik"
      aciklama="Notya Mali aboneliğiniz ve faturalandırma."
      paragraflar={[
        'Notya Mali şu an erken erişim aşamasındadır. Abonelik ve faturalandırma yönetimi burada sunulacaktır.',
        'Plan ayrıntıları ve mevcut durumunuz için büro yöneticinizle iletişime geçebilirsiniz.',
      ]}
      baglantilar={[{ etiket: 'Yasal metinler', aciklama: 'Kullanım koşulları, iade ve iptal', rota: '/yasal', ikon: '📜' }]}
    />
  )
}
