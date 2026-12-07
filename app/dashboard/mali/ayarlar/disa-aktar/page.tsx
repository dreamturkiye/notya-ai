'use client'
export const dynamic = 'force-dynamic'
/** MALI-AYARLAR-PARITE-01 — Mükellef kaydını dışa aktar (doktor Ayarlar › dışa aktarmanın mali karşılığı). */
import { MaliAyarBilgi } from '@/components/mali/MaliAyarBilgi'

export default function MaliDisaAktarAyar() {
  return (
    <MaliAyarBilgi
      baslik="Mükellef kaydını dışa aktar"
      aciklama="Bir mükellefin belgelerini, beyan ve mutabakat kayıtlarını dışa aktarın. Yalnız kendi mükellefleriniz; her dışa aktarım kayıt altına alınır."
      paragraflar={[
        'Dışa aktarma, ilgili mükellefin Müşteri Dosyası içinden yapılır; böylece yalnız o mükellefin verisi paketlenir ve bir mükellefin verisi asla başka mükellefe karışmaz. Belge arşivi (PDF) ve dönemsel raporlar dosyadan indirilebilir.',
        'Tüm mükellefleri tek seferde dışa aktarma ve yapılandırılmış veri (JSON) paketi, bağlantı tamamlandığında buraya eklenecektir.',
      ]}
      baglantilar={[
        { etiket: 'Müşteriler', aciklama: 'Bir mükellef seçin ve dosyasından kayıtları dışa aktarın', rota: '/dashboard/mali/musteriler', ikon: '📁' },
        { etiket: 'Belge Arşivi', aciklama: 'Yüklenen belgeler', rota: '/dashboard/mali/belgeler', ikon: '🗂️' },
      ]}
    />
  )
}
