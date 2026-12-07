'use client'
export const dynamic = 'force-dynamic'
/** MALI-AYARLAR-01 — büro kullanıcıları (ekip). */
import { MaliAyarBilgi } from '@/components/mali/MaliAyarBilgi'

export default function MaliEkipAyar() {
  return (
    <MaliAyarBilgi
      baslik="Büro kullanıcıları (ekip)"
      aciklama="Büronuzdaki çalışanların hesapları ve erişim yetkileri."
      paragraflar={[
        'Çok kullanıcılı büro hesabı yakında eklenecek. Şu an için büro, müşavir hesabı üzerinden tek kullanıcı olarak çalışır; her mükellef yalnız kendi müşavirinin erişimindedir.',
        'Ekip üyelerinin hangi mükelleflere ve hangi işlemlere erişebileceği, eklendiğinde buradan yönetilecektir.',
      ]}
    />
  )
}
